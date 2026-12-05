"use client";

import React, { useState } from "react";
import { Plus, AlertCircle, MessageSquare } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { Dialog, Drawer, PageHeader, StatusBadge } from "@/components/ui/primitives";
import type { Priority, Task, TaskStatus } from "@/types/domain";

const COLUMNS: TaskStatus[] = ["To Do", "In Progress", "Blocked", "Done"];

export default function TasksPage() {
  const store = useDemoStore();
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    type: "Follow-up" as Task["type"],
    priority: "High" as Priority,
    assigneeId: "stf-4",
    dueAt: "2026-12-07",
  });

  const selectedTask = store.tasks.find((t) => t.id === selectedTaskId) ?? null;

  return (
    <div>
      <PageHeader
        title="Staff Tasks (Kanban)"
        subtitle="Track operational work across To Do, In Progress, Blocked, and Done"
        breadcrumbs={["Operations", "Staff Tasks"]}
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#5248c7]"
          >
            <Plus className="h-4 w-4" />
            <span>New Task</span>
          </button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const items = store.tasks.filter((t) => t.status === col);
          return (
            <div key={col} className="flex flex-col rounded-xl border border-[#E8EAF1] bg-[#F5F6FA]/70 p-3">
              <div className="mb-3 flex items-center justify-between px-1">
                <StatusBadge label={col} />
                <span className="text-xs font-semibold text-[#778096] tabular-nums">{items.length}</span>
              </div>
              <div className="space-y-2.5">
                {items.map((task) => {
                  const assignee = store.staff.find((s) => s.id === task.assigneeId);
                  const isOverdue = task.status !== "Done" && task.dueAt < "2026-12-05";
                  return (
                    <div
                      key={task.id}
                      className={`rounded-xl border bg-white p-3 shadow-[0_1px_2px_rgba(24,32,51,0.03)] ${
                        isOverdue ? "border-[#D95757]/50" : "border-[#E8EAF1]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedTaskId(task.id)}
                          className="text-left text-xs font-semibold text-[#182033] hover:text-[#6258D9]"
                        >
                          {task.title}
                        </button>
                        <StatusBadge label={task.priority} />
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-[#778096]">
                        <span>{assignee?.fullName ?? "Unassigned"}</span>
                        <span className={`tabular-nums ${isOverdue ? "font-semibold text-[#D95757]" : ""}`}>
                          {isOverdue && <AlertCircle className="mr-1 inline h-3 w-3" />}
                          {task.dueAt}
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between border-t border-[#E8EAF1] pt-2">
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#778096]">
                          <MessageSquare className="h-3 w-3" />
                          {task.comments.length}
                        </span>
                        <select
                          value={task.status}
                          aria-label={`Move ${task.title}`}
                          onChange={(e) => store.moveTaskStatus(task.id, e.target.value as TaskStatus)}
                          className="rounded border border-[#E8EAF1] bg-[#F5F6FA] px-1.5 py-0.5 text-[11px]"
                        >
                          {COLUMNS.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <Drawer
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTaskId(null)}
        title={selectedTask?.title ?? "Task"}
        subtitle={selectedTask ? `${selectedTask.type} · Due ${selectedTask.dueAt}` : undefined}
      >
        {selectedTask && (
          <div className="space-y-4 text-xs">
            <p className="rounded-lg border border-[#E8EAF1] bg-[#F5F6FA] p-3 text-[#182033]">
              {selectedTask.description}
            </p>
            <div>
              <h3 className="mb-2 font-semibold text-[#182033]">Comments</h3>
              <div className="flex gap-2">
                <input
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Write a comment..."
                  className="flex-1 rounded-lg border border-[#E8EAF1] px-3 py-2"
                />
                <button
                  type="button"
                  onClick={() => {
                    store.addTaskComment(selectedTask.id, commentInput);
                    setCommentInput("");
                  }}
                  className="rounded-lg bg-[#6258D9] px-3 py-2 font-medium text-white"
                >
                  Post
                </button>
              </div>
              <div className="mt-3 space-y-2">
                {selectedTask.comments.map((c) => {
                  const author = store.staff.find((s) => s.id === c.authorId);
                  return (
                    <div key={c.id} className="rounded-lg border border-[#E8EAF1] p-2.5">
                      <div className="font-semibold text-[#182033]">{author?.fullName ?? "Staff"}</div>
                      <p className="mt-1 text-[#778096]">{c.body}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create Staff Task">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.title.trim()) return;
            store.createTask(form);
            setCreateOpen(false);
            setForm({ ...form, title: "", description: "" });
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="mb-1 block font-medium">Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-medium">Assignee</label>
              <select
                value={form.assigneeId}
                onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}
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
              <label className="mb-1 block font-medium">Due Date</label>
              <input
                type="date"
                value={form.dueAt}
                onChange={(e) => setForm({ ...form, dueAt: e.target.value })}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg border border-[#E8EAF1] px-3.5 py-2"
            >
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white">
              Create Task
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
