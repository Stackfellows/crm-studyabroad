"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Building2, GitBranch, Plus, Shield, Users, Wallet, Lock, Settings } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { formatMoney } from "@/lib/format";
import { KpiCard, PageHeader } from "@/components/ui/primitives";
import { BranchCharts } from "@/features/super-admin/BranchCharts";
import { CreateBranchDialog } from "@/features/super-admin/CreateBranchDialog";
import type { Branch } from "@/types/domain";

export default function SuperAdminPage() {
  const store = useDemoStore();
  const [createOpen, setCreateOpen] = useState(false);

  const totalRevenue = store.branches.reduce((s, b) => s + b.monthlyRevenue, 0);
  const activeBranches = store.branches.filter((b) => b.status === "Active").length;

  return (
    <div>
      <PageHeader
        title="Super Admin & Branch Management"
        subtitle="Central multi-tenant oversight: create branches, assign branch administrators, and monitor cross-branch performance"
        breadcrumbs={["Platform", "Super Admin"]}
        actions={
          <>
            <Link
              href="/settings/organization"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF1] bg-white px-3 py-2 text-xs font-medium text-[#182033] hover:bg-[#F5F6FA]"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>Org Settings</span>
            </Link>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#5248c7]"
            >
              <Plus className="h-4 w-4" />
              <span>Create Branch</span>
            </button>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Branches" value={store.branches.length} hint={`${activeBranches} active · Multi-tenant isolated`} icon={GitBranch} tone="accent" />
        <KpiCard label="Network Monthly Revenue" value={formatMoney(totalRevenue, store.organization.currency)} hint="Aggregated across all branches" icon={Wallet} tone="teal" />
        <KpiCard label="Total Staff Accounts" value={store.staff.length} hint="Scoped by branch & RBAC role" icon={Users} tone="neutral" />
        <KpiCard
          label="Active Tenant Scope"
          value={
            store.activeBranchId === "all"
              ? "All Branches"
              : store.branches.find((b) => b.id === store.activeBranchId)?.code ?? "Branch"
          }
          hint="Logical data isolation enabled"
          icon={Lock}
          tone="amber"
        />
      </div>

      <BranchCharts branches={store.branches} staff={store.staff} />

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <div className="flex items-center justify-between border-b border-[#E8EAF1] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#6258D9]" />
            <h2 className="text-sm font-semibold text-[#182033]">Branches & Administrators</h2>
          </div>
          <span className="text-xs text-[#778096]">Select any branch to switch tenant scope or assign a Branch Admin</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
              <tr>
                <th className="px-4 py-3 font-semibold">Branch</th>
                <th className="px-4 py-3 font-semibold">Location & Timezone</th>
                <th className="px-4 py-3 font-semibold">Branch Administrator</th>
                <th className="px-4 py-3 font-semibold">Revenue / Target</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Scope</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAF1]">
              {store.branches.map((br) => (
                <tr key={br.id} className="hover:bg-[#F5F6FA]/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-[#6258D9]" />
                      <div>
                        <div className="font-semibold text-[#182033]">{br.name}</div>
                        <div className="font-mono text-[11px] text-[#778096]">{br.code}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{br.city}, {br.country}</div>
                    <div className="text-[11px] text-[#778096]">{br.timezone}</div>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={br.adminId}
                      aria-label={`Branch admin for ${br.name}`}
                      onChange={(e) => store.updateBranchAdmin(br.id, e.target.value)}
                      className="rounded border border-[#E8EAF1] bg-white px-2 py-1 text-xs"
                    >
                      {store.staff.map((st) => (
                        <option key={st.id} value={st.id}>{st.fullName}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    <span className="font-semibold text-[#168B79]">{formatMoney(br.monthlyRevenue, br.currency || store.organization.currency)}</span>{" "}
                    <span className="text-[#778096]">/ {formatMoney(br.monthlyTarget, br.currency || store.organization.currency)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={br.status}
                      aria-label={`Status for ${br.name}`}
                      onChange={(e) => store.updateBranchStatus(br.id, e.target.value as Branch["status"])}
                      className="rounded border border-[#E8EAF1] bg-white px-2 py-1 text-xs"
                    >
                      <option value="Active">Active</option>
                      <option value="Setup">Setup</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => store.setActiveBranch(br.id)}
                      className={`rounded-lg px-2.5 py-1 font-medium ${
                        store.activeBranchId === br.id ? "bg-[#6258D9] text-white" : "border border-[#E8EAF1] text-[#182033] hover:bg-[#F5F6FA]"
                      }`}
                    >
                      {store.activeBranchId === br.id ? "Active Scope" : "Enter Branch"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <CreateBranchDialog open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
