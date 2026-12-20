"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, BookOpen, Video, FileText, HelpCircle, PlayCircle, ArrowRight } from "lucide-react";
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
import { KpiCard, PageHeader, StatusBadge } from "@/components/ui/primitives";
import { CreateCourseDialog } from "@/features/lms/CreateCourseDialog";

const COLORS = ["#6258D9", "#168B79", "#D99A28", "#3B82F6"];

export default function LmsAdminPage() {
  const store = useDemoStore();
  const [createOpen, setCreateOpen] = useState(false);

  const engagementChart = useMemo(
    () =>
      store.lmsCourses.map((c) => ({
        name: c.thumbnailLabel,
        staff: c.assignedStaffIds.length,
        students: c.assignedStudentIds.length,
      })),
    [store.lmsCourses]
  );

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    store.lmsCourses.forEach((c) => map.set(c.category, (map.get(c.category) ?? 0) + 1));
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [store.lmsCourses]);

  return (
    <div>
      <PageHeader
        title="LMS · Admin & Trainer Studio"
        subtitle="Create courses, open any course studio sub-page to manage YouTube tutorials, PDFs, quizzes, and learner assignments"
        breadcrumbs={["Learning (LMS)", "Admin Studio"]}
        actions={
          <>
            <Link
              href="/lms"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF1] bg-white px-3.5 py-2 text-xs font-medium text-[#182033] hover:bg-[#F5F6FA]"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              <span>Preview User Portal</span>
            </Link>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#5248c7]"
            >
              <Plus className="h-4 w-4" />
              <span>Create Course</span>
            </button>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Published Courses" value={store.lmsCourses.length} icon={BookOpen} tone="accent" />
        <KpiCard
          label="Recorded Tutorials"
          value={store.lmsCourses.reduce((s, c) => s + c.videos.length, 0)}
          hint="YouTube protected embeds"
          icon={Video}
          tone="teal"
        />
        <KpiCard
          label="PDF Handouts"
          value={store.lmsCourses.reduce((s, c) => s + c.pdfs.length, 0)}
          icon={FileText}
          tone="amber"
        />
        <KpiCard
          label="Quiz Questions"
          value={store.lmsCourses.reduce((s, c) => s + c.quiz.length, 0)}
          hint="MCQ & True/False"
          icon={HelpCircle}
          tone="neutral"
        />
      </div>

      <div className="mb-6 grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#182033]">Learner Enrollment by Course</h2>
          <p className="mb-4 text-xs text-[#778096]">Assigned Staff vs Students per course</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={engagementChart}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#778096" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#778096" }} />
                <Tooltip />
                <Bar dataKey="staff" name="Staff" fill="#6258D9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="students" name="Students" fill="#168B79" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#182033]">Courses by Category</h2>
          <p className="mb-4 text-xs text-[#778096]">Training catalog distribution</p>
          <div className="grid items-center gap-4 sm:grid-cols-2">
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={40}
                    outerRadius={72}
                    paddingAngle={3}
                  >
                    {categoryBreakdown.map((_, idx) => (
                      <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2">
              {categoryBreakdown.map((item, idx) => (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                    />
                    {item.name}
                  </span>
                  <span className="font-semibold tabular-nums">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
              <tr>
                <th className="px-4 py-3 font-semibold">Course</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Content</th>
                <th className="px-4 py-3 font-semibold">Assigned Learners</th>
                <th className="px-4 py-3 font-semibold">Course Studio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAF1]">
              {store.lmsCourses.map((c) => (
                <tr key={c.id} className="hover:bg-[#F5F6FA]/60">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#182033]">{c.title}</div>
                    <div className="text-[11px] text-[#778096]">{c.thumbnailLabel}</div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge label={c.category} />
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {c.videos.length} Videos · {c.pdfs.length} PDFs · {c.quiz.length} Quiz Qs
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {c.assignedStaffIds.length} Staff · {c.assignedStudentIds.length} Students
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/lms/admin/courses/${c.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#6258D9]/10 px-3 py-1.5 font-semibold text-[#6258D9] hover:bg-[#6258D9]/20"
                    >
                      <span>Open Studio</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <CreateCourseDialog open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
