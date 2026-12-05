"use client";

import React from "react";
import { useDemoStore } from "@/store/demo-store";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function StaffPage() {
  const store = useDemoStore();

  return (
    <div>
      <PageHeader
        title="Staff & Teams"
        subtitle="Consultancy staff directory, departments, roles, and active workload"
        breadcrumbs={["Operations", "Staff"]}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {store.staff.map((stf) => (
          <div key={stf.id} className="rounded-xl border border-[#E8EAF1] bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#6258D9]/15 text-xs font-bold text-[#6258D9]">
                  {stf.avatarInitials}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#182033]">{stf.fullName}</h3>
                  <p className="text-xs text-[#778096]">{stf.designation}</p>
                </div>
              </div>
            </div>
            <div className="mt-4 space-y-1.5 border-t border-[#E8EAF1] pt-3 text-xs">
              <div className="flex justify-between">
                <span className="text-[#778096]">Role</span>
                <span className="font-medium text-[#182033]">{stf.roleLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#778096]">Department</span>
                <span className="font-medium text-[#182033]">{stf.department}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#778096]">Active Workload</span>
                <span className="font-semibold tabular-nums text-[#182033]">{stf.activeWorkload} items</span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[#778096]">Status</span>
                <StatusBadge label={stf.availability} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
