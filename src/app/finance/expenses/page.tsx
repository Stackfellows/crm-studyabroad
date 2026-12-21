"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { formatMoney } from "@/lib/format";
import { useDemoStore } from "@/store/demo-store";
import { Dialog, PageHeader, StatusBadge } from "@/components/ui/primitives";
import type { Expense } from "@/types/domain";

export default function ExpensesPage() {
  const store = useDemoStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    category: "Marketing" as Expense["category"],
    amount: "250",
    date: new Date().toISOString().slice(0, 10),
  });

  return (
    <div>
      <PageHeader
        title="Office Expenses"
        subtitle="Record and review branch operating expenses"
        breadcrumbs={["Finance", "Expenses"]}
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-xs font-medium text-white"
          >
            <Plus className="h-4 w-4" />
            <span>Record Expense</span>
          </button>
        }
      />

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
            <tr>
              <th className="px-4 py-3 font-semibold">Title</th>
              <th className="px-4 py-3 font-semibold">Category</th>
              <th className="px-4 py-3 font-semibold">Date</th>
              <th className="px-4 py-3 font-semibold">Amount</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EAF1]">
            {store.expenses.map((exp) => (
              <tr key={exp.id} className="hover:bg-[#F5F6FA]/60">
                <td className="px-4 py-3 font-semibold text-[#182033]">{exp.title}</td>
                <td className="px-4 py-3">{exp.category}</td>
                <td className="px-4 py-3 tabular-nums text-[#778096]">{exp.date}</td>
                <td className="px-4 py-3 font-semibold tabular-nums">{formatMoney(exp.amount, store.organization.currency)}</td>
                <td className="px-4 py-3">
                  <StatusBadge label={exp.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} title="Record Expense">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.title.trim()) return;
            store.createExpense({
              title: form.title,
              category: form.category,
              amount: Number(form.amount),
              date: form.date,
            });
            setOpen(false);
            setForm({ ...form, title: "" });
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="mb-1 block font-medium">Expense Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-medium">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as Expense["category"] })}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              >
                <option value="Rent & Utilities">Rent & Utilities</option>
                <option value="Marketing">Marketing</option>
                <option value="Software">Software</option>
                <option value="Travel">Travel</option>
                <option value="Office Supplies">Office Supplies</option>
                <option value="Payroll">Payroll</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium">Amount ({store.organization.currency})</label>
              <input
                type="number"
                min="1"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-[#E8EAF1] px-3 py-2">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white">
              Save Expense
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
