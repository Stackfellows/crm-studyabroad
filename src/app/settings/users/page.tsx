"use client";

import React from "react";
import { useDemoStore } from "@/store/demo-store";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function UsersSettingsPage() {
  const store = useDemoStore();

  return (
    <div>
      <PageHeader
        title="Users & Access Directory"
        subtitle="Consultancy user accounts mapped to RBAC roles (demo)"
        breadcrumbs={["Settings", "Users"]}
      />

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
            <tr>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold">Department</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EAF1]">
            {store.staff.map((st) => (
              <tr key={st.id} className="hover:bg-[#F5F6FA]/60">
                <td className="px-4 py-3 font-semibold text-[#182033]">{st.fullName}</td>
                <td className="px-4 py-3 text-[#778096]">{st.email}</td>
                <td className="px-4 py-3">{st.roleLabel}</td>
                <td className="px-4 py-3">{st.department}</td>
                <td className="px-4 py-3">
                  <StatusBadge label={st.availability} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
