"use client";

import React from "react";
import { useDemoStore } from "@/store/demo-store";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function ActivityPage() {
  const store = useDemoStore();

  return (
    <div>
      <PageHeader
        title="Audit & Activity Log"
        subtitle="Chronological log of demo actions across CRM, Admissions, Operations, and Finance"
        breadcrumbs={["Insights", "Activity Log"]}
      />

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
            <tr>
              <th className="px-4 py-3 font-semibold">Actor</th>
              <th className="px-4 py-3 font-semibold">Action</th>
              <th className="px-4 py-3 font-semibold">Entity</th>
              <th className="px-4 py-3 font-semibold">Details</th>
              <th className="px-4 py-3 font-semibold">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EAF1]">
            {store.activity.map((act) => {
              const actor = store.staff.find((s) => s.id === act.actorId);
              return (
                <tr key={act.id} className="hover:bg-[#F5F6FA]/60">
                  <td className="px-4 py-3 font-semibold text-[#182033]">{actor?.fullName ?? "Staff"}</td>
                  <td className="px-4 py-3">{act.action}</td>
                  <td className="px-4 py-3">
                    <StatusBadge label={act.entityType} />{" "}
                    <span className="ml-1 font-medium text-[#182033]">{act.entityLabel}</span>
                  </td>
                  <td className="px-4 py-3 text-[#778096]">{act.detail}</td>
                  <td className="px-4 py-3 tabular-nums text-[#778096]">
                    {act.createdAt.replace("T", " ").slice(0, 16)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
