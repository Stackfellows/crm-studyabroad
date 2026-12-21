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
  Post,
  Query,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { z } from "zod";
import { PrismaService } from "../prisma/prisma.module";
import { AuditService } from "../common/common.module";
import { hasAnyPermission } from "../common/roles";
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
  durationMinutes: z.number().int().min(1).max(120).default(20),
});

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
});

const gradeAttemptSchema = z.object({
  listeningBand: z.number().min(0).max(9).optional(),
  readingBand: z.number().min(0).max(9).optional(),
  writingBand: z.number().min(0).max(9).optional(),
  speakingBand: z.number().min(0).max(9).optional(),
  examinerFeedback: z.string().default(""),
});

function roundToHalfBand(raw: number): number {
  return Math.round(raw * 2) / 2;
}

function scoreToIeltsBand(correct: number, total: number): number {
  if (total <= 0) return 0;
  const pct = correct / total;
  if (pct >= 0.95) return 9.0;
  if (pct >= 0.88) return 8.5;
  if (pct >= 0.8) return 8.0;
  if (pct >= 0.72) return 7.5;
  if (pct >= 0.65) return 7.0;
  if (pct >= 0.55) return 6.5;
  if (pct >= 0.45) return 6.0;
  if (pct >= 0.35) return 5.5;
  if (pct >= 0.25) return 5.0;
  if (pct >= 0.15) return 4.5;
  return 4.0;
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
        durationMinutes: data.durationMinutes ?? 20,
        orderIndex: test.sections.length,
      },
      include: { questions: true },
    });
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
    const { answers } = parseBody(submitAttemptSchema, body);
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

    const gradeSkill = (skill: "Listening" | "Reading"): number | null => {
      const qs = attempt.test.sections
        .filter((s) => s.skill === skill)
        .flatMap((s) => s.questions)
        .filter((q) => Boolean(q.correctAnswer));
      if (qs.length === 0) return null;
      const correct = qs.filter((q) => {
        const expected = (q.correctAnswer ?? "").trim().toLowerCase();
        const actual = (answers[q.id] ?? "").trim().toLowerCase();
        return expected.length > 0 && actual === expected;
      }).length;
      return scoreToIeltsBand(correct, qs.length);
    };

    const listeningBand = gradeSkill("Listening");
    const readingBand = gradeSkill("Reading");
    const hasSubjective = attempt.test.sections.some((s) => s.skill === "Writing" || s.skill === "Speaking");
    const overallBand = hasSubjective ? null : computeOverallBand([listeningBand, readingBand]);
    const status = hasSubjective ? "Submitted" : "Graded";

    const updated = await this.prisma.ieltsAttempt.update({
      where: { id: attemptId },
      data: {
        answers,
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

    const listeningBand = data.listeningBand !== undefined ? roundToHalfBand(data.listeningBand) : attempt.listeningBand;
    const readingBand = data.readingBand !== undefined ? roundToHalfBand(data.readingBand) : attempt.readingBand;
    const writingBand = data.writingBand !== undefined ? roundToHalfBand(data.writingBand) : attempt.writingBand;
    const speakingBand = data.speakingBand !== undefined ? roundToHalfBand(data.speakingBand) : attempt.speakingBand;
    const overallBand = computeOverallBand([listeningBand, readingBand, writingBand, speakingBand]);

    const updated = await this.prisma.ieltsAttempt.update({
      where: { id: attemptId },
      data: {
        listeningBand,
        readingBand,
        writingBand,
        speakingBand,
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
