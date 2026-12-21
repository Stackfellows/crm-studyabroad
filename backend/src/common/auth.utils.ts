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
import { canAccessAllBranches, hasAnyPermission } from "./roles";

export const ACCESS_COOKIE = "edupath_access";
export const REFRESH_COOKIE = "edupath_refresh";
export const IS_PUBLIC_KEY = "isPublic";
export const PERMISSIONS_KEY = "permissions";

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

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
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

    try {
      const payload = await this.jwt.verifyAsync<AuthUser>(token, {
        secret: process.env.JWT_ACCESS_SECRET || "dev-access-secret-change-in-production-edupath-2026",
      });
      req.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException("Invalid or expired session");
    }
  }
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const req = context.switchToHttp().getRequest<AuthedRequest>();
    if (!req.user) throw new UnauthorizedException("Authentication required");
    if (!hasAnyPermission(req.user.roleId, required, req.user.customPermissions ?? [])) {
      throw new ForbiddenException("Insufficient permissions for this action");
    }
    return true;
  }
}
