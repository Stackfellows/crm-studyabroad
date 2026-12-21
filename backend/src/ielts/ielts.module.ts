import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Request, Response } from "express";
import * as fs from "fs";
import PDFDocument from "pdfkit";
import { z } from "zod";
import { PrismaService } from "../prisma/prisma.module";
import { AuditService } from "../common/common.module";
import { hasAnyPermission } from "../common/roles";
import { R2StorageService } from "../storage/storage.module";
import {
  AuthUser,
  CurrentUser,
  RequirePermissions,
  branchWhere,
  parseBody,
  resolveWriteBranch,
} from "../common/auth.utils";

const createTestSchema = z.object({
  title: z.string().min(3),
  category: z.enum(["IELTS Academic", "IELTS General", "PTE Academic", "English Test", "Custom Mock"]).default("IELTS Academic"),
  moduleType: z.enum(["Academic", "General Training"]).default("Academic"),
  description: z.string().min(3),
  durationMinutes: z.number().int().min(5).max(240).default(60),
  branchId: z.string().optional(),
});

const addSectionSchema = z.object({
  skill: z.enum(["Listening", "Reading", "Writing", "Speaking"]),
  title: z.string().min(2),
  instructions: z.string().default("Answer all questions carefully."),
  passageOrPrompt: z.string().default(""),
  audioFileKey: z.string().optional().nullable(),
  imageFileKey: z.string().optional().nullable(),
  durationMinutes: z.number().int().min(1).max(120).default(20),
  prepSeconds: z.number().int().min(0).max(600).default(0),
  speakSeconds: z.number().int().min(0).max(900).default(0),
});

const updateSectionSchema = addSectionSchema.partial();

const addQuestionSchema = z.object({
  questionType: z.enum(["MCQ", "TrueFalseNotGiven", "FillBlank", "Essay", "SpeakingPrompt"]),
  prompt: z.string().min(2),
  options: z.array(z.string()).default([]),
  correctAnswer: z.string().optional(),
});

const startAttemptSchema = z.object({
  studentId: z.string().optional(),
});

const submitAttemptSchema = z.object({
  answers: z.record(z.string()),
  speakingAudioKeys: z.record(z.string()).optional(),
});

const writingCriteriaSchema = z.object({
  taskResponse: z.number().min(0).max(9),
  coherence: z.number().min(0).max(9),
  lexical: z.number().min(0).max(9),
  grammar: z.number().min(0).max(9),
});

const speakingCriteriaSchema = z.object({
  fluency: z.number().min(0).max(9),
  lexical: z.number().min(0).max(9),
  grammar: z.number().min(0).max(9),
  pronunciation: z.number().min(0).max(9),
});

const gradeAttemptSchema = z.object({
  listeningBand: z.number().min(0).max(9).optional(),
  readingBand: z.number().min(0).max(9).optional(),
  writingBand: z.number().min(0).max(9).optional(),
  speakingBand: z.number().min(0).max(9).optional(),
  writingCriteria: writingCriteriaSchema.optional(),
  speakingCriteria: speakingCriteriaSchema.optional(),
  examinerFeedback: z.string().default(""),
});

const ieltsUploadSchema = z.object({
  kind: z.enum(["audio", "image", "speaking"]),
  fileName: z.string().min(1),
  mimeType: z.string().min(3),
  sizeBytes: z.number().int().positive().max(100 * 1024 * 1024),
});

function roundToHalfBand(raw: number): number {
  return Math.round(raw * 2) / 2;
}

// Official British Council / IDP 40-question raw-score-to-band conversion
function scoreToIeltsBand(
  correct: number,
  total: number,
  skill: "Listening" | "Reading",
  moduleType: string,
): number {
  if (total <= 0) return 0;
  const scaled40 = Math.round((correct / total) * 40);

  if (skill === "Listening") {
    if (scaled40 >= 39) return 9.0;
    if (scaled40 >= 37) return 8.5;
    if (scaled40 >= 35) return 8.0;
    if (scaled40 >= 32) return 7.5;
    if (scaled40 >= 30) return 7.0;
    if (scaled40 >= 26) return 6.5;
    if (scaled40 >= 23) return 6.0;
    if (scaled40 >= 18) return 5.5;
    if (scaled40 >= 16) return 5.0;
    if (scaled40 >= 13) return 4.5;
    if (scaled40 >= 10) return 4.0;
    return 3.5;
  }

  if (moduleType === "General Training") {
    if (scaled40 >= 40) return 9.0;
    if (scaled40 >= 39) return 8.5;
    if (scaled40 >= 37) return 8.0;
    if (scaled40 >= 36) return 7.5;
    if (scaled40 >= 34) return 7.0;
    if (scaled40 >= 32) return 6.5;
    if (scaled40 >= 30) return 6.0;
    if (scaled40 >= 27) return 5.5;
    if (scaled40 >= 23) return 5.0;
    if (scaled40 >= 19) return 4.5;
    if (scaled40 >= 15) return 4.0;
    return 3.5;
  }

  // Academic Reading
  if (scaled40 >= 39) return 9.0;
  if (scaled40 >= 37) return 8.5;
  if (scaled40 >= 35) return 8.0;
  if (scaled40 >= 33) return 7.5;
  if (scaled40 >= 30) return 7.0;
  if (scaled40 >= 27) return 6.5;
  if (scaled40 >= 23) return 6.0;
  if (scaled40 >= 19) return 5.5;
  if (scaled40 >= 15) return 5.0;
  if (scaled40 >= 13) return 4.5;
  if (scaled40 >= 10) return 4.0;
  return 3.5;
}

function bandToCefr(band: number | null | undefined): string {
  if (typeof band !== "number") return "Pending";
  if (band >= 8.5) return "C2";
  if (band >= 7.0) return "C1";
  if (band >= 5.5) return "B2";
  if (band >= 4.0) return "B1";
  return "A2";
}

function computeOverallBand(bands: Array<number | null | undefined>): number | null {
  const valid = bands.filter((b): b is number => typeof b === "number");
  if (valid.length === 0) return null;
  const avg = valid.reduce((a, b) => a + b, 0) / valid.length;
  // Official IELTS rounding: .25 -> .5, .75 -> next whole band
  return Math.round(avg * 2) / 2;
}

@ApiTags("ielts")
@Controller("api/v1/ielts")
export class IeltsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly storage: R2StorageService,
  ) {}

  @Get("tests")
  @RequirePermissions("lms_admin", "lms_learn", "student_portal")
  async listTests(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    const isAdmin = hasAnyPermission(user.roleId, ["lms_admin"]);
    const tests = await this.prisma.ieltsMockTest.findMany({
      where: branchWhere(user, branchId),
      include: {
        sections: {
          orderBy: { orderIndex: "asc" },
          include: { questions: { orderBy: { orderIndex: "asc" } } },
        },
        _count: { select: { attempts: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    if (isAdmin) return tests;
    return tests.map((t) => ({
      ...t,
      sections: t.sections.map((s) => ({
        ...s,
        questions: s.questions.map(({ correctAnswer: _hidden, ...q }) => q),
      })),
    }));
  }

  @Get("tests/:id")
  @RequirePermissions("lms_admin", "lms_learn", "student_portal")
  async getTest(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const isAdmin = hasAnyPermission(user.roleId, ["lms_admin"]);
    const test = await this.prisma.ieltsMockTest.findFirst({
      where: { id, ...branchWhere(user) },
      include: {
        sections: {
          orderBy: { orderIndex: "asc" },
          include: { questions: { orderBy: { orderIndex: "asc" } } },
        },
      },
    });
    if (!test) throw new NotFoundException("IELTS mock test not found");
    if (isAdmin) return test;
    return {
      ...test,
      sections: test.sections.map((s) => ({
        ...s,
        questions: s.questions.map(({ correctAnswer: _hidden, ...q }) => q),
      })),
    };
  }

  @Post("tests")
  @RequirePermissions("lms_admin")
  async createTest(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(createTestSchema, body);
    const branchId = resolveWriteBranch(user, data.branchId);
    const test = await this.prisma.ieltsMockTest.create({
      data: {
        organizationId: user.organizationId,
        branchId,
        title: data.title,
        category: data.category ?? "IELTS Academic",
        moduleType: data.moduleType,
        description: data.description,
        durationMinutes: data.durationMinutes,
        createdById: user.staffId,
      },
      include: {
        sections: { include: { questions: true } },
        _count: { select: { attempts: true } },
      },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Created IELTS mock test",
      entityType: "IELTS",
      entityLabel: test.title,
      detail: `${test.moduleType} · ${test.durationMinutes} mins`,
    });
    return test;
  }

  @Post("tests/:id/sections")
  @RequirePermissions("lms_admin")
  async addSection(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(addSectionSchema, body);
    const test = await this.prisma.ieltsMockTest.findFirst({
      where: { id, ...branchWhere(user) },
      include: { sections: true },
    });
    if (!test) throw new NotFoundException("IELTS mock test not found");
    return this.prisma.ieltsSection.create({
      data: {
        testId: id,
        skill: data.skill,
        title: data.title,
        instructions: data.instructions ?? "Answer all questions carefully.",
        passageOrPrompt: data.passageOrPrompt ?? "",
        audioFileKey: data.audioFileKey ?? null,
        imageFileKey: data.imageFileKey ?? null,
        durationMinutes: data.durationMinutes ?? 20,
        prepSeconds: data.prepSeconds ?? (data.skill === "Speaking" ? 60 : 0),
        speakSeconds: data.speakSeconds ?? (data.skill === "Speaking" ? 120 : 0),
        orderIndex: test.sections.length,
      },
      include: { questions: true },
    });
  }

  @Patch("sections/:sectionId")
  @RequirePermissions("lms_admin")
  async updateSection(@CurrentUser() user: AuthUser, @Param("sectionId") sectionId: string, @Body() body: unknown) {
    const data = parseBody(updateSectionSchema, body);
    const sec = await this.prisma.ieltsSection.findUnique({ where: { id: sectionId }, include: { test: true } });
    if (!sec || sec.test.organizationId !== user.organizationId) {
      throw new NotFoundException("Section not found");
    }
    return this.prisma.ieltsSection.update({
      where: { id: sectionId },
      data: {
        ...(data.skill !== undefined ? { skill: data.skill } : {}),
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.instructions !== undefined ? { instructions: data.instructions } : {}),
        ...(data.passageOrPrompt !== undefined ? { passageOrPrompt: data.passageOrPrompt } : {}),
        ...(data.audioFileKey !== undefined ? { audioFileKey: data.audioFileKey } : {}),
        ...(data.imageFileKey !== undefined ? { imageFileKey: data.imageFileKey } : {}),
        ...(data.durationMinutes !== undefined ? { durationMinutes: data.durationMinutes } : {}),
        ...(data.prepSeconds !== undefined ? { prepSeconds: data.prepSeconds } : {}),
        ...(data.speakSeconds !== undefined ? { speakSeconds: data.speakSeconds } : {}),
      },
      include: { questions: { orderBy: { orderIndex: "asc" } } },
    });
  }

  @Post("upload-url")
  @RequirePermissions("lms_admin", "lms_learn", "student_portal")
  async createIeltsUploadUrl(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(ieltsUploadSchema, body);
    const isAdmin = hasAnyPermission(user.roleId, ["lms_admin"]);
    if ((data.kind === "audio" || data.kind === "image") && !isAdmin) {
      throw new ForbiddenException("Only IELTS admins can upload section media");
    }
    if (data.kind === "image" && !data.mimeType.startsWith("image/")) {
      throw new BadRequestException("Only image files (PNG, JPG, WebP) are allowed");
    }
    if ((data.kind === "audio" || data.kind === "speaking") && !data.mimeType.startsWith("audio/") && data.mimeType !== "video/webm") {
      throw new BadRequestException("Only audio files (MP3, WAV, OGG, M4A, WebM) are allowed");
    }
    const prefix = `ielts-${data.kind}-${user.staffId}`;
    const key = this.storage.buildLmsObjectKey(prefix, data.kind === "image" ? "pdf" : "video", data.fileName);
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

  @Get("files/url")
  @RequirePermissions("lms_admin", "lms_learn", "student_portal")
  async getIeltsFileUrl(@CurrentUser() user: AuthUser, @Query("key") rawKey: string) {
    if (!rawKey) throw new BadRequestException("Missing key query parameter");
    const key = this.storage.assertValidKey(rawKey);
    const record = await this.prisma.fileObject.findFirst({
      where: { key, organizationId: user.organizationId },
    });
    if (!record) throw new NotFoundException("File not found");
    if (this.storage.isR2Configured()) {
      return this.storage.getSignedReadUrl(key);
    }
    return {
      url: `/api/v1/ielts/files/stream?key=${encodeURIComponent(key)}`,
      provider: "local-fallback",
      expiresIn: 900,
    };
  }

  @Get("files/stream")
  @RequirePermissions("lms_admin", "lms_learn", "student_portal")
  async streamIeltsFile(
    @CurrentUser() user: AuthUser,
    @Query("key") rawKey: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    if (this.storage.isR2Configured()) {
      throw new BadRequestException("Use signed R2 URL from /api/v1/ielts/files/url");
    }
    if (!rawKey) throw new BadRequestException("Missing key query parameter");
    const key = this.storage.assertValidKey(rawKey);
    const record = await this.prisma.fileObject.findFirst({
      where: { key, organizationId: user.organizationId },
    });
    if (!record) throw new NotFoundException("File not found");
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
      const [startStr, endStr] = range.replace(/bytes=/, "").split("-");
      const start = Math.max(0, Number.parseInt(startStr || "0", 10));
      const end = endStr ? Math.min(total - 1, Number.parseInt(endStr, 10)) : total - 1;
      res.status(206);
      res.setHeader("Content-Range", `bytes ${start}-${end}/${total}`);
      res.setHeader("Content-Length", String(end - start + 1));
      fs.createReadStream(fullPath, { start, end }).pipe(res);
      return;
    }
    res.setHeader("Content-Length", String(total));
    fs.createReadStream(fullPath).pipe(res);
  }

  @Post("sections/:sectionId/questions")
  @RequirePermissions("lms_admin")
  async addQuestion(@CurrentUser() user: AuthUser, @Param("sectionId") sectionId: string, @Body() body: unknown) {
    const data = parseBody(addQuestionSchema, body);
    const section = await this.prisma.ieltsSection.findUnique({
      where: { id: sectionId },
      include: { test: true, questions: true },
    });
    if (!section || section.test.organizationId !== user.organizationId) {
      throw new NotFoundException("Section not found");
    }
    return this.prisma.ieltsQuestion.create({
      data: {
        sectionId,
        questionType: data.questionType,
        prompt: data.prompt,
        options: data.options ?? [],
        correctAnswer: data.correctAnswer?.trim() || null,
        orderIndex: section.questions.length,
      },
    });
  }

  @Get("attempts")
  @RequirePermissions("lms_admin", "lms_learn", "student_portal")
  listAttempts(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    const isStudent = user.userType === "student" || user.roleId === "student";
    return this.prisma.ieltsAttempt.findMany({
      where: {
        ...branchWhere(user, branchId),
        ...(isStudent ? { studentId: user.studentId ?? user.staffId } : {}),
      },
      include: {
        test: { select: { id: true, title: true, moduleType: true } },
      },
      orderBy: { startedAt: "desc" },
    });
  }

  @Post("tests/:id/start")
  @RequirePermissions("lms_admin", "lms_learn", "student_portal")
  async startAttempt(@CurrentUser() user: AuthUser, @Param("id") testId: string, @Body() body: unknown) {
    const data = parseBody(startAttemptSchema, body ?? {});
    const test = await this.prisma.ieltsMockTest.findFirst({
      where: { id: testId, ...branchWhere(user) },
    });
    if (!test) throw new NotFoundException("IELTS mock test not found");

    const isStudent = user.userType === "student" || user.roleId === "student";
    let studentId: string | null = isStudent ? (user.studentId ?? user.staffId) : (data.studentId || null);
    if (!isStudent && studentId) {
      const stu = await this.prisma.student.findFirst({
        where: { id: studentId, ...branchWhere(user) },
        select: { id: true },
      });
      if (!stu) throw new BadRequestException("Selected student does not belong to your branch/organization");
    }

    const deadlineAt = new Date(Date.now() + test.durationMinutes * 60_000);
    return this.prisma.ieltsAttempt.create({
      data: {
        organizationId: user.organizationId,
        branchId: test.branchId,
        testId: test.id,
        studentId,
        takenByStaffId: user.staffId,
        status: "In Progress",
        deadlineAt,
        answers: {},
      },
      include: { test: { select: { id: true, title: true, moduleType: true } } },
    });
  }

  @Post("attempts/:id/submit")
  @RequirePermissions("lms_admin", "lms_learn", "student_portal")
  async submitAttempt(@CurrentUser() user: AuthUser, @Param("id") attemptId: string, @Body() body: unknown) {
    const { answers, speakingAudioKeys } = parseBody(submitAttemptSchema, body);
    const attempt = await this.prisma.ieltsAttempt.findFirst({
      where: { id: attemptId, organizationId: user.organizationId },
      include: {
        test: {
          include: {
            sections: { include: { questions: true } },
          },
        },
      },
    });
    if (!attempt) throw new NotFoundException("Attempt not found");
    const isOwner =
      attempt.takenByStaffId === user.staffId ||
      (user.studentId && attempt.studentId === user.studentId);
    if (!isOwner) {
      throw new ForbiddenException("You can only submit your own test attempt");
    }
    if (attempt.status !== "In Progress") {
      throw new BadRequestException("Attempt has already been submitted");
    }
    if (attempt.deadlineAt && Date.now() > attempt.deadlineAt.getTime() + 60_000) {
      throw new BadRequestException("Mock test time limit exceeded");
    }

    const gradeSkill = (skill: "Listening" | "Reading") => {
      const qs = attempt.test.sections
        .filter((s) => s.skill === skill)
        .flatMap((s) => s.questions)
        .filter((q) => Boolean(q.correctAnswer));
      if (qs.length === 0) return { band: null as number | null, correct: 0, total: 0 };
      const correct = qs.filter((q) => {
        const expectedList = (q.correctAnswer ?? "")
          .split("|")
          .map((item) => item.trim().toLowerCase())
          .filter(Boolean);
        const actual = (answers[q.id] ?? "").trim().toLowerCase();
        return expectedList.length > 0 && expectedList.includes(actual);
      }).length;
      return {
        band: scoreToIeltsBand(correct, qs.length, skill, attempt.test.moduleType),
        correct,
        total: qs.length,
      };
    };

    const listeningResult = gradeSkill("Listening");
    const readingResult = gradeSkill("Reading");
    const listeningBand = listeningResult.band;
    const readingBand = readingResult.band;
    const hasSubjective = attempt.test.sections.some((s) => s.skill === "Writing" || s.skill === "Speaking");
    const overallBand = hasSubjective ? null : computeOverallBand([listeningBand, readingBand]);
    const status = hasSubjective ? "Submitted" : "Graded";

    const updated = await this.prisma.ieltsAttempt.update({
      where: { id: attemptId },
      data: {
        answers,
        ...(speakingAudioKeys ? { speakingAudioKeys } : {}),
        rawScores: {
          listeningCorrect: listeningResult.correct,
          listeningTotal: listeningResult.total,
          readingCorrect: readingResult.correct,
          readingTotal: readingResult.total,
        },
        listeningBand,
        readingBand,
        overallBand,
        status,
        submittedAt: new Date(),
        ...(status === "Graded" ? { gradedAt: new Date() } : {}),
      },
      include: { test: { select: { id: true, title: true, moduleType: true } } },
    });

    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Submitted IELTS mock test",
      entityType: "IELTS",
      entityLabel: attempt.test.title,
      detail: overallBand ? `Auto-graded Band ${overallBand}` : "Submitted for Writing/Speaking grading",
    });

    return updated;
  }

  @Post("attempts/:id/grade")
  @RequirePermissions("lms_admin")
  async gradeAttempt(@CurrentUser() user: AuthUser, @Param("id") attemptId: string, @Body() body: unknown) {
    const data = parseBody(gradeAttemptSchema, body);
    const attempt = await this.prisma.ieltsAttempt.findFirst({
      where: { id: attemptId, ...branchWhere(user) },
      include: { test: { select: { id: true, title: true, moduleType: true } } },
    });
    if (!attempt) throw new NotFoundException("Attempt not found");

    const computedWriting = data.writingCriteria
      ? roundToHalfBand(
          (data.writingCriteria.taskResponse +
            data.writingCriteria.coherence +
            data.writingCriteria.lexical +
            data.writingCriteria.grammar) /
            4,
        )
      : undefined;
    const computedSpeaking = data.speakingCriteria
      ? roundToHalfBand(
          (data.speakingCriteria.fluency +
            data.speakingCriteria.lexical +
            data.speakingCriteria.grammar +
            data.speakingCriteria.pronunciation) /
            4,
        )
      : undefined;

    const listeningBand = data.listeningBand !== undefined ? roundToHalfBand(data.listeningBand) : attempt.listeningBand;
    const readingBand = data.readingBand !== undefined ? roundToHalfBand(data.readingBand) : attempt.readingBand;
    const writingBand = computedWriting !== undefined
      ? computedWriting
      : data.writingBand !== undefined
        ? roundToHalfBand(data.writingBand)
        : attempt.writingBand;
    const speakingBand = computedSpeaking !== undefined
      ? computedSpeaking
      : data.speakingBand !== undefined
        ? roundToHalfBand(data.speakingBand)
        : attempt.speakingBand;
    const overallBand = computeOverallBand([listeningBand, readingBand, writingBand, speakingBand]);

    const updated = await this.prisma.ieltsAttempt.update({
      where: { id: attemptId },
      data: {
        listeningBand,
        readingBand,
        writingBand,
        speakingBand,
        ...(data.writingCriteria ? { writingCriteria: data.writingCriteria } : {}),
        ...(data.speakingCriteria ? { speakingCriteria: data.speakingCriteria } : {}),
        overallBand,
        examinerFeedback: data.examinerFeedback || null,
        status: "Graded",
        gradedAt: new Date(),
      },
      include: { test: { select: { id: true, title: true, moduleType: true } } },
    });

    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Graded IELTS mock test",
      entityType: "IELTS",
      entityLabel: attempt.test.title,
      detail: `Overall Band ${overallBand ?? "-"}`,
    });

    if (updated.studentId) {
      await this.audit.notify({
        organizationId: user.organizationId,
        audience: "student",
        targetStudentId: updated.studentId,
        category: "IELTS",
        title: `IELTS Result Ready: ${attempt.test.title}`,
        message: `Official Overall Band: ${overallBand ?? "-"}`,
        link: "/student-portal",
      });
    }

    return updated;
  }

  @Get("attempts/:id/trf.pdf")
  @RequirePermissions("lms_admin", "lms_learn", "student_portal")
  async downloadTrfPdf(@CurrentUser() user: AuthUser, @Param("id") attemptId: string, @Res() res: Response) {
    const attempt = await this.prisma.ieltsAttempt.findFirst({
      where: { id: attemptId, ...branchWhere(user) },
      include: {
        organization: { select: { name: true } },
        branch: { select: { name: true, city: true, code: true } },
        test: { select: { title: true, moduleType: true, category: true } },
      },
    });
    if (!attempt) throw new NotFoundException("Attempt not found");
    const isStudent = user.userType === "student" || user.roleId === "student";
    if (isStudent && attempt.studentId !== (user.studentId ?? user.staffId)) {
      throw new ForbiddenException("You can only download your own TRF");
    }

    const candidate = attempt.studentId
      ? await this.prisma.student.findUnique({
          where: { id: attempt.studentId },
          select: { fullName: true, studentCode: true, email: true },
        })
      : await this.prisma.staffMember.findUnique({
          where: { id: attempt.takenByStaffId },
          select: { fullName: true, email: true },
        });

    const doc = new PDFDocument({ size: "A4", margin: 48 });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="IELTS-TRF-${attempt.id.slice(-8)}.pdf"`);
    doc.pipe(res);

    doc.fontSize(18).fillColor("#182033").text("IELTS MOCK TEST REPORT FORM (TRF)", { align: "center" });
    doc.fontSize(10).fillColor("#778096").text(`${attempt.organization.name} · ${attempt.branch.name} (${attempt.branch.code})`, { align: "center" });
    doc.moveDown(1.2);

    doc.fontSize(11).fillColor("#182033");
    doc.text(`Candidate Name: ${candidate?.fullName ?? "Candidate"}`);
    if (candidate && "studentCode" in candidate && candidate.studentCode) {
      doc.text(`Candidate Number: ${candidate.studentCode}`);
    }
    doc.text(`Test Title: ${attempt.test.title}`);
    doc.text(`Module: ${attempt.test.moduleType} (${attempt.test.category})`);
    doc.text(`Test Date: ${(attempt.submittedAt ?? attempt.startedAt).toISOString().slice(0, 10)}`);
    doc.text(`TRF Reference: ${attempt.id}`);
    doc.moveDown(1);

    doc.fontSize(12).fillColor("#6258D9").text("Test Results (Band Scores 0 – 9)");
    doc.moveDown(0.4);
    doc.fontSize(11).fillColor("#182033");
    doc.text(`Listening: ${attempt.listeningBand ?? "-"}`);
    doc.text(`Reading: ${attempt.readingBand ?? "-"}`);
    doc.text(`Writing: ${attempt.writingBand ?? "-"}`);
    doc.text(`Speaking: ${attempt.speakingBand ?? "-"}`);
    doc.moveDown(0.6);
    doc.fontSize(14).fillColor("#168B79").text(`Overall Band Score: ${attempt.overallBand ?? "Pending"}   |   CEFR Level: ${bandToCefr(attempt.overallBand)}`);

    if (attempt.examinerFeedback) {
      doc.moveDown(1);
      doc.fontSize(11).fillColor("#182033").text("Examiner Comments:");
      doc.fontSize(10).fillColor("#4B5563").text(attempt.examinerFeedback);
    }

    doc.moveDown(1.5);
    doc.fontSize(8).fillColor("#778096").text("Note: This is an official-format mock IELTS Test Report Form issued by the consultancy for academic preparation.");
    doc.end();
  }

  @Delete("sections/:sectionId")
  @RequirePermissions("lms_admin")
  async deleteSection(@CurrentUser() user: AuthUser, @Param("sectionId") sectionId: string) {
    const sec = await this.prisma.ieltsSection.findUnique({ where: { id: sectionId }, include: { test: true } });
    if (!sec || sec.test.organizationId !== user.organizationId) throw new NotFoundException("Section not found");
    await this.prisma.ieltsSection.delete({ where: { id: sectionId } });
    return { ok: true };
  }

  @Delete("questions/:questionId")
  @RequirePermissions("lms_admin")
  async deleteQuestion(@CurrentUser() user: AuthUser, @Param("questionId") questionId: string) {
    const q = await this.prisma.ieltsQuestion.findUnique({
      where: { id: questionId },
      include: { section: { include: { test: true } } },
    });
    if (!q || q.section.test.organizationId !== user.organizationId) throw new NotFoundException("Question not found");
    await this.prisma.ieltsQuestion.delete({ where: { id: questionId } });
    return { ok: true };
  }
}

@Module({
  controllers: [IeltsController],
})
export class IeltsModule {}
