"use client";

import React, { useState } from "react";
import { useDemoStore } from "@/store/demo-store";
import { Dialog } from "@/components/ui/primitives";
import type { Priority, Task } from "@/types/domain";

export function CreateTaskDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const store = useDemoStore();
  const [form, setForm] = useState(() => ({
    title: "",
    description: "",
    type: "Follow-up" as Task["type"],
    priority: "High" as Priority,
    assigneeId: "stf-4",
    dueAt: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
  }));

  return (
    <Dialog open={open} onClose={onClose} title="Create Staff Task">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.title.trim()) return;
          store.createTask(form);
          onClose();
          setForm({ ...form, title: "", description: "" });
        }}
        className="space-y-3 text-xs"
      >
        <div>
          <label className="mb-1 block font-medium">Title *</label>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
        </div>
        <div>
          <label className="mb-1 block font-medium">Description</label>
          <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block font-medium">Assignee</label>
            <select value={form.assigneeId} onChange={(e) => setForm({ ...form, assigneeId: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2">
              {store.staff.map((st) => (<option key={st.id} value={st.id}>{st.fullName}</option>))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-medium">Due Date</label>
            <input type="date" value={form.dueAt} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-[#E8EAF1] px-3.5 py-2">Cancel</button>
          <button type="submit" className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white">Create Task</button>
        </div>
      </form>
    </Dialog>
  );
}
