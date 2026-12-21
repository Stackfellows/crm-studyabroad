"use client";

import React, { useState } from "react";
import { useDemoStore } from "@/store/demo-store";
import { Dialog } from "@/components/ui/primitives";

export function CreateBranchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const store = useDemoStore();
  const [form, setForm] = useState({
    name: "",
    code: "",
    city: "",
    country: "United Kingdom",
    adminId: "stf-2",
    timezone: "Asia/Karachi",
    currency: "PKR",
    monthlyTarget: 18000,
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Create New Branch"
      subtitle="Creates a logically isolated tenant branch with its own administrator"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.name.trim() || !form.code.trim()) return;
          store.createBranch(form);
          onClose();
          setForm({ ...form, name: "", code: "", city: "" });
        }}
        className="space-y-3 text-xs"
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block font-medium">Branch Name *</label>
            <input
              required
              placeholder="e.g. Islamabad Blue Area"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium">Branch Code *</label>
            <input
              required
              placeholder="e.g. ISB-05"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium">City</label>
            <input
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium">Country</label>
            <input
              required
              value={form.country}
              onChange={(e) => setForm({ ...form, country: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium">Branch Admin</label>
            <select
              value={form.adminId}
              onChange={(e) => setForm({ ...form, adminId: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            >
              {store.staff.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-medium">Monthly Target (PKR)</label>
            <input
              type="number"
              min="1000"
              value={form.monthlyTarget}
              onChange={(e) => setForm({ ...form, monthlyTarget: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-[#E8EAF1] px-3.5 py-2">
            Cancel
          </button>
          <button type="submit" className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white">
            Create Branch
          </button>
        </div>
      </form>
    </Dialog>
  );
}
