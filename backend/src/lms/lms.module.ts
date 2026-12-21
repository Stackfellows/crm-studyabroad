import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Module,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
} from "@nestjs/common";
import { hasAnyPermission } from "../common/roles";
import { ApiTags } from "@nestjs/swagger";
import type { Request, Response } from "express";
import * as fs from "fs";
import * as path from "path";
import { z } from "zod";
import { PrismaService } from "../prisma/prisma.module";
import { AuditService } from "../common/common.module";
import { R2StorageService } from "../storage/storage.module";
import {
  AuthUser,
  CurrentUser,
  RequirePermissions,
  branchWhere,
  parseBody,
  resolveWriteBranch,
} from "../common/auth.utils";

const ALLOWED_VIDEO_MIMES = new Set(["video/mp4", "video/webm", "video/quicktime"]);
const ALLOWED_PDF_MIMES = new Set(["application/pdf"]);
const MAX_VIDEO_BYTES = 500 * 1024 * 1024; // 500 MB
const MAX_PDF_BYTES = 50 * 1024 * 1024; // 50 MB

const createCourseSchema = z.object({
  title: z.string().min(2),
  description: z.string().min(2),
  thumbnailLabel: z.string().min(1),
  thumbnailColor: z.string().min(1),
  category: z.enum(["Staff Onboarding", "Student Prep", "Visa & Compliance", "CRM Operations"]),
  youtubeTitle: z.string().min(1).optional(),
  youtubeUrl: z.string().url().optional(),
  videoFileKey: z.string().min(1).optional(),
  videoFileSize: z.string().optional(),
  durationMinutes: z.number().int().positive().default(10),
  pdfTitle: z.string().min(1).optional(),
  pdfFileName: z.string().min(1).optional(),
  pdfFileKey: z.string().min(1).optional(),
  pdfFileSize: z.string().optional(),
  branchId: z.string().optional(),
});

const uploadUrlSchema = z.object({
  kind: z.enum(["video", "pdf"]),
  fileName: z.string().min(1).max(200),
  mimeType: z.string().min(1).max(100),
  sizeBytes: z.number().int().positive(),
});

const addVideoSchema = z
  .object({
    title: z.string().min(1),
    youtubeUrl: z.string().url().optional(),
    fileKey: z.string().min(1).optional(),
    fileSize: z.string().optional(),
    durationMinutes: z.number().int().positive(),
  })
  .refine((v) => Boolean(v.youtubeUrl || v.fileKey), {
    message: "Provide either a YouTube URL or an uploaded file key",
  });

const addPdfSchema = z.object({
  title: z.string().min(1),
  fileName: z.string().min(1),
  summary: z.string().default(""),
  fileKey: z.string().min(1).optional(),
  fileSize: z.string().optional(),
});

const addQuizSchema = z.object({
  type: z.enum(["MCQ", "TrueFalse"]),
  question: z.string().min(2),
  options: z.array(z.string().min(1)).min(2),
  correctIndex: z.number().int().min(0),
});

const assignSchema = z.object({
  staffIds: z.array(z.string()),
  studentIds: z.array(z.string()),
});

const markVideoSchema = z.object({ videoId: z.string().min(1) });
const markPdfSchema = z.object({ pdfId: z.string().min(1) });
const submitQuizSchema = z.object({ answers: z.record(z.number().int()) });

@ApiTags("lms")
@Controller("api/v1/lms")
export class LmsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly storage: R2StorageService,
  ) {}

  @Get("courses")
  @RequirePermissions("lms_admin", "lms_learn")
  async listCourses(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    const isAdmin = hasAnyPermission(user.roleId, ["lms_admin"], user.customPermissions ?? []);
    const isStudent = user.userType === "student" || user.roleId === "student";
    const courses = await this.prisma.lmsCourse.findMany({
      where: {
        ...branchWhere(user, branchId),
        ...(isStudent ? { assignedStudentIds: { has: user.studentId ?? user.staffId } } : {}),
      },
      include: { videos: true, pdfs: true, quiz: true },
      orderBy: { createdAt: "desc" },
    });
    if (isAdmin) return courses;
    return courses.map((c) => ({
      ...c,
      quiz: c.quiz.map(({ correctIndex: _hidden, ...q }) => q),
    }));
  }

  @Post("courses")
  @RequirePermissions("lms_admin")
  async createCourse(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(createCourseSchema, body);
    const branchId = resolveWriteBranch(user, data.branchId);
    const videosCreate =
      data.youtubeUrl || data.videoFileKey
        ? [
            {
              title: data.youtubeTitle || "Introduction Video",
              youtubeUrl: data.youtubeUrl ?? null,
              fileKey: data.videoFileKey ?? null,
              fileSize: data.videoFileSize ?? null,
              durationMinutes: data.durationMinutes ?? 10,
            },
          ]
        : [];
    const pdfsCreate =
      data.pdfTitle || data.pdfFileName || data.pdfFileKey
        ? [
            {
              title: data.pdfTitle || "Course Guide",
              fileName: data.pdfFileName || "Course_Material.pdf",
              fileKey: data.pdfFileKey ?? null,
              fileSize: data.pdfFileSize || "1.2 MB",
              summary: "Uploaded course guide PDF.",
            },
          ]
        : [];

    const course = await this.prisma.lmsCourse.create({
      data: {
        organizationId: user.organizationId,
        branchId,
        title: data.title,
        description: data.description,
        thumbnailLabel: data.thumbnailLabel,
        thumbnailColor: data.thumbnailColor,
        category: data.category,
        instructorId: user.staffId,
        assignedStaffIds: [user.staffId],
        assignedStudentIds: [],
        videos: { create: videosCreate },
        pdfs: { create: pdfsCreate },
      },
      include: { videos: true, pdfs: true, quiz: true },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Created LMS course",
      entityType: "LMS",
      entityLabel: course.title,
      detail: course.category,
    });
    return course;
  }

  @Post("courses/:id/upload-url")
  @RequirePermissions("lms_admin")
  async createUploadUrl(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const data = parseBody(uploadUrlSchema, body);
    const course = await this.prisma.lmsCourse.findFirst({ where: { id, ...branchWhere(user) } });
    if (!course) throw new NotFoundException("Course not found");

    if (data.kind === "video") {
      if (!ALLOWED_VIDEO_MIMES.has(data.mimeType)) {
        throw new BadRequestException("Unsupported video type. Allowed: MP4, WebM, MOV.");
      }
      if (data.sizeBytes > MAX_VIDEO_BYTES) {
        throw new BadRequestException("Video exceeds 500 MB limit.");
      }
    } else {
      if (!ALLOWED_PDF_MIMES.has(data.mimeType)) {
        throw new BadRequestException("Only PDF files are allowed.");
      }
      if (data.sizeBytes > MAX_PDF_BYTES) {
        throw new BadRequestException("PDF exceeds 50 MB limit.");
      }
    }

    const key = this.storage.buildLmsObjectKey(course.id, data.kind, data.fileName);
    await this.prisma.fileObject.create({
      data: {
        organizationId: user.organizationId,
        key,
        originalName: data.fileName,
        mimeType: data.mimeType,
        sizeBytes: data.sizeBytes,
        uploadedById: user.staffId,
      },
    });

    return this.storage.createUploadTarget(key, data.mimeType);
  }

  @Put("files/local")
  @RequirePermissions("lms_admin", "student_portal")
  async uploadLocalFile(
    @CurrentUser() user: AuthUser,
    @Query("key") rawKey: string,
    @Req() req: Request,
  ) {
    if (this.storage.isR2Configured()) {
      throw new BadRequestException("Direct local uploads are disabled while Cloudflare R2 is active.");
    }
    if (!rawKey) throw new BadRequestException("Missing key query parameter");
    const key = this.storage.assertValidKey(rawKey);
    const record = await this.prisma.fileObject.findFirst({
      where: { key, organizationId: user.organizationId },
    });
    if (!record) throw new NotFoundException("Upload target not found");

    const maxBytes = record.mimeType.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PDF_BYTES;
    const fullPath = this.storage.resolveLocalPath(key);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });

    let written = 0;
    await new Promise<void>((resolve, reject) => {
      const ws = fs.createWriteStream(fullPath);
      req.on("data", (chunk: Buffer) => {
        written += chunk.length;
        if (written > maxBytes) {
          req.destroy();
          ws.destroy();
          if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
          reject(new BadRequestException("Uploaded file exceeds maximum allowed size"));
        }
      });
      req.on("error", (err) => {
        ws.destroy();
        reject(err);
      });
      ws.on("error", reject);
      ws.on("finish", resolve);
      req.pipe(ws);
    });

    await this.prisma.fileObject.update({
      where: { id: record.id },
      data: { sizeBytes: written },
    });

    return { ok: true, key, sizeBytes: written, provider: "local-fallback" };
  }

  private async assertCanAccessFile(user: AuthUser, key: string) {
    const isAdmin = hasAnyPermission(user.roleId, ["lms_admin"], user.customPermissions ?? []);
    if (isAdmin) return;
    const callerId = user.studentId ?? user.staffId;
    const isStudent = user.userType === "student" || user.roleId === "student";

    const [courseWithVideo, courseWithPdf, studentDoc] = await Promise.all([
      this.prisma.lmsCourse.findFirst({
        where: {
          organizationId: user.organizationId,
          videos: { some: { fileKey: key } },
          ...(isStudent ? { assignedStudentIds: { has: callerId } } : {}),
        },
        select: { id: true },
      }),
      this.prisma.lmsCourse.findFirst({
        where: {
          organizationId: user.organizationId,
          pdfs: { some: { fileKey: key } },
          ...(isStudent ? { assignedStudentIds: { has: callerId } } : {}),
        },
        select: { id: true },
      }),
      this.prisma.studentDocument.findFirst({
        where: { fileKey: key, ...(isStudent ? { studentId: callerId } : { student: { organizationId: user.organizationId } }) },
        select: { id: true },
      }),
    ]);
    if (!courseWithVideo && !courseWithPdf && !studentDoc) {
      throw new ForbiddenException("You do not have access to this file");
    }
  }

  @Get("files/url")
  @RequirePermissions("lms_admin", "lms_learn")
  async getFileUrl(@CurrentUser() user: AuthUser, @Query("key") rawKey: string) {
    if (!rawKey) throw new BadRequestException("Missing key query parameter");
    const key = this.storage.assertValidKey(rawKey);
    const record = await this.prisma.fileObject.findFirst({
      where: { key, organizationId: user.organizationId },
    });
    if (!record) throw new NotFoundException("File not found");
    await this.assertCanAccessFile(user, key);
    return this.storage.getSignedReadUrl(key);
  }

  @Get("files/stream")
  @RequirePermissions("lms_admin", "lms_learn")
  async streamLocalFile(
    @CurrentUser() user: AuthUser,
    @Query("key") rawKey: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    if (this.storage.isR2Configured()) {
      throw new BadRequestException("Use signed R2 URL from /api/v1/lms/files/url");
    }
    if (!rawKey) throw new BadRequestException("Missing key query parameter");
    const key = this.storage.assertValidKey(rawKey);
    const record = await this.prisma.fileObject.findFirst({
      where: { key, organizationId: user.organizationId },
    });
    if (!record) throw new NotFoundException("File not found");
    await this.assertCanAccessFile(user, key);

    const fullPath = this.storage.resolveLocalPath(key);
    if (!fs.existsSync(fullPath)) throw new NotFoundException("Stored file missing on disk");

    const stat = fs.statSync(fullPath);
    const total = stat.size;
    const range = req.headers.range;

    res.setHeader("Content-Type", record.mimeType);
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Cache-Control", "private, max-age=300");
    res.setHeader("Content-Disposition", "inline");

    if (range) {
      const match = /bytes=(\d*)-(\d*)/.exec(range);
      if (!match) {
        res.status(416).setHeader("Content-Range", `bytes */${total}`).end();
        return;
      }
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
        res.status(416).setHeader("Content-Range", `bytes */${total}`).end();
        return;
      }
      res.status(206);
      res.setHeader("Content-Range", `bytes ${start}-${end}/${total}`);
      res.setHeader("Content-Length", String(end - start + 1));
      fs.createReadStream(fullPath, { start, end }).pipe(res);
      return;
    }

    res.status(200);
    res.setHeader("Content-Length", String(total));
    fs.createReadStream(fullPath).pipe(res);
  }

  @Post("courses/:id/videos")
  @RequirePermissions("lms_admin")
  async addVideo(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(addVideoSchema, body);
    const course = await this.prisma.lmsCourse.findFirst({ where: { id, ...branchWhere(user) } });
    if (!course) throw new NotFoundException("Course not found");
    if (data.fileKey) {
      const exists = await this.prisma.fileObject.findFirst({
        where: { key: data.fileKey, organizationId: user.organizationId },
      });
      if (!exists) throw new BadRequestException("Referenced video file key not found");
    }
    return this.prisma.lmsVideo.create({
      data: {
        courseId: id,
        title: data.title,
        youtubeUrl: data.youtubeUrl ?? null,
        fileKey: data.fileKey ?? null,
        fileSize: data.fileSize ?? null,
        durationMinutes: data.durationMinutes,
      },
    });
  }

  @Post("courses/:id/pdfs")
  @RequirePermissions("lms_admin")
  async addPdf(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(addPdfSchema, body);
    const course = await this.prisma.lmsCourse.findFirst({ where: { id, ...branchWhere(user) } });
    if (!course) throw new NotFoundException("Course not found");
    if (data.fileKey) {
      const exists = await this.prisma.fileObject.findFirst({
        where: { key: data.fileKey, organizationId: user.organizationId },
      });
      if (!exists) throw new BadRequestException("Referenced PDF file key not found");
    }
    return this.prisma.lmsPdf.create({
      data: {
        courseId: id,
        title: data.title,
        fileName: data.fileName,
        summary: data.summary ?? "",
        fileKey: data.fileKey ?? null,
        fileSize: data.fileSize || "850 KB",
      },
    });
  }

  @Post("courses/:id/quiz-questions")
  @RequirePermissions("lms_admin")
  async addQuiz(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(addQuizSchema, body);
    const course = await this.prisma.lmsCourse.findFirst({ where: { id, ...branchWhere(user) } });
    if (!course) throw new NotFoundException("Course not found");
    return this.prisma.lmsQuizQuestion.create({ data: { courseId: id, ...data } });
  }

  @Post("courses/:id/assign")
  @RequirePermissions("lms_admin")
  async assign(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(assignSchema, body);
    const course = await this.prisma.lmsCourse.findFirst({ where: { id, ...branchWhere(user) } });
    if (!course) throw new NotFoundException("Course not found");
    return this.prisma.lmsCourse.update({
      where: { id },
      data: {
        assignedStaffIds: data.staffIds,
        assignedStudentIds: data.studentIds,
      },
      include: { videos: true, pdfs: true, quiz: true },
    });
  }

  @Get("progress")
  @RequirePermissions("lms_admin", "lms_learn")
  listProgress(@CurrentUser() user: AuthUser) {
    const isAdmin = hasAnyPermission(user.roleId, ["lms_admin"], user.customPermissions ?? []);
    return this.prisma.lmsProgress.findMany({
      where: {
        course: { organizationId: user.organizationId },
        ...(isAdmin ? {} : { learnerId: user.studentId ?? user.staffId }),
      },
    });
  }

  @Post("courses/:id/progress/video")
  @RequirePermissions("lms_admin", "lms_learn")
  async markVideo(@CurrentUser() user: AuthUser, @Param("id") courseId: string, @Body() body: unknown) {
    const { videoId } = parseBody(markVideoSchema, body);
    const course = await this.prisma.lmsCourse.findFirst({
      where: { id: courseId, organizationId: user.organizationId },
      include: { videos: true, pdfs: true, quiz: true },
    });
    if (!course) throw new NotFoundException("Course not found");

    const existing = await this.prisma.lmsProgress.findUnique({
      where: { courseId_learnerId: { courseId, learnerId: user.staffId } },
    });
    const completedVideoIds = Array.from(new Set([...(existing?.completedVideoIds ?? []), videoId]));
    const openedPdfIds = existing?.openedPdfIds ?? [];
    const completed =
      completedVideoIds.length >= course.videos.length &&
      openedPdfIds.length >= course.pdfs.length &&
      (course.quiz.length === 0 || existing?.quizScore != null);

    return this.prisma.lmsProgress.upsert({
      where: { courseId_learnerId: { courseId, learnerId: user.staffId } },
      update: { completedVideoIds, completed },
      create: { courseId, learnerId: user.staffId, completedVideoIds, openedPdfIds, completed },
    });
  }

  @Post("courses/:id/progress/pdf")
  @RequirePermissions("lms_admin", "lms_learn")
  async markPdf(@CurrentUser() user: AuthUser, @Param("id") courseId: string, @Body() body: unknown) {
    const { pdfId } = parseBody(markPdfSchema, body);
    const course = await this.prisma.lmsCourse.findFirst({
      where: { id: courseId, organizationId: user.organizationId },
      include: { videos: true, pdfs: true, quiz: true },
    });
    if (!course) throw new NotFoundException("Course not found");

    const existing = await this.prisma.lmsProgress.findUnique({
      where: { courseId_learnerId: { courseId, learnerId: user.staffId } },
    });
    const openedPdfIds = Array.from(new Set([...(existing?.openedPdfIds ?? []), pdfId]));
    const completedVideoIds = existing?.completedVideoIds ?? [];
    const completed =
      completedVideoIds.length >= course.videos.length &&
      openedPdfIds.length >= course.pdfs.length &&
      (course.quiz.length === 0 || existing?.quizScore != null);

    return this.prisma.lmsProgress.upsert({
      where: { courseId_learnerId: { courseId, learnerId: user.staffId } },
      update: { openedPdfIds, completed },
      create: { courseId, learnerId: user.staffId, completedVideoIds, openedPdfIds, completed },
    });
  }

  @Post("courses/:id/quiz/submit")
  @RequirePermissions("lms_admin", "lms_learn")
  async submitQuiz(@CurrentUser() user: AuthUser, @Param("id") courseId: string, @Body() body: unknown) {
    const { answers } = parseBody(submitQuizSchema, body);
    const course = await this.prisma.lmsCourse.findFirst({
      where: { id: courseId, organizationId: user.organizationId },
      include: { videos: true, pdfs: true, quiz: true },
    });
    if (!course) throw new NotFoundException("Course not found");

    const total = course.quiz.length;
    const score = course.quiz.reduce(
      (acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0),
      0,
    );

    const existing = await this.prisma.lmsProgress.findUnique({
      where: { courseId_learnerId: { courseId, learnerId: user.staffId } },
    });
    const completedVideoIds = existing?.completedVideoIds ?? [];
    const openedPdfIds = existing?.openedPdfIds ?? [];
    const completed =
      completedVideoIds.length >= course.videos.length &&
      openedPdfIds.length >= course.pdfs.length &&
      score >= 0;

    const progress = await this.prisma.lmsProgress.upsert({
      where: { courseId_learnerId: { courseId, learnerId: user.staffId } },
      update: { quizScore: score, quizTotal: total, completed },
      create: { courseId, learnerId: user.staffId, completedVideoIds, openedPdfIds, quizScore: score, quizTotal: total, completed },
    });

    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Submitted LMS quiz",
      entityType: "LMS",
      entityLabel: course.title,
      detail: `Score ${score}/${total}`,
    });

    return { score, total, progress };
  }
}

@Module({
  controllers: [LmsController],
})
export class LmsModule {}
