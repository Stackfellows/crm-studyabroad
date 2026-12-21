"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { GitBranch, BookOpen } from "lucide-react";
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
import { StatusBadge } from "@/components/ui/primitives";

const CHART_COLORS = ["#6258D9", "#168B79", "#3B82F6", "#D99A28", "#8B5CF6", "#D95757"];

export function DashboardCharts() {
  const store = useDemoStore();

  const funnelData = useMemo(() => {
    const stages: Array<{ status: string; label: string }> = [
      { status: "New", label: "New" },
      { status: "Contacted", label: "Contacted" },
      { status: "Qualified", label: "Qualified" },
      { status: "Consultation Booked", label: "Consult." },
      { status: "Documents Pending", label: "Docs Pending" },
      { status: "Converted", label: "Converted" },
    ];
    return stages.map(({ status, label }) => ({
      stage: label,
      count: store.leads.filter((l) => l.status === status).length,
    }));
  }, [store.leads]);

  const appStatusData = useMemo(() => {
    const map = new Map<string, number>();
    store.applications.forEach((a) => map.set(a.status, (map.get(a.status) ?? 0) + 1));
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [store.applications]);

  return (
    <>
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
                <XAxis dataKey="stage" interval={0} tick={{ fontSize: 11, fill: "#778096" }} />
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
                  <Pie data={appStatusData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={78} paddingAngle={3}>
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
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                    {entry.name}
                  </span>
                  <span className="font-semibold tabular-nums">{entry.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-[#6258D9]" />
              <div>
                <h2 className="text-sm font-semibold text-[#182033]">Multi-Branch Performance (Super Admin)</h2>
                <p className="text-xs text-[#778096]">{store.branches.length} branches · Central oversight</p>
              </div>
            </div>
            <Link href="/super-admin" className="text-xs font-semibold text-[#6258D9] hover:underline">
              Open Super Admin →
            </Link>
          </div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={store.branches.map((b) => ({ code: b.code, revenue: b.monthlyRevenue, target: b.monthlyTarget }))}>
                <XAxis dataKey="code" tick={{ fontSize: 11, fill: "#778096" }} />
                <YAxis tick={{ fontSize: 11, fill: "#778096" }} />
                <Tooltip />
                <Bar dataKey="revenue" name="Revenue (PKR)" fill="#168B79" radius={[4, 4, 0, 0]} />
                <Bar dataKey="target" name="Target (PKR)" fill="#6258D9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#168B79]" />
              <div>
                <h2 className="text-sm font-semibold text-[#182033]">Lightweight LMS · Courses & Quizzes</h2>
                <p className="text-xs text-[#778096]">{store.lmsCourses.length} courses · Protected playback</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <Link href="/lms" className="text-[#168B79] hover:underline">Learning Portal →</Link>
              <Link href="/lms/admin" className="text-[#6258D9] hover:underline">LMS Studio →</Link>
            </div>
          </div>
          <div className="space-y-2.5">
            {store.lmsCourses.map((c) => (
              <Link
                key={c.id}
                href={`/lms/courses/${c.id}`}
                className="flex items-center justify-between rounded-lg border border-[#E8EAF1] p-3 hover:border-[#6258D9]/50 hover:bg-[#F5F6FA]/60"
              >
                <div>
                  <div className="text-xs font-semibold text-[#182033]">{c.title}</div>
                  <div className="text-[11px] text-[#778096]">
                    {c.category} · {c.videos.length} Videos · {c.pdfs.length} PDFs · {c.quiz.length} Qs
                  </div>
                </div>
                <StatusBadge label={c.thumbnailLabel} />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
