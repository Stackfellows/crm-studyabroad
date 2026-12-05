"use client";

import React, { useState } from "react";
import { Plus, AlertCircle } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { Dialog, PageHeader, StatusBadge } from "@/components/ui/primitives";
import type { ApplicationStatus } from "@/types/domain";

const APP_STATUSES: ApplicationStatus[] = [
  "Draft",
  "Documents Pending",
  "Ready to Submit",
  "Submitted",
  "Under Review",
  "Conditional Offer",
  "Unconditional Offer",
  "Rejected",
  "Withdrawn",
];

export default function ApplicationsPage() {
  const store = useDemoStore();
  const [statusFilter, setStatusFilter] = useState("All");
  const [createOpen, setCreateOpen] = useState(false);
  const [blockError, setBlockError] = useState<string | null>(null);

  const [form, setForm] = useState({
    studentId: store.students[0]?.id ?? "stu-1",
    universityId: store.universities[0]?.id ?? "uni-1",
    programName: "MSc Data Science",
    intake: "Sep 2027",
    deadline: "2027-01-15",
    officerId: "stf-5",
    nextAction: "Verify required documents and prepare submission",
  });

  const filtered = store.applications.filter(
    (a) => statusFilter === "All" || a.status === statusFilter
  );

  function handleTransition(appId: string, nextStatus: ApplicationStatus) {
    const res = store.transitionApplicationStatus(appId, nextStatus);
    if (!res.ok) {
      setBlockError(res.error ?? "Transition blocked");
      store.pushToast("Blocked: Missing required documents", "error");
    } else {
      setBlockError(null);
      store.pushToast(`Application moved to ${nextStatus}`, "success");
    }
  }

  return (
    <div>
      <PageHeader
        title="University Applications"
        subtitle="Track submissions, missing documents, deadlines, and offers"
        breadcrumbs={["Admissions", "Applications"]}
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#5248c7]"
          >
            <Plus className="h-4 w-4" />
            <span>New Application</span>
          </button>
        }
      />

      {blockError && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-[#D95757]/40 bg-[#D95757]/10 px-4 py-3 text-xs text-[#A32929]">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {blockError}
          </span>
          <button type="button" onClick={() => setBlockError(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter("All")}
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            statusFilter === "All" ? "bg-[#182033] text-white" : "bg-white text-[#778096] border border-[#E8EAF1]"
          }`}
        >
          All ({store.applications.length})
        </button>
        {APP_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              statusFilter === st ? "bg-[#6258D9] text-white" : "bg-white text-[#778096] border border-[#E8EAF1]"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
              <tr>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">University & Program</th>
                <th className="px-4 py-3 font-semibold">Deadline</th>
                <th className="px-4 py-3 font-semibold">Missing Docs</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Move Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAF1]">
              {filtered.map((app) => {
                const stu = store.students.find((s) => s.id === app.studentId);
                const uni = store.universities.find((u) => u.id === app.universityId);
                return (
                  <tr key={app.id} className="hover:bg-[#F5F6FA]/60">
                    <td className="px-4 py-3 font-semibold text-[#182033]">
                      {stu?.fullName ?? app.studentId}
                      <div className="text-[11px] font-normal text-[#778096]">{stu?.studentCode}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#182033]">{app.programName}</div>
                      <div className="text-[11px] text-[#778096]">
                        {uni?.name} · {app.intake}
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[#182033]">{app.deadline}</td>
                    <td className="px-4 py-3">
                      {app.missingDocuments.length === 0 ? (
                        <span className="text-[#168B79] font-medium">All verified</span>
                      ) : (
                        <span className="text-[#D95757] font-medium">
                          {app.missingDocuments.join(", ")}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={app.status} />
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={app.status}
                        aria-label={`Change status for ${app.programName}`}
                        onChange={(e) => handleTransition(app.id, e.target.value as ApplicationStatus)}
                        className="rounded border border-[#E8EAF1] bg-white px-2 py-1 text-xs"
                      >
                        {APP_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create Demo Application">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            store.createApplication(form);
            setCreateOpen(false);
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="mb-1 block font-medium">Student</label>
            <select
              value={form.studentId}
              onChange={(e) => setForm({ ...form, studentId: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            >
              {store.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.studentCode})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-medium">University (Demo)</label>
            <select
              value={form.universityId}
              onChange={(e) => setForm({ ...form, universityId: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            >
              {store.universities.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.country})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-medium">Program Name</label>
              <input
                required
                value={form.programName}
                onChange={(e) => setForm({ ...form, programName: e.target.value })}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium">Deadline</label>
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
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
            <button
              type="submit"
              className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white"
            >
              Create Application
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
