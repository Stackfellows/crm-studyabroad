import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { z } from "zod";
import { PrismaService } from "../prisma/prisma.module";
import { AuditService } from "../common/common.module";
import { EmailService } from "../notifications/email.module";
import { AuthUser, CurrentUser, RequirePermissions, branchWhere, parseBody } from "../common/auth.utils";

const GATED_APP_STATUSES = [
  "Ready to Submit",
  "Submitted",
  "Under Review",
  "Conditional Offer",
  "Unconditional Offer",
] as const;

const createAppSchema = z.object({
  studentId: z.string().min(1),
  universityId: z.string().min(1),
  programName: z.string().min(2),
  intake: z.string().min(2),
  deadline: z.string().min(4),
  officerId: z.string().min(1),
  nextAction: z.string().min(2),
});

const transitionAppSchema = z.object({
  status: z.enum([
    "Draft",
    "Documents Pending",
    "Ready to Submit",
    "Submitted",
    "Under Review",
    "Conditional Offer",
    "Unconditional Offer",
    "Rejected",
    "Withdrawn",
  ]),
});

const transitionVisaSchema = z.object({
  stage: z.enum(["Not Started", "Documents Pending", "Ready", "Submitted", "Interview", "Approved", "Refused"]),
  note: z.string().trim().min(1, "A transition note is required"),
});

@ApiTags("admissions")
@Controller("api/v1")
export class AdmissionsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly email: EmailService,
  ) {}

  @Get("applications")
  @RequirePermissions("admissions", "crm", "students")
  listApplications(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.application.findMany({
      where: branchWhere(user, branchId),
      orderBy: { updatedAt: "desc" },
    });
  }

  @Post("applications")
  @RequirePermissions("admissions")
  async createApplication(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(createAppSchema, body);
    const stu = await this.prisma.student.findFirst({
      where: { id: data.studentId, ...branchWhere(user) },
      include: { documents: true },
    });
    if (!stu) throw new NotFoundException("Student not found");

    const missing = stu.documents
      .filter((d) => d.required && d.status !== "Verified")
      .map((d) => d.name);

    const app = await this.prisma.application.create({
      data: {
        organizationId: user.organizationId,
        branchId: stu.branchId,
        studentId: data.studentId,
        universityId: data.universityId,
        programName: data.programName,
        intake: data.intake,
        status: missing.length > 0 ? "Documents Pending" : "Draft",
        deadline: data.deadline,
        officerId: data.officerId,
        nextAction: data.nextAction,
        missingDocuments: missing,
      },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Created application",
      entityType: "Application",
      entityLabel: `${stu.fullName} · ${app.programName}`,
      detail: `Intake ${app.intake} · Status ${app.status}`,
    });
    return app;
  }

  @Patch("applications/:id/status")
  @RequirePermissions("admissions")
  async transitionApplication(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(transitionAppSchema, body);
    const app = await this.prisma.application.findFirst({ where: { id, ...branchWhere(user) } });
    if (!app) throw new NotFoundException("Application not found");

    if (
      (GATED_APP_STATUSES as readonly string[]).includes(data.status) &&
      app.missingDocuments.length > 0
    ) {
      throw new ConflictException(
        `Blocked: Missing required documents (${app.missingDocuments.join(", ")}).`,
      );
    }

    const updated = await this.prisma.application.update({
      where: { id },
      data: { status: data.status },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Updated application stage",
      entityType: "Application",
      entityLabel: updated.programName,
      detail: `${app.status} → ${data.status}`,
    });
    const stu = await this.prisma.student.findUnique({ where: { id: app.studentId } });
    if (stu) {
      await this.audit.notify({
        organizationId: user.organizationId,
        audience: "student",
        targetStudentId: stu.id,
        category: "Application",
        title: `Application ${data.status}`,
        message: `${updated.programName} moved to ${data.status}.`,
        link: "/student-portal",
      });
      await this.email.sendEventEmail({
        organizationId: user.organizationId,
        eventType: "autoApplication",
        toEmail: stu.email,
        subject: `Application Update: ${updated.programName}`,
        html: `<p>Hi ${stu.fullName}, your application for <strong>${updated.programName}</strong> is now <strong>${data.status}</strong>.</p>`,
        category: "Application",
      });
    }
    return updated;
  }

  @Get("visa-cases")
  @RequirePermissions("admissions", "students")
  listVisaCases(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.visaCase.findMany({
      where: branchWhere(user, branchId),
      orderBy: { updatedAt: "desc" },
    });
  }

  @Patch("visa-cases/:id/stage")
  @RequirePermissions("admissions")
  async transitionVisa(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(transitionVisaSchema, body);
    const vc = await this.prisma.visaCase.findFirst({ where: { id, ...branchWhere(user) } });
    if (!vc) throw new NotFoundException("Visa case not found");

    const updated = await this.prisma.visaCase.update({
      where: { id },
      data: { stage: data.stage, lastNote: data.note },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Transitioned visa stage",
      entityType: "VisaCase",
      entityLabel: `${vc.country} (${vc.id})`,
      detail: `${vc.stage} → ${data.stage}: ${data.note}`,
    });
    return updated;
  }
}

@Module({
  controllers: [AdmissionsController],
})
export class AdmissionsModule {}
