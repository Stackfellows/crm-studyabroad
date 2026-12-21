import type { DemoState } from "@/types/domain";

export interface AIInsight {
  id: string;
  category: "Lead Priority" | "Deadline Risk" | "Missing Documents" | "Task Digest";
  title: string;
  rationale: string;
  suggestedTaskTitle: string;
  suggestedAssigneeId: string;
  relatedEntityType?: "Lead" | "Student" | "Application";
  relatedEntityId?: string;
  severity: "info" | "warning" | "high";
}

export function generateDeterministicAIInsights(state: DemoState): AIInsight[] {
  const insights: AIInsight[] = [];

  const urgentNewLeads = state.leads.filter(
    (l) => (l.status === "New" || l.status === "Contacted") && (l.priority === "Urgent" || l.priority === "High")
  );
  if (urgentNewLeads.length > 0) {
    const top = urgentNewLeads[0];
    insights.push({
      id: "ai-lead-priority",
      category: "Lead Priority",
      title: `Prioritize ${top.fullName} (${top.destinationCountry} · ${top.intake})`,
      rationale: `${urgentNewLeads.length} high/urgent leads remain in ${top.status} stage. Deterministic rule flagged ${top.source} enquiry due to ${top.priority} priority.`,
      suggestedTaskTitle: `Review & call high-priority lead: ${top.fullName}`,
      suggestedAssigneeId: top.assignedToId,
      relatedEntityType: "Lead",
      relatedEntityId: top.id,
      severity: "high",
    });
  }

  const blockedApps = state.applications.filter(
    (a) => a.missingDocuments.length > 0 && (a.status === "Draft" || a.status === "Documents Pending")
  );
  if (blockedApps.length > 0) {
    const app = blockedApps[0];
    const stu = state.students.find((s) => s.id === app.studentId);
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

  const today = new Date().toISOString().slice(0, 10);
  const overdueTasks = state.tasks.filter((t) => t.status !== "Done" && t.dueAt < today);
  if (overdueTasks.length > 0) {
    insights.push({
      id: "ai-task-digest",
      category: "Task Digest",
      title: `${overdueTasks.length} overdue operational tasks detected`,
      rationale: `Oldest overdue item: "${overdueTasks[0].title}" (due ${overdueTasks[0].dueAt}). Recommend human triage in today's standup.`,
      suggestedTaskTitle: `Triage ${overdueTasks.length} overdue team tasks`,
      suggestedAssigneeId: "stf-2",
      severity: "warning",
    });
  }

  const overdueFees = state.feeAgreements.filter((f) =>
    f.installments.some((i) => i.status === "Overdue")
  );
  if (overdueFees.length > 0) {
    const agr = overdueFees[0];
    const stu = state.students.find((s) => s.id === agr.studentId);
    insights.push({
      id: "ai-fee-risk",
      category: "Deadline Risk",
      title: `Overdue installment review for ${stu?.fullName ?? "student"}`,
      rationale: `Deterministic ledger check found ${overdueFees.length} fee agreements with overdue installments.`,
      suggestedTaskTitle: `Human review: overdue fee follow-up for ${stu?.fullName ?? "student"}`,
      suggestedAssigneeId: "stf-6",
      relatedEntityType: "Student",
      relatedEntityId: agr.studentId,
      severity: "info",
    });
  }

  return insights;
}
