import { BadRequestException, Body, Controller, Get, Module, NotFoundException, Param, Post } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { z } from "zod";
import { PrismaService } from "../prisma/prisma.module";
import { R2StorageService } from "../storage/storage.module";
import { AuthUser, CurrentUser, RequirePermissions, parseBody } from "../common/auth.utils";
import { sanitizeStaff } from "../auth/auth.module";

const ALLOWED_STUDENT_DOC_MIMES = new Set(["application/pdf", "image/jpeg", "image/png"]);

const docUploadUrlSchema = z.object({
  fileName: z.string().min(1).max(200),
  mimeType: z.string().min(1).max(100),
  sizeBytes: z.number().int().positive().max(10 * 1024 * 1024),
});

const docCompleteSchema = z.object({
  fileKey: z.string().min(1),
});

@ApiTags("student-portal")
@Controller("api/v1/student-portal")
export class StudentPortalController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: R2StorageService,
  ) {}

  @Get("me")
  @RequirePermissions("student_portal")
  async getPortal(@CurrentUser() user: AuthUser) {
    const studentId = user.studentId ?? user.staffId;
    const student = await this.prisma.student.findUnique({
      where: { id: studentId },
      include: { documents: true, branch: true },
    });
    if (!student) throw new NotFoundException("Student profile not found");

    const [applications, visaCases, feeAgreements, payments, lmsCourses, lmsProgress, ieltsTests, ieltsAttempts, notifications] =
      await Promise.all([
        this.prisma.application.findMany({
          where: { studentId },
          include: { university: { select: { id: true, name: true, country: true } } },
          orderBy: { updatedAt: "desc" },
        }),
        this.prisma.visaCase.findMany({ where: { studentId }, orderBy: { updatedAt: "desc" } }),
        this.prisma.feeAgreement.findMany({
          where: { studentId },
          include: { installments: { orderBy: { dueDate: "asc" } } },
        }),
        this.prisma.payment.findMany({ where: { studentId }, orderBy: { paidAt: "desc" } }),
        this.prisma.lmsCourse.findMany({
          where: {
            organizationId: student.organizationId,
            assignedStudentIds: { has: studentId },
          },
          include: { videos: true, pdfs: true, quiz: true },
        }),
        this.prisma.lmsProgress.findMany({ where: { learnerId: studentId } }),
        this.prisma.ieltsMockTest.findMany({
          where: { organizationId: student.organizationId, branchId: student.branchId, isPublished: true },
          include: { sections: { orderBy: { orderIndex: "asc" }, include: { questions: { select: { id: true } } } } },
          orderBy: { createdAt: "desc" },
        }),
        this.prisma.ieltsAttempt.findMany({
          where: { studentId },
          include: { test: { select: { id: true, title: true, moduleType: true } } },
          orderBy: { startedAt: "desc" },
        }),
        this.prisma.appNotification.findMany({
          where: { organizationId: student.organizationId, audience: "student", targetStudentId: studentId },
          orderBy: { createdAt: "desc" },
          take: 15,
        }),
      ]);

    return {
      student: sanitizeStaff(student),
      applications,
      visaCases,
      feeAgreements,
      payments,
      lmsCourses,
      lmsProgress,
      ieltsTests,
      ieltsAttempts,
      notifications,
    };
  }

  @Post("documents/:docId/upload-url")
  @RequirePermissions("student_portal")
  async getDocUploadUrl(
    @CurrentUser() user: AuthUser,
    @Param("docId") docId: string,
    @Body() body: unknown,
  ) {
    const studentId = user.studentId ?? user.staffId;
    const doc = await this.prisma.studentDocument.findFirst({ where: { id: docId, studentId } });
    if (!doc) throw new NotFoundException("Document checklist item not found");

    const data = parseBody(docUploadUrlSchema, body);
    if (!ALLOWED_STUDENT_DOC_MIMES.has(data.mimeType)) {
      throw new BadRequestException("Unsupported file type. Allowed: PDF, JPG, PNG.");
    }
    const key = this.storage.buildLmsObjectKey(`student-${studentId}`, "pdf", data.fileName);
    await this.prisma.fileObject.create({
      data: {
        organizationId: user.organizationId,
        key,
        originalName: data.fileName,
        mimeType: data.mimeType,
        sizeBytes: data.sizeBytes,
        uploadedById: studentId,
      },
    });
    return this.storage.createUploadTarget(key, data.mimeType);
  }

  @Post("documents/:docId/complete")
  @RequirePermissions("student_portal")
  async markDocUploaded(
    @CurrentUser() user: AuthUser,
    @Param("docId") docId: string,
    @Body() body: unknown,
  ) {
    const studentId = user.studentId ?? user.staffId;
    const doc = await this.prisma.studentDocument.findFirst({ where: { id: docId, studentId } });
    if (!doc) throw new NotFoundException("Document checklist item not found");

    const data = parseBody(docCompleteSchema, body);
    const fileObj = await this.prisma.fileObject.findFirst({
      where: { key: data.fileKey, organizationId: user.organizationId, uploadedById: studentId },
    });
    if (!fileObj || !ALLOWED_STUDENT_DOC_MIMES.has(fileObj.mimeType) || fileObj.sizeBytes > 10 * 1024 * 1024) {
      throw new BadRequestException("Invalid or unauthorized file upload reference");
    }
    return this.prisma.studentDocument.update({
      where: { id: docId },
      data: {
        fileKey: data.fileKey,
        status: "Pending Review",
        updatedAt: new Date().toISOString().slice(0, 10),
      },
    });
  }
}

@Module({
  controllers: [StudentPortalController],
})
export class StudentPortalModule {}
