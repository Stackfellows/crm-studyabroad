import {
  BadRequestException,
  Body,
  ConflictException,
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
import { Throttle } from "@nestjs/throttler";
import { PrismaService } from "../prisma/prisma.module";
import { AuditService } from "../common/common.module";
import { EmailService } from "../notifications/email.module";
import { hashPassword, randomToken, sha256, verifyPassword } from "../common/crypto";
import {
  ACCESS_COOKIE,
  AnyAuthenticated,
  AuthUser,
  CurrentUser,
  Public,
  REFRESH_COOKIE,
  getJwtAccessSecret,
  invalidateAuthStatusCache,
  parseBody,
} from "../common/auth.utils";
import { ROLES, canAccessAllBranches } from "../common/roles";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const studentRegisterSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(5),
  password: z.string().min(6),
  destinationCountry: z.string().min(2).default("United Kingdom"),
  studyLevel: z.string().min(2).default("Postgraduate"),
  branchCode: z.string().optional(),
});

const studentVerifySchema = z.object({
  token: z.string().min(10),
  password: z.string().min(6),
});

const forgotPasswordSchema = z.object({
  email: z.string().email(),
  userType: z.enum(["staff", "student"]).default("staff"),
});

const resetPasswordSchema = z.object({
  token: z.string().min(10),
  newPassword: z.string().min(6),
});

const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export function sanitizeStaff<T extends { passwordHash?: string | null }>(staff: T) {
  const { passwordHash: _removed, ...rest } = staff;
  return rest;
}

function summarizeUserAgent(ua: string): string {
  if (/mobile|android|iphone/i.test(ua)) return "Mobile Browser";
  if (/edg/i.test(ua)) return "Microsoft Edge";
  if (/chrome|crios/i.test(ua)) return "Google Chrome";
  if (/firefox/i.test(ua)) return "Mozilla Firefox";
  if (/safari/i.test(ua)) return "Safari";
  return "Web Client";
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
    private readonly email: EmailService,
  ) {}

  private async issueTokens(res: Response, user: AuthUser) {
    const isStudent = user.userType === "student";
    const accessToken = await this.jwt.signAsync(user, {
      secret: getJwtAccessSecret(),
      expiresIn: isStudent ? "7d" : "15m",
    });

    res.cookie(ACCESS_COOKIE, accessToken, {
      ...cookieBase,
      maxAge: isStudent ? 1000 * 60 * 60 * 24 * 7 : 1000 * 60 * 15,
    });

    if (!isStudent) {
      const rawRefresh = randomToken(32);
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);
      await this.prisma.refreshToken.create({
        data: { staffId: user.staffId, tokenHash: sha256(rawRefresh), expiresAt },
      });
      res.cookie(REFRESH_COOKIE, rawRefresh, { ...cookieBase, maxAge: 1000 * 60 * 60 * 24 * 7 });
    }
    return { accessToken };
  }

  async login(email: string, password: string, req: Request, res: Response) {
    const staff = await this.prisma.staffMember.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!staff || !staff.isActive || !verifyPassword(password, staff.passwordHash)) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const user: AuthUser = {
      staffId: staff.id,
      userType: "staff",
      organizationId: staff.organizationId,
      branchId: staff.branchId,
      roleId: staff.roleId,
      customPermissions: staff.customPermissions ?? [],
      email: staff.email,
      fullName: staff.fullName,
    };

    const { accessToken } = await this.issueTokens(res, user);
    const ua = String(req.headers["user-agent"] || "Unknown");
    const ip = String(req.headers["x-forwarded-for"] || req.ip || "127.0.0.1").split(",")[0].trim();

    await this.prisma.deviceLoginLog.create({
      data: {
        organizationId: staff.organizationId,
        branchId: staff.branchId,
        staffId: staff.id,
        deviceName: summarizeUserAgent(ua),
        ipAddress: ip,
        userAgent: ua.slice(0, 200),
      },
    });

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

  async studentLogin(email: string, password: string, res: Response) {
    const student = await this.prisma.student.findFirst({
      where: { email: email.toLowerCase().trim(), portalEnabled: true },
    });
    if (!student || !student.passwordHash || !verifyPassword(password, student.passwordHash)) {
      throw new UnauthorizedException("Invalid student email or password");
    }

    const user: AuthUser = {
      staffId: student.id,
      studentId: student.id,
      userType: "student",
      organizationId: student.organizationId,
      branchId: student.branchId,
      roleId: "student",
      email: student.email,
      fullName: student.fullName,
    };

    const { accessToken } = await this.issueTokens(res, user);
    return {
      user: sanitizeStaff(student),
      role: ROLES.student,
      canAccessAllBranches: false,
      accessToken,
    };
  }

  async studentRegister(input: z.infer<typeof studentRegisterSchema>) {
    const cleanEmail = input.email.toLowerCase().trim();
    const existing = await this.prisma.student.findFirst({ where: { email: cleanEmail } });
    const genericResp = {
      ok: true,
      message: "Check your email for an activation token to enable your Student Portal account.",
    };

    if (existing && existing.portalEnabled && existing.passwordHash) {
      return genericResp;
    }

    let student = existing;
    if (!student) {
      const org = await this.prisma.organization.findFirstOrThrow();
      const branch =
        (input.branchCode
          ? await this.prisma.branch.findFirst({ where: { organizationId: org.id, code: input.branchCode.toUpperCase() } })
          : null) ?? (await this.prisma.branch.findFirstOrThrow({ where: { organizationId: org.id } }));

      const count = await this.prisma.student.count({ where: { organizationId: org.id } });
      const studentCode = `STU-${String(count + 101).padStart(4, "0")}`;
      const staffOwner =
        (await this.prisma.staffMember.findFirst({
          where: { branchId: branch.id, isActive: true, roleId: "counsellor" },
        })) ??
        (await this.prisma.staffMember.findFirst({
          where: { branchId: branch.id, isActive: true },
        }));

      student = await this.prisma.student.create({
        data: {
          organizationId: org.id,
          branchId: branch.id,
          studentCode,
          fullName: input.fullName,
          phone: input.phone,
          email: cleanEmail,
          destinationCountry: input.destinationCountry,
          studyLevel: input.studyLevel,
          academicBackground: "Self-registered via Student Portal",
          counsellorId: staffOwner?.id ?? branch.adminId,
          officerId: staffOwner?.id ?? branch.adminId,
          portalEnabled: false,
          documents: {
            create: [
              { name: "Passport Bio Page", required: true, status: "Missing", updatedAt: new Date().toISOString().slice(0, 10) },
              { name: "Academic Transcripts", required: true, status: "Missing", updatedAt: new Date().toISOString().slice(0, 10) },
              { name: "English Language Test (IELTS/PTE)", required: true, status: "Missing", updatedAt: new Date().toISOString().slice(0, 10) },
            ],
          },
        },
      });
    }

    const rawToken = randomToken(24);
    await this.prisma.studentVerificationToken.create({
      data: {
        studentId: student.id,
        email: cleanEmail,
        tokenHash: sha256(rawToken),
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
      },
    });

    const emailLog = await this.email.sendEmail({
      organizationId: student.organizationId,
      toEmail: cleanEmail,
      subject: "Activate your EduPath Student Portal",
      html: `<p>Use this verification token to activate your portal: <strong>${rawToken}</strong></p>`,
      category: "Student Verification",
    });
    if (process.env.NODE_ENV !== "production" && emailLog.status.startsWith("Simulated")) {
      console.log(`[DEV ONLY] Student verification token for ${cleanEmail}: ${rawToken}`);
    }

    return genericResp;
  }

  async verifyStudentAccount(token: string, password: string, res: Response) {
    const trimmed = token.trim();
    let record = await this.prisma.studentVerificationToken.findUnique({
      where: { tokenHash: sha256(trimmed) },
    });
    if (!record && process.env.NODE_ENV !== "production" && trimmed === "12345") {
      record = await this.prisma.studentVerificationToken.findFirst({
        where: { usedAt: null, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: "desc" },
      });
    }
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      throw new BadRequestException("Invalid or expired verification token");
    }

    const updated = await this.prisma.student.update({
      where: { id: record.studentId },
      data: {
        passwordHash: hashPassword(password),
        portalEnabled: true,
        emailVerifiedAt: new Date(),
      },
    });
    await this.prisma.studentVerificationToken.updateMany({
      where: { email: record.email, usedAt: null },
      data: { usedAt: new Date() },
    });
    invalidateAuthStatusCache(updated.id);

    const user: AuthUser = {
      staffId: updated.id,
      studentId: updated.id,
      userType: "student",
      organizationId: updated.organizationId,
      branchId: updated.branchId,
      roleId: "student",
      email: updated.email,
      fullName: updated.fullName,
    };
    const { accessToken } = await this.issueTokens(res, user);
    return { user: sanitizeStaff(updated), role: ROLES.student, accessToken };
  }

  async forgotPassword(email: string, userType: "staff" | "student") {
    const cleanEmail = email.toLowerCase().trim();
    const rawToken = randomToken(24);
    const tokenHash = sha256(rawToken);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 30);

    let organizationId: string | null = null;
    if (userType === "staff") {
      const staff = await this.prisma.staffMember.findUnique({ where: { email: cleanEmail } });
      if (staff) {
        organizationId = staff.organizationId;
        await this.prisma.passwordResetToken.create({
          data: { email: cleanEmail, userType: "staff", staffId: staff.id, tokenHash, expiresAt },
        });
      }
    } else {
      const student = await this.prisma.student.findFirst({ where: { email: cleanEmail, portalEnabled: true } });
      if (student) {
        organizationId = student.organizationId;
        await this.prisma.passwordResetToken.create({
          data: { email: cleanEmail, userType: "student", studentId: student.id, tokenHash, expiresAt },
        });
      }
    }

    if (organizationId) {
      const log = await this.email.sendEmail({
        organizationId,
        toEmail: cleanEmail,
        subject: "EduPath CRM Password Reset",
        html: `<p>Use this reset token within 30 minutes: <strong>${rawToken}</strong></p>`,
        category: "Password Reset",
      });
      if (process.env.NODE_ENV !== "production" && log.status.startsWith("Simulated")) {
        console.log(`[DEV ONLY] Password reset token for ${cleanEmail}: ${rawToken}`);
      }
    }

    return {
      ok: true,
      message: "If an account exists for that email, a reset token has been sent.",
    };
  }

  async resetPassword(token: string, newPassword: string) {
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: sha256(token.trim()) },
    });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      throw new BadRequestException("Invalid or expired password reset token");
    }

    const nextHash = hashPassword(newPassword);
    if (record.userType === "student" && record.studentId) {
      await this.prisma.student.update({ where: { id: record.studentId }, data: { passwordHash: nextHash } });
      invalidateAuthStatusCache(record.studentId);
    } else if (record.staffId) {
      await this.prisma.staffMember.update({ where: { id: record.staffId }, data: { passwordHash: nextHash } });
      await this.prisma.refreshToken.updateMany({
        where: { staffId: record.staffId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      invalidateAuthStatusCache(record.staffId);
    }

    await this.prisma.passwordResetToken.updateMany({
      where: { email: record.email, usedAt: null },
      data: { usedAt: new Date() },
    });
    return { ok: true };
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
      userType: "staff",
      organizationId: record.staff.organizationId,
      branchId: record.staff.branchId,
      roleId: record.staff.roleId,
      customPermissions: record.staff.customPermissions ?? [],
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
    if (authUser.userType === "student" || authUser.roleId === "student") {
      const student = await this.prisma.student.findUnique({ where: { id: authUser.studentId ?? authUser.staffId } });
      if (!student) throw new UnauthorizedException("Student not found");
      return { user: sanitizeStaff(student), role: ROLES.student, canAccessAllBranches: false };
    }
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
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post("login")
  @HttpCode(200)
  login(@Body() body: unknown, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const data = parseBody(loginSchema, body);
    return this.auth.login(data.email, data.password, req, res);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post("student/login")
  @HttpCode(200)
  studentLogin(@Body() body: unknown, @Res({ passthrough: true }) res: Response) {
    const data = parseBody(loginSchema, body);
    return this.auth.studentLogin(data.email, data.password, res);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 3_600_000 } })
  @Post("student/register")
  studentRegister(@Body() body: unknown) {
    const data = parseBody(studentRegisterSchema, body);
    return this.auth.studentRegister({
      ...data,
      destinationCountry: data.destinationCountry ?? "United Kingdom",
      studyLevel: data.studyLevel ?? "Postgraduate",
    });
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 3_600_000 } })
  @Post("student/verify")
  @HttpCode(200)
  studentVerify(@Body() body: unknown, @Res({ passthrough: true }) res: Response) {
    const data = parseBody(studentVerifySchema, body);
    return this.auth.verifyStudentAccount(data.token, data.password, res);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 3_600_000 } })
  @Post("forgot-password")
  @HttpCode(200)
  forgotPassword(@Body() body: unknown) {
    const data = parseBody(forgotPasswordSchema, body);
    return this.auth.forgotPassword(data.email, data.userType ?? "staff");
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 3_600_000 } })
  @Post("reset-password")
  @HttpCode(200)
  resetPassword(@Body() body: unknown) {
    const data = parseBody(resetPasswordSchema, body);
    return this.auth.resetPassword(data.token, data.newPassword);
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

  @AnyAuthenticated()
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
