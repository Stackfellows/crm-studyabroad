"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Users,
  GraduationCap,
  FileText,
  Award,
  AlertCircle,
  Wallet,
  DoorOpen,
  ArrowRight,
  Shield,
  BookOpen,
} from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { formatMoney } from "@/lib/format";
import { generateDeterministicAIInsights } from "@/lib/ai-mock";
import { AIInsightCard, KpiCard, PageHeader, StatusBadge } from "@/components/ui/primitives";
import { DashboardCharts } from "@/features/dashboard/DashboardCharts";

export default function DashboardPage() {
  const store = useDemoStore();
  const insights = useMemo(() => generateDeterministicAIInsights(store), [store]);

  const offersCount = store.applications.filter(
    (a) => a.status === "Conditional Offer" || a.status === "Unconditional Offer"
  ).length;
  const today = new Date().toISOString().slice(0, 10);
  const overdueTasks = store.tasks.filter((t) => t.status !== "Done" && t.dueAt < today).length;
  const outstandingFees = store.feeAgreements.reduce(
    (sum, f) => sum + Math.max(0, f.totalAmount - f.paidAmount),
    0
  );
  const activeVisitors = store.visitors.filter(
    (v) => v.status === "Waiting" || v.status === "Meeting"
  ).length;

  return (
    <div>
      <PageHeader
        title="Consultancy Overview"
        subtitle={`${store.organization.name} · Live operational snapshot`}
        breadcrumbs={["Overview", "Dashboard"]}
        actions={
          <>
            <Link
              href="/super-admin"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#6258D9]/30 bg-[#6258D9]/10 px-3 py-2 text-xs font-semibold text-[#6258D9] hover:bg-[#6258D9]/15"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Super Admin</span>
            </Link>
            <Link
              href="/lms"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#168B79]/30 bg-[#168B79]/10 px-3 py-2 text-xs font-semibold text-[#168B79] hover:bg-[#168B79]/15"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>LMS Learning</span>
            </Link>
            <Link
              href="/leads"
              className="rounded-lg border border-[#E8EAF1] bg-white px-3 py-2 text-xs font-medium text-[#182033] hover:bg-[#F5F6FA]"
            >
              Manage Leads
            </Link>
            <Link
              href="/reception"
              className="rounded-lg bg-[#6258D9] px-3 py-2 text-xs font-medium text-white hover:bg-[#5248c7]"
            >
              Reception Queue
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total CRM Leads" value={store.leads.length} hint={`${store.leads.filter((l) => l.status === "New").length} new enquiries`} icon={Users} tone="accent" />
        <KpiCard label="Active Students" value={store.students.length} hint={`${store.visaCases.length} active visa cases`} icon={GraduationCap} tone="teal" />
        <KpiCard label="Applications & Offers" value={`${store.applications.length} / ${offersCount}`} hint="Total applications / Offers" icon={Award} tone="accent" />
        <KpiCard label="Overdue Tasks" value={overdueTasks} hint={`${store.tasks.filter((t) => t.status !== "Done").length} open tasks`} icon={AlertCircle} tone="danger" />
        <KpiCard label="Outstanding Fees" value={formatMoney(outstandingFees, store.organization.currency)} hint="Across 12 fee agreements" icon={Wallet} tone="amber" />
        <KpiCard label="Reception Queue" value={activeVisitors} hint="Waiting or in meeting now" icon={DoorOpen} tone="teal" />
        <KpiCard label="Partner Universities" value={store.universities.length} hint="Demo directory records" icon={FileText} tone="neutral" />
        <KpiCard label="LMS Courses" value={store.lmsCourses.length} hint="Protected videos & quizzes" icon={BookOpen} tone="neutral" />
      </div>

      <DashboardCharts />

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <div>
            <h2 className="text-sm font-semibold text-[#182033]">AI Assistant Insights (Mock)</h2>
            <p className="text-xs text-[#778096]">
              Deterministic local rules only · Human review required before action
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {insights.map((ins) => (
              <AIInsightCard
                key={ins.id}
                insight={ins}
                onCreateTask={(item) =>
                  store.createTask({
                    title: item.suggestedTaskTitle,
                    description: item.rationale,
                    type: "Follow-up",
                    priority: "High",
                    assigneeId: item.suggestedAssigneeId,
                    dueAt: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
                    relatedEntityType: item.relatedEntityType,
                    relatedEntityId: item.relatedEntityId,
                  })
                }
              />
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#182033]">Recent Activity</h2>
            <Link href="/activity" className="inline-flex items-center gap-1 text-xs font-medium text-[#6258D9] hover:underline">
              All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="space-y-3">
            {store.activity.slice(0, 6).map((act) => {
              const actor = store.staff.find((s) => s.id === act.actorId);
              return (
                <div key={act.id} className="border-b border-[#E8EAF1] pb-2.5 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#182033]">{act.action}</span>
                    <StatusBadge label={act.entityType} />
                  </div>
                  <p className="mt-0.5 text-xs text-[#778096]">
                    {actor?.fullName ?? "Staff"} · {act.entityLabel}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
