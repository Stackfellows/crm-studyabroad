"use client";

import React, { useMemo } from "react";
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
import type { Branch, StaffMember } from "@/types/domain";

const COLORS = ["#6258D9", "#168B79", "#D99A28", "#3B82F6", "#8B5CF6"];

export function BranchCharts({
  branches,
  staff,
}: {
  branches: Branch[];
  staff: StaffMember[];
}) {
  const branchChartData = useMemo(
    () => branches.map((b) => ({ name: b.code, revenue: b.monthlyRevenue, target: b.monthlyTarget })),
    [branches]
  );

  const staffByBranch = useMemo(
    () =>
      branches.map((b) => ({
        name: b.city,
        value: staff.filter((s) => s.branchId === b.id).length,
      })),
    [branches, staff]
  );

  return (
    <div className="mb-6 grid gap-5 lg:grid-cols-2">
      <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
        <h2 className="text-sm font-semibold text-[#182033]">Branch Revenue vs Monthly Target</h2>
        <p className="mb-4 text-xs text-[#778096]">Central financial oversight across branches</p>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={branchChartData}>
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#778096" }} />
              <YAxis tick={{ fontSize: 11, fill: "#778096" }} />
              <Tooltip />
              <Bar dataKey="revenue" name="Revenue (PKR)" fill="#168B79" radius={[5, 5, 0, 0]} />
              <Bar dataKey="target" name="Target (PKR)" fill="#6258D9" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
        <h2 className="text-sm font-semibold text-[#182033]">Staff Distribution by Branch</h2>
        <p className="mb-4 text-xs text-[#778096]">Branch-scoped user & permission allocation</p>
        <div className="grid items-center gap-4 sm:grid-cols-2">
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={staffByBranch} dataKey="value" nameKey="name" innerRadius={44} outerRadius={76} paddingAngle={3}>
                  {staffByBranch.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2">
            {staffByBranch.map((entry, idx) => (
              <div key={entry.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                  {entry.name}
                </span>
                <span className="font-semibold tabular-nums">{entry.value} staff</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
