"use client";

import React from "react";
import { ROLE_LIST } from "@/lib/roles";
import { PageHeader } from "@/components/ui/primitives";

export default function RolesSettingsPage() {
  return (
    <div>
      <PageHeader
        title="Roles & Permissions"
        subtitle="Role-based access matrix for production RBAC enforcement"
        breadcrumbs={["Settings", "Roles"]}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ROLE_LIST.map((role) => (
          <div key={role.id} className="rounded-xl border border-[#E8EAF1] bg-white p-4 text-xs">
            <h3 className="text-sm font-semibold text-[#182033]">{role.label}</h3>
            <p className="mt-1 text-[#778096]">{role.description}</p>
            <div className="mt-3 border-t border-[#E8EAF1] pt-2.5">
              <span className="text-[11px] font-semibold text-[#778096]">Landing: </span>
              <code className="text-[11px] text-[#6258D9]">{role.landingRoute}</code>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {role.permissions.map((p) => (
                <span key={p} className="rounded bg-[#F5F6FA] px-2 py-0.5 text-[10px] font-medium text-[#182033]">
                  {p}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
