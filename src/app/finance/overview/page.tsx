"use client";

import React from "react";
import Link from "next/link";
import { Wallet, CreditCard, Receipt, TrendingUp } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { KpiCard, PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function FinanceOverviewPage() {
  const store = useDemoStore();
  const totalContracted = store.feeAgreements.reduce((s, f) => s + f.totalAmount, 0);
  const totalCollected = store.feeAgreements.reduce((s, f) => s + f.paidAmount, 0);
  const totalOutstanding = totalContracted - totalCollected;
  const totalExpenses = store.expenses.reduce((s, e) => s + e.amount, 0);

  return (
    <div>
      <PageHeader
        title="Finance Overview"
        subtitle="Sample consultancy fee collections, outstanding balances, and operating expenses"
        breadcrumbs={["Finance", "Overview"]}
        actions={
          <Link
            href="/finance/fees"
            className="rounded-lg bg-[#6258D9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#5248c7]"
          >
            Open Fee Ledger
          </Link>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Contracted Fees"
          value={`£${totalContracted.toLocaleString()}`}
          icon={Wallet}
          tone="accent"
        />
        <KpiCard
          label="Collected (Demo)"
          value={`£${totalCollected.toLocaleString()}`}
          icon={TrendingUp}
          tone="teal"
        />
        <KpiCard
          label="Outstanding Balance"
          value={`£${totalOutstanding.toLocaleString()}`}
          icon={CreditCard}
          tone="amber"
        />
        <KpiCard
          label="Recorded Expenses"
          value={`£${totalExpenses.toLocaleString()}`}
          icon={Receipt}
          tone="danger"
        />
      </div>

      <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-[#182033]">Recent Demo Payments</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Reference</th>
                <th className="px-4 py-2.5 font-semibold">Student</th>
                <th className="px-4 py-2.5 font-semibold">Method</th>
                <th className="px-4 py-2.5 font-semibold">Amount</th>
                <th className="px-4 py-2.5 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAF1]">
              {store.payments.slice(0, 8).map((p) => {
                const stu = store.students.find((s) => s.id === p.studentId);
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-mono text-[11px]">{p.reference}</td>
                    <td className="px-4 py-2.5 font-medium">{stu?.fullName ?? p.studentId}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge label={p.method} />
                    </td>
                    <td className="px-4 py-2.5 font-semibold tabular-nums text-[#168B79]">
                      £{p.amount.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums text-[#778096]">
                      {p.paidAt.slice(0, 10)}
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
