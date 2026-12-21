"use client";

import React, { useState } from "react";
import { Calculator, Download, Info } from "lucide-react";
import { apiJson, IS_API_MODE } from "@/lib/api-client";
import { useDemoStore } from "@/store/demo-store";
import { formatMoney } from "@/lib/format";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function PayrollPage() {
  const store = useDemoStore();
  const [calculating, setCalculating] = useState(false);

  async function handleCalculate() {
    if (!IS_API_MODE) return;
    setCalculating(true);
    try {
      const res = await apiJson<{ updatedCount: number }>("/api/v1/payroll/calculate", { method: "POST" });
      await store.refreshFromServer(store.activeBranchId);
      store.pushToast(`Recalculated ${res.updatedCount} payroll rows from tasks & attendance`, "success");
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    } finally {
      setCalculating(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Payroll Management"
        subtitle="Calculated from attendance shift hours, verified task time, allowances, deductions & commissions"
        breadcrumbs={["Finance", "Payroll"]}
        actions={
          IS_API_MODE && (
            <button
              type="button"
              disabled={calculating}
              onClick={() => void handleCalculate()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#5248C7] disabled:opacity-60"
            >
              <Calculator className="h-3.5 w-3.5" />
              <span>{calculating ? "Calculating..." : "Calculate from Tasks & Attendance"}</span>
            </button>
          )
        }
      />

      <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#168B79]/30 bg-[#168B79]/10 px-4 py-2.5 text-xs font-medium text-[#168B79]">
        <Info className="h-4 w-4 shrink-0" />
        <span>
          Approving a payroll row locks it, generates a payslip number, and automatically records a Payroll Expense in Finance.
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
                <th className="px-4 py-3 font-semibold">Net Pay</th>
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
                    <td className="px-4 py-3 tabular-nums">{formatMoney(row.baseSalary, store.organization.currency)}</td>
                    <td className="px-4 py-3 tabular-nums">{formatMoney(row.allowances, store.organization.currency)}</td>
                    <td className="px-4 py-3 tabular-nums text-[#168B79]">
                      +{formatMoney(row.bonus + row.commission, store.organization.currency)}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[#D95757]">
                      -{formatMoney(row.deductions + row.advance, store.organization.currency)}
                    </td>
                    <td className="px-4 py-3 font-bold tabular-nums text-[#182033]">
                      {formatMoney(row.netPreview, store.organization.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={row.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {row.status !== "Approved Preview" && (
                          <button
                            type="button"
                            onClick={() => store.approvePayrollRow(row.id)}
                            className="rounded border border-[#E8EAF1] px-2.5 py-1 font-medium text-[#182033] hover:bg-[#F5F6FA]"
                          >
                            Approve
                          </button>
                        )}
                        {IS_API_MODE && (
                          <a
                            href={`/api/v1/payroll/${row.id}/payslip.pdf`}
                            className="inline-flex items-center gap-1 rounded bg-[#6258D9]/10 px-2.5 py-1 font-medium text-[#6258D9] hover:bg-[#6258D9]/20"
                          >
                            <Download className="h-3 w-3" />
                            PDF
                          </a>
                        )}
                      </div>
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
