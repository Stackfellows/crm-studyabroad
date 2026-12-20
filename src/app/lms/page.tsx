"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { PlayCircle, CheckCircle2, Award, BookOpen, Search, ArrowRight } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { useDemoStore } from "@/store/demo-store";
import { KpiCard, PageHeader, StatusBadge } from "@/components/ui/primitives";
import { getCourseProgressPercent } from "@/features/lms/utils";

export default function LmsLearningAreaPage() {
  const store = useDemoStore();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const courses = useMemo(() => {
    const base =
      store.currentRoleId === "super_admin" || store.currentRoleId === "owner_admin"
        ? store.lmsCourses
        : store.lmsCourses.filter((c) => c.assignedStaffIds.includes(store.currentUserId));
    const pool = base.length > 0 ? base : store.lmsCourses;
    const q = search.trim().toLowerCase();
    return pool.filter((c) => {
      if (categoryFilter !== "All" && c.category !== categoryFilter) return false;
      if (!q) return true;
      return c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q);
    });
  }, [store.lmsCourses, store.currentRoleId, store.currentUserId, search, categoryFilter]);

  const completedCount = store.lmsProgress.filter(
    (p) => p.learnerId === store.currentUserId && p.completed
  ).length;

  const chartData = useMemo(
    () =>
      store.lmsCourses.map((c) => {
        const p = store.lmsProgress.find(
          (x) => x.courseId === c.id && x.learnerId === store.currentUserId
        );
        return {
          name: c.thumbnailLabel,
          progress: getCourseProgressPercent(c, p?.completedVideoIds ?? [], p?.quizScore),
        };
      }),
    [store.lmsCourses, store.lmsProgress, store.currentUserId]
  );

  return (
    <div>
      <PageHeader
        title="LMS · Learning Portal"
        subtitle="Select any assigned course to open the protected video player, PDFs, and quiz assessment"
        breadcrumbs={["Learning (LMS)", "User Portal"]}
        actions={
          <Link
            href="/lms/admin"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#5248c7]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Admin / Trainer Studio</span>
          </Link>
        }
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-4">
        <KpiCard label="Assigned Courses" value={courses.length} icon={BookOpen} tone="accent" />
        <KpiCard label="Completed Courses" value={completedCount} icon={CheckCircle2} tone="teal" />
        <KpiCard
          label="Quizzes Attempted"
          value={
            store.lmsProgress.filter(
              (p) => p.learnerId === store.currentUserId && p.quizScore !== undefined
            ).length
          }
          icon={Award}
          tone="amber"
        />
        <div className="rounded-xl border border-[#E8EAF1] bg-white p-4">
          <p className="mb-2 text-xs font-medium text-[#778096]">Completion Across Courses (%)</p>
          <div className="h-20 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#778096" }} />
                <YAxis hide domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="progress" fill="#168B79" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8EAF1] bg-white p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#778096]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses by title or topic..."
            className="w-full rounded-lg border border-[#E8EAF1] bg-[#F5F6FA] py-1.5 pr-3 pl-8 text-xs focus:border-[#6258D9] focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["All", "Visa & Compliance", "CRM Operations", "Student Prep", "Staff Onboarding"].map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  categoryFilter === cat
                    ? "bg-[#6258D9] text-white"
                    : "border border-[#E8EAF1] bg-white text-[#778096] hover:bg-[#F5F6FA]"
                }`}
              >
                {cat}
              </button>
            )
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {courses.map((course) => {
          const p = store.lmsProgress.find(
            (x) => x.courseId === course.id && x.learnerId === store.currentUserId
          );
          const pct = getCourseProgressPercent(course, p?.completedVideoIds ?? [], p?.quizScore);
          return (
            <Link
              key={course.id}
              href={`/lms/courses/${course.id}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-[#E8EAF1] bg-white transition hover:border-[#6258D9] hover:shadow-sm"
            >
              <div
                className={`flex h-24 w-full items-center justify-between bg-gradient-to-r ${course.thumbnailColor} px-4 text-white`}
              >
                <div>
                  <span className="rounded bg-white/20 px-2 py-0.5 text-[10px] font-bold tracking-wider">
                    {course.category.toUpperCase()}
                  </span>
                  <div className="mt-1.5 text-sm font-bold tracking-wide">
                    {course.thumbnailLabel}
                  </div>
                </div>
                <PlayCircle className="h-8 w-8 opacity-90" />
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge label={pct === 100 ? "Completed" : "In Progress"} />
                    <span className="text-[11px] font-semibold text-[#6258D9] tabular-nums">
                      {pct}% Done
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-[#182033]">{course.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[#778096]">{course.description}</p>
                </div>

                <div className="mt-3 space-y-2 border-t border-[#E8EAF1] pt-3">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E8EAF1]">
                    <div className="h-full rounded-full bg-[#168B79]" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#778096]">
                      {course.videos.length} Videos · {course.pdfs.length} PDFs ·{" "}
                      {course.quiz.length} Qs
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#6258D9]">
                      Open Course <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
