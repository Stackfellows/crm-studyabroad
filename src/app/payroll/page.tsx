"use client";

import React from "react";
import { Info } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function PayrollPage() {
  const store = useDemoStore();

  return (
    <div>
      <PageHeader
        title="Payroll Preview (Illustrative)"
        subtitle="Sample salary, allowances, deductions, bonus, and commission calculations — accountant must validate statutory rules in production"
        breadcrumbs={["Finance", "Payroll"]}
      />

      <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#D99A28]/40 bg-[#D99A28]/10 px-4 py-2.5 text-xs font-medium text-[#8A5A00]">
        <Info className="h-4 w-4 shrink-0" />
        <span>
          Illustrative Sample Calculations Only — Statutory tax, pension, and local payroll compliance rules are not active in this frontend demo.
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
              <tr>
                <th className="px-4 py-3 font-semibold">Staff</th>
                <th className="px-4 py-3 font-semibold">Base</th>
                <th className="px-4 py-3 font-semibold">Allowances</th>
                <th className="px-4 py-3 font-semibold">Bonus / Comm.</th>
                <th className="px-4 py-3 font-semibold">Deductions / Adv.</th>
                <th className="px-4 py-3 font-semibold">Net Preview</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAF1]">
              {store.payroll.map((row) => {
                const stf = store.staff.find((s) => s.id === row.staffId);
                return (
                  <tr key={row.id} className="hover:bg-[#F5F6FA]/60">
                    <td className="px-4 py-3 font-semibold text-[#182033]">
                      {stf?.fullName}
                      <div className="text-[11px] font-normal text-[#778096]">{row.month}</div>
                    </td>
                    <td className="px-4 py-3 tabular-nums">£{row.baseSalary.toLocaleString()}</td>
                    <td className="px-4 py-3 tabular-nums">£{row.allowances.toLocaleString()}</td>
                    <td className="px-4 py-3 tabular-nums text-[#168B79]">
                      +£{(row.bonus + row.commission).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[#D95757]">
                      -£{(row.deductions + row.advance).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-bold tabular-nums text-[#182033]">
                      £{row.netPreview.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={row.status} />
                    </td>
                    <td className="px-4 py-3">
                      {row.status !== "Approved Preview" && (
                        <button
                          type="button"
                          onClick={() => store.approvePayrollRow(row.id)}
                          className="rounded border border-[#E8EAF1] px-2.5 py-1 font-medium text-[#182033] hover:bg-[#F5F6FA]"
                        >
                          Approve Preview
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
