import { Controller, Get, Module, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { PrismaService } from "../prisma/prisma.module";
import { JobsService } from "../jobs/jobs.module";
import { AnyAuthenticated, AuthUser, CurrentUser, Public, branchWhere } from "../common/auth.utils";
import { canAccessAllBranches, hasAnyPermission } from "../common/roles";
import { sanitizeStaff } from "../auth/auth.module";

@ApiTags("system")
@Controller("api")
export class BootstrapController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jobs: JobsService,
  ) {}

  @Public()
  @Get("health")
  async health() {
    await this.prisma.$queryRaw`SELECT 1`;
    return {
      ok: true,
      db: "postgres",
      queue: this.jobs.isHealthy() ? "pg-boss" : "unavailable",
      timestamp: new Date().toISOString(),
    };
  }

  @AnyAuthenticated()
  @Get("v1/bootstrap")
  async bootstrap(@CurrentUser() user: AuthUser, @Query("branchId") requestedBranchId?: string) {
    if (user.userType === "student" || user.roleId === "student") {
      const [org, branch] = await Promise.all([
        this.prisma.organization.findUniqueOrThrow({ where: { id: user.organizationId } }),
        this.prisma.branch.findUniqueOrThrow({ where: { id: user.branchId } }),
      ]);
      return {
        organization: {
          id: org.id,
          name: org.name,
          code: org.code,
          timezone: org.timezone,
          currency: org.currency,
          locale: org.locale,
          tagline: org.tagline,
          featureFlags: {
            whatsappPreview: org.whatsappPreview,
            aiMockInsights: org.aiMockInsights,
            receptionQueue: org.receptionQueue,
            payrollPreview: org.payrollPreview,
          },
        },
        branches: [branch],
        activeBranchId: branch.id,
        currentRoleId: "student",
        currentUserId: user.studentId ?? user.staffId,
        canAccessAllBranches: false,
        staff: [],
        leads: [],
        students: [],
        universities: [],
        applications: [],
        visaCases: [],
        tasks: [],
        visitors: [],
        attendance: [],
        equipment: [],
        feeAgreements: [],
        payments: [],
        expenses: [],
        payroll: [],
        notifications: [],
        activity: [],
        lmsCourses: [],
        lmsProgress: [],
        templates: [],
        automationLogs: [],
      };
    }

    const allBranches = canAccessAllBranches(user.roleId);
    const activeBranchId = allBranches
      ? requestedBranchId && requestedBranchId !== "all"
        ? requestedBranchId
        : "all"
      : user.branchId;
    const where = branchWhere(user, activeBranchId);

    const [
      org,
      branches,
      staff,
      leads,
      students,
      universities,
      applications,
      visaCases,
      tasks,
      visitors,
      attendance,
      equipment,
      feeAgreements,
      payments,
      expenses,
      payroll,
      notifications,
      activity,
      lmsCourses,
      lmsProgress,
    ] = await Promise.all([
      this.prisma.organization.findUniqueOrThrow({ where: { id: user.organizationId } }),
      this.prisma.branch.findMany({
        where: allBranches ? { organizationId: user.organizationId } : { organizationId: user.organizationId, id: user.branchId },
        orderBy: { createdAt: "asc" },
      }),
      this.prisma.staffMember.findMany({
        where: allBranches ? { organizationId: user.organizationId } : { organizationId: user.organizationId, branchId: user.branchId },
        orderBy: { createdAt: "asc" },
      }),
      this.prisma.lead.findMany({
        where,
        include: { notes: { orderBy: { createdAt: "desc" } } },
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.student.findMany({
        where,
        include: { documents: true },
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.university.findMany({
        where: { organizationId: user.organizationId },
        orderBy: { name: "asc" },
      }),
      this.prisma.application.findMany({ where, orderBy: { updatedAt: "desc" } }),
      this.prisma.visaCase.findMany({ where, orderBy: { updatedAt: "desc" } }),
      this.prisma.task.findMany({
        where,
        include: { comments: { orderBy: { createdAt: "asc" } } },
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.visitor.findMany({ where, orderBy: { arrivedAt: "desc" } }),
      this.prisma.attendanceSession.findMany({ where, orderBy: [{ date: "desc" }, { staffId: "asc" }] }),
      this.prisma.equipmentAsset.findMany({
        where,
        include: { history: { orderBy: { timestamp: "desc" } } },
        orderBy: { name: "asc" },
      }),
      this.prisma.feeAgreement.findMany({
        where,
        include: { installments: { orderBy: { dueDate: "asc" } } },
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.payment.findMany({ where, orderBy: { paidAt: "desc" } }),
      this.prisma.expense.findMany({ where, orderBy: { date: "desc" } }),
      this.prisma.payrollRow.findMany({ where, orderBy: { staffId: "asc" } }),
      this.prisma.appNotification.findMany({
        where: { organizationId: user.organizationId },
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.activityEvent.findMany({
        where: { organizationId: user.organizationId },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      this.prisma.lmsCourse.findMany({
        where,
        include: { videos: true, pdfs: true, quiz: true },
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.lmsProgress.findMany({
        where: { course: { organizationId: user.organizationId } },
      }),
    ]);

    const isLmsAdmin = hasAnyPermission(user.roleId, ["lms_admin"], user.customPermissions ?? []);
    const sanitizedCourses = lmsCourses.map((c) => ({
      ...c,
      quiz: isLmsAdmin ? c.quiz : c.quiz.map(({ correctIndex: _hidden, ...q }) => q),
    }));

    return {
      organization: {
        id: org.id,
        name: org.name,
        code: org.code,
        timezone: org.timezone,
        currency: org.currency,
        locale: org.locale,
        tagline: org.tagline,
        featureFlags: {
          whatsappPreview: org.whatsappPreview,
          aiMockInsights: org.aiMockInsights,
          receptionQueue: org.receptionQueue,
          payrollPreview: org.payrollPreview,
        },
      },
      branches,
      activeBranchId,
      currentRoleId: user.roleId,
      currentUserId: user.staffId,
      canAccessAllBranches: allBranches,
      staff: staff.map(sanitizeStaff),
      leads,
      students,
      universities,
      applications,
      visaCases,
      tasks,
      visitors,
      attendance,
      equipment,
      feeAgreements,
      payments,
      expenses,
      payroll,
      notifications,
      activity,
      lmsCourses: sanitizedCourses,
      lmsProgress,
      // WhatsApp excluded from backend; empty arrays keep FE type compatible
      templates: [],
      automationLogs: [],
    };
  }
}

@Module({
  controllers: [BootstrapController],
})
export class BootstrapModule {}
