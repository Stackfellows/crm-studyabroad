"use client";

import React, { useMemo } from "react";
import { Download } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { useDemoStore } from "@/store/demo-store";
import { formatMoney } from "@/lib/format";
import { PageHeader } from "@/components/ui/primitives";

export default function ReportsPage() {
  const store = useDemoStore();

  const counsellorWorkload = useMemo(() => {
    return store.staff.map((st) => ({
      name: st.fullName.split(" ")[0],
      leads: store.leads.filter((l) => l.assignedToId === st.id).length,
      tasks: store.tasks.filter((t) => t.assigneeId === st.id && t.status !== "Done").length,
    }));
  }, [store.staff, store.leads, store.tasks]);

  function exportLeadsCsv() {
    const headers = ["ID", "Full Name", "Phone", "Email", "Source", "Country", "Status", "Priority"];
    const rows = store.leads.map((l) => [
      l.id,
      `"${l.fullName}"`,
      `"${l.phone}"`,
      `"${l.email}"`,
      l.source,
      `"${l.destinationCountry}"`,
      l.status,
      l.priority,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "edupath-demo-leads-report.csv";
    a.click();
    URL.revokeObjectURL(url);
    store.pushToast("Exported demo leads CSV report", "success");
  }

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Conversion, counsellor workload, application pipeline, collections, and CSV export"
        breadcrumbs={["Insights", "Reports"]}
        actions={
          <button
            type="button"
            onClick={exportLeadsCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#5248c7]"
          >
            <Download className="h-4 w-4" />
            <span>Export Leads CSV</span>
          </button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <h2 className="mb-1 text-sm font-semibold text-[#182033]">Staff Lead & Task Workload</h2>
          <p className="mb-4 text-xs text-[#778096]">Assigned leads vs. open operational tasks</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={counsellorWorkload}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#778096" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#778096" }} />
                <Tooltip />
                <Bar dataKey="leads" fill="#6258D9" name="Leads" radius={[4, 4, 0, 0]} />
                <Bar dataKey="tasks" fill="#168B79" name="Open Tasks" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-[#182033]">Summary Metrics (Demo)</h2>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between border-b border-[#E8EAF1] pb-2">
              <span className="text-[#778096]">Lead Conversion Rate</span>
              <span className="font-semibold tabular-nums">
                {Math.round(
                  (store.leads.filter((l) => l.status === "Converted").length /
                    Math.max(1, store.leads.length)) *
                    100
                )}
                %
              </span>
            </div>
            <div className="flex justify-between border-b border-[#E8EAF1] pb-2">
              <span className="text-[#778096]">Task Completion Rate</span>
              <span className="font-semibold tabular-nums">
                {Math.round(
                  (store.tasks.filter((t) => t.status === "Done").length /
                    Math.max(1, store.tasks.length)) *
                    100
                )}
                %
              </span>
            </div>
            <div className="flex justify-between border-b border-[#E8EAF1] pb-2">
              <span className="text-[#778096]">Fee Collection Progress</span>
              <span className="font-semibold tabular-nums text-[#168B79]">
                {formatMoney(store.feeAgreements.reduce((s, f) => s + f.paidAmount, 0), store.organization.currency)} / {formatMoney(store.feeAgreements.reduce((s, f) => s + f.totalAmount, 0), store.organization.currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#778096]">Total Recorded Expenses</span>
              <span className="font-semibold tabular-nums text-[#D95757]">
                {formatMoney(store.expenses.reduce((s, e) => s + e.amount, 0), store.organization.currency)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
