"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, AlertCircle, MessageSquare, Clock, Play, Square, Check, X } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { apiJson, IS_API_MODE } from "@/lib/api-client";
import { ROLES } from "@/lib/roles";
import { useDemoStore } from "@/store/demo-store";
import { Drawer, PageHeader, StatusBadge } from "@/components/ui/primitives";
import { CreateTaskDialog } from "@/features/tasks/CreateTaskDialog";
import type { TaskStatus } from "@/types/domain";

const COLUMNS: TaskStatus[] = ["To Do", "In Progress", "Blocked", "Done"];

export default function TasksPage() {
  const store = useDemoStore();
  const [tab, setTab] = useState<"board" | "approvals">("board");
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState("");
  const [timeEntries, setTimeEntries] = useState<Array<{ id: string; taskId: string; staffId: string; minutes: number; note: string; status: string; createdAt: string }>>([]);

  const perms = ROLES[store.currentRoleId]?.permissions ?? [];
  const canApproveTime = perms.includes("all") || perms.includes("operations") || perms.includes("super_admin");

  const loadTimeEntries = useCallback(async () => {
    if (!IS_API_MODE) return;
    const qs = store.activeBranchId !== "all" ? `?branchId=${encodeURIComponent(store.activeBranchId)}` : "";
    try {
      const list = await apiJson<typeof timeEntries>(`/api/v1/task-time-entries${qs}`);
      setTimeEntries(list);
    } catch {
      setTimeEntries([]);
    }
  }, [store.activeBranchId]);

  useEffect(() => {
    if (!IS_API_MODE) return;
    let active = true;
    const qs = store.activeBranchId !== "all" ? `?branchId=${encodeURIComponent(store.activeBranchId)}` : "";
    void apiJson<typeof timeEntries>(`/api/v1/task-time-entries${qs}`)
      .then((list) => {
        if (active) setTimeEntries(list);
      })
      .catch(() => {
        if (active) setTimeEntries([]);
      });
    return () => {
      active = false;
    };
  }, [store.activeBranchId]);

  const selectedTask = store.tasks.find((t) => t.id === selectedTaskId) ?? null;

  const visibleTasks = useMemo(
    () =>
      store.activeBranchId === "all"
        ? store.tasks
        : store.tasks.filter((t) => t.branchId === store.activeBranchId),
    [store.tasks, store.activeBranchId]
  );

  const timeByTypeData = useMemo(() => {
    const map = new Map<string, number>();
    visibleTasks.forEach((t) => map.set(t.type, (map.get(t.type) ?? 0) + (t.loggedMinutes ?? 0)));
    return Array.from(map.entries()).map(([type, minutes]) => ({
      type,
      hours: Number((minutes / 60).toFixed(1)),
    }));
  }, [visibleTasks]);

  const totalHours = (visibleTasks.reduce((sum, t) => sum + (t.loggedMinutes ?? 0), 0) / 60).toFixed(1);

  return (
    <div>
      <PageHeader
        title="Staff Tasks & Time Tracking"
        subtitle={`Track priorities, Kanban states, and logged work-time (${totalHours} hrs total logged)`}
        breadcrumbs={["Operations", "Staff Tasks"]}
        actions={
          <button type="button" onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#5248c7]">
            <Plus className="h-4 w-4" />
            <span>New Task</span>
          </button>
        }
      />

      <div className="mb-4 flex gap-2 rounded-xl border border-[#E8EAF1] bg-white p-3 text-xs">
        <button
          type="button"
          onClick={() => setTab("board")}
          className={`rounded-lg px-3.5 py-1.5 font-semibold ${tab === "board" ? "bg-[#6258D9] text-white" : "bg-[#F5F6FA] text-[#778096]"}`}
        >
          Task Board ({visibleTasks.length})
        </button>
        {IS_API_MODE && (
          <button
            type="button"
            onClick={() => setTab("approvals")}
            className={`rounded-lg px-3.5 py-1.5 font-semibold ${tab === "approvals" ? "bg-[#6258D9] text-white" : "bg-[#F5F6FA] text-[#778096]"}`}
          >
            Time Approvals ({timeEntries.filter((e) => e.status === "Pending").length} pending)
          </button>
        )}
      </div>

      {tab === "approvals" ? (
        <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
              <tr>
                <th className="px-4 py-3 font-semibold">Staff</th>
                <th className="px-4 py-3 font-semibold">Task</th>
                <th className="px-4 py-3 font-semibold">Minutes</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAF1]">
              {timeEntries.map((entry) => {
                const stf = store.staff.find((s) => s.id === entry.staffId);
                const tsk = store.tasks.find((t) => t.id === entry.taskId);
                return (
                  <tr key={entry.id} className="hover:bg-[#F5F6FA]/60">
                    <td className="px-4 py-3 font-semibold text-[#182033]">{stf?.fullName ?? entry.staffId}</td>
                    <td className="px-4 py-3">{tsk?.title ?? entry.taskId}</td>
                    <td className="px-4 py-3 tabular-nums">{entry.minutes} mins</td>
                    <td className="px-4 py-3"><StatusBadge label={entry.status} /></td>
                    <td className="px-4 py-3 text-right">
                      {canApproveTime && entry.status === "Pending" && (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await apiJson(`/api/v1/task-time-entries/${entry.id}`, {
                                method: "PATCH",
                                body: JSON.stringify({ status: "Approved" }),
                              });
                              await loadTimeEntries();
                            }}
                            className="inline-flex items-center gap-1 rounded bg-[#168B79] px-2 py-1 text-[11px] font-medium text-white"
                          >
                            <Check className="h-3 w-3" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiJson(`/api/v1/task-time-entries/${entry.id}`, {
                                method: "PATCH",
                                body: JSON.stringify({ status: "Rejected" }),
                              });
                              await loadTimeEntries();
                            }}
                            className="inline-flex items-center gap-1 rounded bg-[#D95757] px-2 py-1 text-[11px] font-medium text-white"
                          >
                            <X className="h-3 w-3" />
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {timeEntries.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-[#778096]">No logged time entries yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <>
      <div className="mb-5 rounded-xl border border-[#E8EAF1] bg-white p-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xs font-semibold text-[#182033]">Logged Work-Time by Category (Hours)</h2>
          <span className="text-xs font-medium text-[#168B79] tabular-nums">Total: {totalHours} hrs</span>
        </div>
        <div className="h-40 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={timeByTypeData}>
              <XAxis dataKey="type" tick={{ fontSize: 11, fill: "#778096" }} />
              <YAxis tick={{ fontSize: 11, fill: "#778096" }} />
              <Tooltip />
              <Bar dataKey="hours" name="Hours Logged" fill="#6258D9" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const items = visibleTasks.filter((t) => t.status === col);
          return (
            <div key={col} className="flex flex-col rounded-xl border border-[#E8EAF1] bg-[#F5F6FA]/70 p-3">
              <div className="mb-3 flex items-center justify-between px-1">
                <StatusBadge label={col} />
                <span className="text-xs font-semibold text-[#778096] tabular-nums">{items.length}</span>
              </div>
              <div className="space-y-2.5">
                {items.map((task) => {
                  const assignee = store.staff.find((s) => s.id === task.assigneeId);
                  const isOverdue = task.status !== "Done" && task.dueAt < new Date().toISOString().slice(0, 10);
                  return (
                    <div key={task.id} className={`rounded-xl border bg-white p-3 shadow-[0_1px_2px_rgba(24,32,51,0.03)] ${isOverdue ? "border-[#D95757]/50" : "border-[#E8EAF1]"}`}>
                      <div className="flex items-start justify-between gap-2">
                        <button type="button" onClick={() => setSelectedTaskId(task.id)} className="text-left text-xs font-semibold text-[#182033] hover:text-[#6258D9]">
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
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#778096] tabular-nums">
                            <Clock className="h-3 w-3 text-[#6258D9]" />
                            {task.loggedMinutes ?? 0}m
                          </span>
                          <button type="button" onClick={() => store.toggleTaskTimer(task.id)} className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium ${task.timerRunningSince ? "bg-[#D95757]/15 text-[#D95757]" : "bg-[#168B79]/10 text-[#168B79]"}`}>
                            {task.timerRunningSince ? (<><Square className="h-2.5 w-2.5" /> Stop</>) : (<><Play className="h-2.5 w-2.5" /> Start</>)}
                          </button>
                          <button type="button" onClick={() => store.logTaskTime(task.id, 15)} className="rounded bg-[#F5F6FA] px-1.5 py-0.5 text-[10px] font-medium text-[#182033] hover:bg-[#E8EAF1]">+15m</button>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-[#778096]"><MessageSquare className="h-3 w-3" />{task.comments.length}</span>
                          <select value={task.status} aria-label={`Move ${task.title}`} onChange={(e) => store.moveTaskStatus(task.id, e.target.value as TaskStatus)} className="rounded border border-[#E8EAF1] bg-[#F5F6FA] px-1.5 py-0.5 text-[11px]">
                            {COLUMNS.map((c) => (<option key={c} value={c}>{c}</option>))}
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      </>
      )}

      <Drawer open={Boolean(selectedTask)} onClose={() => setSelectedTaskId(null)} title={selectedTask?.title ?? "Task"} subtitle={selectedTask ? `${selectedTask.type} · Due ${selectedTask.dueAt}` : undefined}>
        {selectedTask && (
          <div className="space-y-4 text-xs">
            <p className="rounded-lg border border-[#E8EAF1] bg-[#F5F6FA] p-3 text-[#182033]">{selectedTask.description}</p>
            <div>
              <h3 className="mb-2 font-semibold text-[#182033]">Comments</h3>
              <div className="flex gap-2">
                <input value={commentInput} onChange={(e) => setCommentInput(e.target.value)} placeholder="Write a comment..." className="flex-1 rounded-lg border border-[#E8EAF1] px-3 py-2" />
                <button type="button" onClick={() => { store.addTaskComment(selectedTask.id, commentInput); setCommentInput(""); }} className="rounded-lg bg-[#6258D9] px-3 py-2 font-medium text-white">Post</button>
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

      <CreateTaskDialog open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
