import { Body, Controller, Get, Global, Injectable, Module, Post, Put } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import nodemailer from "nodemailer";
import { z } from "zod";
import { PrismaService } from "../prisma/prisma.module";
import { decryptSecret, encryptSecret } from "../common/crypto";
import { AuthUser, CurrentUser, RequirePermissions, parseBody } from "../common/auth.utils";

const emailConfigSchema = z.object({
  smtpHost: z.string().default(""),
  smtpPort: z.number().int().min(1).max(65535).default(587),
  smtpUser: z.string().default(""),
  smtpPass: z.string().optional(),
  fromEmail: z.string().default(""),
  enabled: z.boolean().default(false),
  autoFollowUp: z.boolean().default(true),
  autoApplication: z.boolean().default(true),
  autoPayroll: z.boolean().default(true),
});

const sendTestSchema = z.object({
  toEmail: z.string().email(),
  subject: z.string().min(2).default("EduPath CRM SMTP Test"),
  body: z.string().min(2).default("This is a test notification from EduPath CRM."),
});

@Injectable()
export class EmailService {
  constructor(private readonly prisma: PrismaService) {}

  async sendEmail(params: {
    organizationId: string;
    toEmail: string;
    subject: string;
    html: string;
    category: string;
  }) {
    const cfg = await this.prisma.emailSetting.findUnique({
      where: { organizationId: params.organizationId },
    });

    if (!cfg || !cfg.enabled || !cfg.smtpHost || !cfg.smtpUser || !cfg.smtpPass) {
      return this.prisma.emailLog.create({
        data: {
          organizationId: params.organizationId,
          toEmail: params.toEmail,
          subject: params.subject,
          category: params.category,
          status: "Simulated (SMTP not configured)",
        },
      });
    }

    try {
      const transporter = nodemailer.createTransport({
        host: cfg.smtpHost,
        port: cfg.smtpPort,
        secure: cfg.smtpPort === 465,
        auth: { user: cfg.smtpUser, pass: decryptSecret(cfg.smtpPass) },
      });
      await transporter.sendMail({
        from: cfg.fromEmail || cfg.smtpUser,
        to: params.toEmail,
        subject: params.subject,
        html: params.html,
      });
      return this.prisma.emailLog.create({
        data: {
          organizationId: params.organizationId,
          toEmail: params.toEmail,
          subject: params.subject,
          category: params.category,
          status: "Sent",
        },
      });
    } catch (err) {
      return this.prisma.emailLog.create({
        data: {
          organizationId: params.organizationId,
          toEmail: params.toEmail,
          subject: params.subject,
          category: params.category,
          status: "Failed",
          error: (err as Error).message,
        },
      });
    }
  }
}

@ApiTags("email")
@Controller("api/v1/email")
export class EmailController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
  ) {}

  @Get("config")
  @RequirePermissions("super_admin")
  async getConfig(@CurrentUser() user: AuthUser) {
    const cfg = await this.prisma.emailSetting.findUnique({
      where: { organizationId: user.organizationId },
    });
    if (!cfg) {
      return {
        smtpHost: "",
        smtpPort: 587,
        smtpUser: "",
        hasPassword: false,
        fromEmail: "",
        enabled: false,
        autoFollowUp: true,
        autoApplication: true,
        autoPayroll: true,
      };
    }
    const { smtpPass, ...rest } = cfg;
    return { ...rest, hasPassword: Boolean(smtpPass) };
  }

  @Put("config")
  @RequirePermissions("super_admin")
  async saveConfig(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(emailConfigSchema, body);
    const existing = await this.prisma.emailSetting.findUnique({
      where: { organizationId: user.organizationId },
    });
    const smtpPass = data.smtpPass?.trim()
      ? encryptSecret(data.smtpPass.trim())
      : (existing?.smtpPass ?? "");
    const saved = await this.prisma.emailSetting.upsert({
      where: { organizationId: user.organizationId },
      update: {
        smtpHost: data.smtpHost,
        smtpPort: data.smtpPort,
        smtpUser: data.smtpUser,
        smtpPass,
        fromEmail: data.fromEmail,
        enabled: data.enabled,
        autoFollowUp: data.autoFollowUp,
        autoApplication: data.autoApplication,
        autoPayroll: data.autoPayroll,
      },
      create: {
        organizationId: user.organizationId,
        smtpHost: data.smtpHost,
        smtpPort: data.smtpPort,
        smtpUser: data.smtpUser,
        smtpPass,
        fromEmail: data.fromEmail,
        enabled: data.enabled,
        autoFollowUp: data.autoFollowUp,
        autoApplication: data.autoApplication,
        autoPayroll: data.autoPayroll,
      },
    });
    const { smtpPass: _hidden, ...rest } = saved;
    return { ...rest, hasPassword: Boolean(saved.smtpPass) };
  }

  @Get("logs")
  @RequirePermissions("super_admin", "operations")
  listLogs(@CurrentUser() user: AuthUser) {
    return this.prisma.emailLog.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { sentAt: "desc" },
      take: 50,
    });
  }

  @Post("test")
  @RequirePermissions("super_admin")
  sendTest(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(sendTestSchema, body);
    return this.email.sendEmail({
      organizationId: user.organizationId,
      toEmail: data.toEmail,
      subject: data.subject ?? "EduPath CRM SMTP Test",
      html: `<p>${data.body ?? "This is a test notification from EduPath CRM."}</p>`,
      category: "Test",
    });
  }
}

@Global()
@Module({
  controllers: [EmailController],
  providers: [EmailService],
  exports: [EmailService],
})
export class EmailModule {}
