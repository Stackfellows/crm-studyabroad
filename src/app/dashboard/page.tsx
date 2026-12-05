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
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useDemoStore } from "@/store/demo-store";
import { generateDeterministicAIInsights } from "@/lib/ai-mock";
import { AIInsightCard, KpiCard, PageHeader, StatusBadge } from "@/components/ui/primitives";

const CHART_COLORS = ["#6258D9", "#168B79", "#3B82F6", "#D99A28", "#8B5CF6", "#D95757"];

export default function DashboardPage() {
  const store = useDemoStore();
  const insights = useMemo(() => generateDeterministicAIInsights(store), [store]);

  const offersCount = store.applications.filter(
    (a) => a.status === "Conditional Offer" || a.status === "Unconditional Offer"
  ).length;
  const overdueTasks = store.tasks.filter((t) => t.status !== "Done" && t.dueAt < "2026-12-05").length;
  const outstandingFees = store.feeAgreements.reduce(
    (sum, f) => sum + Math.max(0, f.totalAmount - f.paidAmount),
    0
  );
  const activeVisitors = store.visitors.filter(
    (v) => v.status === "Waiting" || v.status === "Meeting"
  ).length;

  const funnelData = useMemo(() => {
    const stages = [
      "New",
      "Contacted",
      "Qualified",
      "Consultation Booked",
      "Documents Pending",
      "Converted",
    ];
    return stages.map((stage) => ({
      stage: stage.replace("Consultation ", "Consult. "),
      count: store.leads.filter((l) => l.status === stage).length,
    }));
  }, [store.leads]);

  const appStatusData = useMemo(() => {
    const map = new Map<string, number>();
    store.applications.forEach((a) => map.set(a.status, (map.get(a.status) ?? 0) + 1));
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [store.applications]);

  return (
    <div>
      <PageHeader
        title="Consultancy Overview"
        subtitle={`${store.organization.name} · Live operational snapshot`}
        breadcrumbs={["Overview", "Dashboard"]}
        actions={
          <>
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
        <KpiCard
          label="Total CRM Leads"
          value={store.leads.length}
          hint={`${store.leads.filter((l) => l.status === "New").length} new enquiries`}
          icon={Users}
          tone="accent"
        />
        <KpiCard
          label="Active Students"
          value={store.students.length}
          hint={`${store.visaCases.length} active visa cases`}
          icon={GraduationCap}
          tone="teal"
        />
        <KpiCard
          label="Applications & Offers"
          value={`${store.applications.length} / ${offersCount}`}
          hint="Total applications / Offers"
          icon={Award}
          tone="accent"
        />
        <KpiCard
          label="Overdue Tasks"
          value={overdueTasks}
          hint={`${store.tasks.filter((t) => t.status !== "Done").length} open tasks`}
          icon={AlertCircle}
          tone="danger"
        />
        <KpiCard
          label="Outstanding Fees"
          value={`£${outstandingFees.toLocaleString()}`}
          hint="Across 12 fee agreements"
          icon={Wallet}
          tone="amber"
        />
        <KpiCard
          label="Reception Queue"
          value={activeVisitors}
          hint="Waiting or in meeting now"
          icon={DoorOpen}
          tone="teal"
        />
        <KpiCard
          label="Partner Universities"
          value={store.universities.length}
          hint="Demo directory records"
          icon={FileText}
          tone="neutral"
        />
        <KpiCard
          label="WhatsApp Previews"
          value={store.automationLogs.length}
          hint="Preview only — Not Sent"
          icon={FileText}
          tone="neutral"
        />
      </div>

      {/* Charts */}
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#182033]">Lead Conversion Funnel</h2>
              <p className="text-xs text-[#778096]">Distribution across CRM pipeline stages</p>
            </div>
            <Link href="/leads" className="text-xs font-medium text-[#6258D9] hover:underline">
              View Leads
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData}>
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: "#778096" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#778096" }} />
                <Tooltip />
                <Bar dataKey="count" fill="#6258D9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#182033]">Application Pipeline Status</h2>
              <p className="text-xs text-[#778096]">Current admissions stages</p>
            </div>
            <Link href="/applications" className="text-xs font-medium text-[#6258D9] hover:underline">
              View Applications
            </Link>
          </div>
          <div className="grid items-center gap-4 sm:grid-cols-2">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={appStatusData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={78}
                    paddingAngle={3}
                  >
                    {appStatusData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2">
              {appStatusData.map((entry, idx) => (
                <div key={entry.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-[#182033]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    {entry.name}
                  </span>
                  <span className="font-semibold tabular-nums">{entry.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* AI Mock Insights + Recent Activity */}
      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#182033]">AI Assistant Insights (Mock)</h2>
              <p className="text-xs text-[#778096]">
                Deterministic local rules only · Human review required before action
              </p>
            </div>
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
                    dueAt: "2026-12-06",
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
            <Link
              href="/activity"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#6258D9] hover:underline"
            >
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
