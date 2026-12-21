import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  createParamDecorator,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";
import type { ZodSchema } from "zod";
import { PrismaService } from "../prisma/prisma.module";
import { canAccessAllBranches, hasAnyPermission } from "./roles";

export const ACCESS_COOKIE = "edupath_access";
export const REFRESH_COOKIE = "edupath_refresh";
export const IS_PUBLIC_KEY = "isPublic";
export const IS_ANY_AUTH_KEY = "isAnyAuthenticated";
export const PERMISSIONS_KEY = "permissions";

export function getJwtAccessSecret(): string {
  const secret = process.env.JWT_ACCESS_SECRET?.trim();
  if (!secret) {
    throw new Error("JWT_ACCESS_SECRET environment variable must be set");
  }
  if (process.env.NODE_ENV === "production" && secret.includes("dev-access-secret")) {
    throw new Error("JWT_ACCESS_SECRET must not use the development placeholder in production");
  }
  return secret;
}

export interface AuthUser {
  staffId: string;
  studentId?: string;
  userType?: "staff" | "student";
  organizationId: string;
  branchId: string;
  roleId: string;
  customPermissions?: string[];
  email: string;
  fullName: string;
}

export interface AuthedRequest extends Request {
  user: AuthUser;
}

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
export const AnyAuthenticated = () => SetMetadata(IS_ANY_AUTH_KEY, true);
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    return req.user;
  },
);

export function branchWhere(user: AuthUser, requestedBranchId?: string): { organizationId: string; branchId?: string } {
  if (canAccessAllBranches(user.roleId)) {
    if (requestedBranchId && requestedBranchId !== "all") {
      return { organizationId: user.organizationId, branchId: requestedBranchId };
    }
    return { organizationId: user.organizationId };
  }
  return { organizationId: user.organizationId, branchId: user.branchId };
}

export function resolveWriteBranch(user: AuthUser, requestedBranchId?: string): string {
  if (canAccessAllBranches(user.roleId) && requestedBranchId && requestedBranchId !== "all") {
    return requestedBranchId;
  }
  return user.branchId;
}

export function parseBody<T>(schema: ZodSchema<T>, payload: unknown): T {
  const result = schema.safeParse(payload);
  if (!result.success) {
    throw new BadRequestException({
      message: "Validation failed",
      errors: result.error.flatten().fieldErrors,
    });
  }
  return result.data;
}

const activeCache = new Map<string, { active: boolean; customPermissions: string[]; expiresAt: number }>();

export function invalidateAuthStatusCache(userId: string) {
  activeCache.delete(userId);
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const authHeader = req.headers.authorization;
    const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : undefined;
    const cookieToken = (req.cookies as Record<string, string> | undefined)?.[ACCESS_COOKIE];
    const token = bearer || cookieToken;
    if (!token) throw new UnauthorizedException("Authentication required");

    let payload: AuthUser;
    try {
      payload = await this.jwt.verifyAsync<AuthUser>(token, {
        secret: getJwtAccessSecret(),
      });
    } catch {
      throw new UnauthorizedException("Invalid or expired session");
    }

    const userId = payload.userType === "student" ? (payload.studentId ?? payload.staffId) : payload.staffId;
    const now = Date.now();
    const cached = activeCache.get(userId);
    if (cached && cached.expiresAt > now) {
      if (!cached.active) throw new UnauthorizedException("Account is disabled");
      payload.customPermissions = cached.customPermissions;
      req.user = payload;
      return true;
    }

    if (payload.userType === "student" || payload.roleId === "student") {
      const stu = await this.prisma.student.findUnique({
        where: { id: userId },
        select: { portalEnabled: true },
      });
      const active = Boolean(stu?.portalEnabled);
      activeCache.set(userId, { active, customPermissions: [], expiresAt: now + 30_000 });
      if (!active) throw new UnauthorizedException("Student portal access is disabled");
    } else {
      const stf = await this.prisma.staffMember.findUnique({
        where: { id: userId },
        select: { isActive: true, customPermissions: true },
      });
      const active = Boolean(stf?.isActive);
      const customPerms = stf?.customPermissions ?? [];
      activeCache.set(userId, { active, customPermissions: customPerms, expiresAt: now + 30_000 });
      if (!active) throw new UnauthorizedException("Staff account is deactivated");
      payload.customPermissions = customPerms;
    }

    req.user = payload;
    return true;
  }
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const isAnyAuth = this.reflector.getAllAndOverride<boolean>(IS_ANY_AUTH_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isAnyAuth) return true;

    // Deny-by-default: any non-public, non-@AnyAuthenticated route MUST declare @RequirePermissions
    if (!required || required.length === 0) {
      throw new ForbiddenException("Access denied: route lacks permission metadata");
    }

    const req = context.switchToHttp().getRequest<AuthedRequest>();
    if (!req.user) throw new UnauthorizedException("Authentication required");
    if (!hasAnyPermission(req.user.roleId, required, req.user.customPermissions ?? [])) {
      throw new ForbiddenException("Insufficient permissions for this action");
    }
    return true;
  }
}
