import {
  Body,
  Controller,
  Get,
  HttpCode,
  Injectable,
  Module,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ApiTags } from "@nestjs/swagger";
import type { Request, Response } from "express";
import { z } from "zod";
import { PrismaService } from "../prisma/prisma.module";
import { AuditService } from "../common/common.module";
import { hashPassword, randomToken, sha256, verifyPassword } from "../common/crypto";
import {
  ACCESS_COOKIE,
  AuthUser,
  CurrentUser,
  Public,
  REFRESH_COOKIE,
  parseBody,
} from "../common/auth.utils";
import { ROLES, canAccessAllBranches } from "../common/roles";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export function sanitizeStaff<T extends { passwordHash?: string }>(staff: T) {
  const { passwordHash: _removed, ...rest } = staff;
  return rest;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
  ) {}

  private async issueTokens(res: Response, user: AuthUser) {
    const accessToken = await this.jwt.signAsync(user, {
      secret: process.env.JWT_ACCESS_SECRET || "dev-access-secret-change-in-production-edupath-2026",
      expiresIn: "15m",
    });

    const rawRefresh = randomToken(32);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);
    await this.prisma.refreshToken.create({
      data: { staffId: user.staffId, tokenHash: sha256(rawRefresh), expiresAt },
    });

    res.cookie(ACCESS_COOKIE, accessToken, { ...cookieBase, maxAge: 1000 * 60 * 15 });
    res.cookie(REFRESH_COOKIE, rawRefresh, { ...cookieBase, maxAge: 1000 * 60 * 60 * 24 * 7 });
    return { accessToken };
  }

  async login(email: string, password: string, res: Response) {
    const staff = await this.prisma.staffMember.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!staff || !staff.isActive || !verifyPassword(password, staff.passwordHash)) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const user: AuthUser = {
      staffId: staff.id,
      organizationId: staff.organizationId,
      branchId: staff.branchId,
      roleId: staff.roleId,
      email: staff.email,
      fullName: staff.fullName,
    };

    const { accessToken } = await this.issueTokens(res, user);
    await this.audit.log({
      organizationId: staff.organizationId,
      actorId: staff.id,
      action: "Signed in",
      entityType: "Session",
      entityLabel: staff.fullName,
      detail: `Authenticated as ${staff.roleLabel}`,
    });

    return {
      user: sanitizeStaff(staff),
      role: ROLES[staff.roleId as keyof typeof ROLES] ?? ROLES.staff,
      canAccessAllBranches: canAccessAllBranches(staff.roleId),
      accessToken,
    };
  }

  async refresh(req: Request, res: Response) {
    const rawRefresh = (req.cookies as Record<string, string> | undefined)?.[REFRESH_COOKIE];
    if (!rawRefresh) throw new UnauthorizedException("No refresh token");

    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(rawRefresh) },
      include: { staff: true },
    });
    if (!record || record.revokedAt || record.expiresAt < new Date() || !record.staff.isActive) {
      throw new UnauthorizedException("Refresh token expired or revoked");
    }

    await this.prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date() },
    });

    const user: AuthUser = {
      staffId: record.staff.id,
      organizationId: record.staff.organizationId,
      branchId: record.staff.branchId,
      roleId: record.staff.roleId,
      email: record.staff.email,
      fullName: record.staff.fullName,
    };

    await this.issueTokens(res, user);
    return {
      user: sanitizeStaff(record.staff),
      role: ROLES[record.staff.roleId as keyof typeof ROLES] ?? ROLES.staff,
      canAccessAllBranches: canAccessAllBranches(record.staff.roleId),
    };
  }

  async logout(req: Request, res: Response) {
    const rawRefresh = (req.cookies as Record<string, string> | undefined)?.[REFRESH_COOKIE];
    if (rawRefresh) {
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash: sha256(rawRefresh), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    res.clearCookie(ACCESS_COOKIE, cookieBase);
    res.clearCookie(REFRESH_COOKIE, cookieBase);
    return { ok: true };
  }

  async me(authUser: AuthUser) {
    const staff = await this.prisma.staffMember.findUnique({ where: { id: authUser.staffId } });
    if (!staff) throw new UnauthorizedException("User not found");
    return {
      user: sanitizeStaff(staff),
      role: ROLES[staff.roleId as keyof typeof ROLES] ?? ROLES.staff,
      canAccessAllBranches: canAccessAllBranches(staff.roleId),
    };
  }
}

export { hashPassword };

@ApiTags("auth")
@Controller("api/v1/auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post("login")
  @HttpCode(200)
  login(@Body() body: unknown, @Res({ passthrough: true }) res: Response) {
    const data = parseBody(loginSchema, body);
    return this.auth.login(data.email, data.password, res);
  }

  @Public()
  @Post("refresh")
  @HttpCode(200)
  refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.auth.refresh(req, res);
  }

  @Public()
  @Post("logout")
  @HttpCode(200)
  logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.auth.logout(req, res);
  }

  @Get("me")
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user);
  }
}

@Module({
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
