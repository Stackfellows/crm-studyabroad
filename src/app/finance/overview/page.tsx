"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Wallet, CreditCard, Receipt, TrendingUp, Landmark } from "lucide-react";
import { apiJson, IS_API_MODE } from "@/lib/api-client";
import { formatMoney } from "@/lib/format";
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
import { useDemoStore } from "@/store/demo-store";
import { KpiCard, PageHeader, StatusBadge } from "@/components/ui/primitives";

const EXP_COLORS = ["#6258D9", "#168B79", "#D99A28", "#D95757", "#3B82F6"];

export default function FinanceOverviewPage() {
  const store = useDemoStore();
  const [cashSummary, setCashSummary] = useState<{ cashBalance: number; bankBalance: number } | null>(null);

  useEffect(() => {
    if (!IS_API_MODE) return;
    const qs = store.activeBranchId !== "all" ? `?branchId=${encodeURIComponent(store.activeBranchId)}` : "";
    void apiJson<{ cashBalance: number; bankBalance: number }>(`/api/v1/finance/cash-summary${qs}`)
      .then(setCashSummary)
      .catch(() => setCashSummary(null));
  }, [store.activeBranchId]);
  const totalContracted = store.feeAgreements.reduce((s, f) => s + f.totalAmount, 0);
  const totalCollected = store.feeAgreements.reduce((s, f) => s + f.paidAmount, 0);
  const totalOutstanding = totalContracted - totalCollected;
  const totalExpenses = store.expenses.reduce((s, e) => s + e.amount, 0);

  const cashflowData = useMemo(
    () => [
      { label: "Contracted", amount: totalContracted },
      { label: "Collected", amount: totalCollected },
      { label: "Outstanding", amount: totalOutstanding },
      { label: "Expenses", amount: totalExpenses },
    ],
    [totalContracted, totalCollected, totalOutstanding, totalExpenses]
  );

  const expenseBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    store.expenses.forEach((e) => map.set(e.category, (map.get(e.category) ?? 0) + e.amount));
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [store.expenses]);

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
          value={formatMoney(totalContracted, store.organization.currency)}
          icon={Wallet}
          tone="accent"
        />
        <KpiCard
          label="Collected"
          value={formatMoney(totalCollected, store.organization.currency)}
          icon={TrendingUp}
          tone="teal"
        />
        <KpiCard
          label="Outstanding Balance"
          value={formatMoney(totalOutstanding, store.organization.currency)}
          icon={CreditCard}
          tone="amber"
        />
        <KpiCard
          label="Recorded Expenses"
          value={formatMoney(totalExpenses, store.organization.currency)}
          icon={Receipt}
          tone="danger"
        />
      </div>

      {cashSummary && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <KpiCard
            label="Cash in Hand Balance"
            value={formatMoney(cashSummary.cashBalance, store.organization.currency)}
            hint="Cash fee collections"
            icon={Wallet}
            tone="teal"
          />
          <KpiCard
            label="Bank Balance (Net of Expenses)"
            value={formatMoney(cashSummary.bankBalance, store.organization.currency)}
            hint="Bank/Card/Cheque inflows minus expenses"
            icon={Landmark}
            tone="accent"
          />
        </div>
      )}

      <div className="mb-6 grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#182033]">Fee & Expense Summary ({store.organization.currency})</h2>
          <p className="mb-4 text-xs text-[#778096]">Contracted vs collected vs expenses</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cashflowData}>
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#778096" }} />
                <YAxis tick={{ fontSize: 11, fill: "#778096" }} />
                <Tooltip />
                <Bar dataKey="amount" name={`Amount (${store.organization.currency})`} fill="#6258D9" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#182033]">Expenses by Category</h2>
          <p className="mb-4 text-xs text-[#778096]">Operational spend distribution</p>
          <div className="grid items-center gap-4 sm:grid-cols-2">
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseBreakdown}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={40}
                    outerRadius={72}
                    paddingAngle={3}
                  >
                    {expenseBreakdown.map((_, idx) => (
                      <Cell key={idx} fill={EXP_COLORS[idx % EXP_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2">
              {expenseBreakdown.map((item, idx) => (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: EXP_COLORS[idx % EXP_COLORS.length] }}
                    />
                    {item.name}
                  </span>
                  <span className="font-semibold tabular-nums">{formatMoney(item.value, store.organization.currency)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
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
                      {formatMoney(p.amount, store.organization.currency)}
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
