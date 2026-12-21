import { Controller, Get, Module, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { PrismaService } from "../prisma/prisma.module";
import { AuthUser, CurrentUser, RequirePermissions, branchWhere } from "../common/auth.utils";

@ApiTags("insights")
@Controller("api/v1")
export class InsightsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("activity")
  @RequirePermissions("all", "crm", "admissions", "operations", "finance", "reports")
  listActivity(@CurrentUser() user: AuthUser) {
    return this.prisma.activityEvent.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  }

  @Get("dashboard")
  @RequirePermissions("all", "crm", "admissions", "operations", "finance", "reports")
  async getDashboard(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    const where = branchWhere(user, branchId);
    const today = new Date().toISOString().slice(0, 10);

    const [leads, students, apps, tasks, visitors, agreements] = await Promise.all([
      this.prisma.lead.findMany({ where }),
      this.prisma.student.count({ where }),
      this.prisma.application.findMany({ where }),
      this.prisma.task.findMany({ where }),
      this.prisma.visitor.count({ where: { ...where, status: "Waiting" } }),
      this.prisma.feeAgreement.findMany({ where }),
    ]);

    const offers = apps.filter(
      (a) => a.status === "Conditional Offer" || a.status === "Unconditional Offer",
    ).length;
    const overdueTasks = tasks.filter((t) => t.status !== "Done" && t.dueAt < today).length;
    const totalFees = agreements.reduce((s, a) => s + a.totalAmount, 0);
    const collectedFees = agreements.reduce((s, a) => s + a.paidAmount, 0);

    return {
      totalLeads: leads.length,
      totalStudents: students,
      totalApplications: apps.length,
      offers,
      overdueTasks,
      waitingVisitors: visitors,
      outstandingFees: totalFees - collectedFees,
      collectedFees,
      today,
    };
  }

  @Get("ai/insights")
  @RequirePermissions("all", "crm", "admissions", "operations", "finance", "reports")
  async getAiInsights(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    const where = branchWhere(user, branchId);
    const today = new Date().toISOString().slice(0, 10);

    const [leads, apps, tasks, students] = await Promise.all([
      this.prisma.lead.findMany({ where }),
      this.prisma.application.findMany({ where }),
      this.prisma.task.findMany({ where }),
      this.prisma.student.findMany({ where }),
    ]);

    const insights: Array<{
      id: string;
      category: string;
      title: string;
      rationale: string;
      suggestedTaskTitle: string;
      suggestedAssigneeId: string;
      relatedEntityType?: string;
      relatedEntityId?: string;
      severity: "info" | "warning" | "high";
    }> = [];

    const urgentNewLeads = leads.filter(
      (l) => (l.status === "New" || l.status === "Contacted") && (l.priority === "Urgent" || l.priority === "High"),
    );
    if (urgentNewLeads.length > 0) {
      const top = urgentNewLeads[0];
      insights.push({
        id: "ai-lead-priority",
        category: "Lead Priority",
        title: `Prioritize ${top.fullName} (${top.destinationCountry} · ${top.intake})`,
        rationale: `${urgentNewLeads.length} high/urgent leads remain in ${top.status} stage.`,
        suggestedTaskTitle: `Review & call high-priority lead: ${top.fullName}`,
        suggestedAssigneeId: top.assignedToId,
        relatedEntityType: "Lead",
        relatedEntityId: top.id,
        severity: "high",
      });
    }

    const blockedApps = apps.filter(
      (a) => a.missingDocuments.length > 0 && (a.status === "Draft" || a.status === "Documents Pending"),
    );
    if (blockedApps.length > 0) {
      const app = blockedApps[0];
      const stu = students.find((s) => s.id === app.studentId);
      insights.push({
        id: "ai-missing-docs",
        category: "Missing Documents",
        title: `${blockedApps.length} applications blocked from submission`,
        rationale: `${stu?.fullName ?? "Student"} (${app.programName}) is missing ${app.missingDocuments.join(", ")} ahead of ${app.deadline}.`,
        suggestedTaskTitle: `Collect missing docs for ${stu?.fullName ?? "student"} (${app.programName})`,
        suggestedAssigneeId: app.officerId,
        relatedEntityType: "Application",
        relatedEntityId: app.id,
        severity: "warning",
      });
    }

    const overdueTasks = tasks.filter((t) => t.status !== "Done" && t.dueAt < today);
    if (overdueTasks.length > 0) {
      insights.push({
        id: "ai-task-digest",
        category: "Task Digest",
        title: `${overdueTasks.length} overdue operational tasks detected`,
        rationale: `Tasks past ${today} should be reviewed and reassigned if blocked.`,
        suggestedTaskTitle: "Review overdue operational task queue",
        suggestedAssigneeId: user.staffId,
        severity: "warning",
      });
    }

    return insights;
  }
}

@Module({
  controllers: [InsightsController],
})
export class InsightsModule {}
