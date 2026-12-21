"use client";

import React, { useMemo, useState } from "react";
import { Search, FileCheck2, ExternalLink } from "lucide-react";
import { apiJson, IS_API_MODE } from "@/lib/api-client";
import { useDemoStore } from "@/store/demo-store";
import { Drawer, PageHeader, StatusBadge } from "@/components/ui/primitives";
import type { DocumentStatus } from "@/types/domain";

export default function StudentsPage() {
  const store = useDemoStore();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return store.students;
    return store.students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.destinationCountry.toLowerCase().includes(q)
    );
  }, [store.students, query]);

  const selected = store.students.find((s) => s.id === selectedId) ?? null;
  const studentApps = selected
    ? store.applications.filter((a) => a.studentId === selected.id)
    : [];
  const studentFee = selected
    ? store.feeAgreements.find((f) => f.studentId === selected.id)
    : undefined;

  return (
    <div>
      <PageHeader
        title="Students"
        subtitle="Manage student profiles, document verification checklists, linked applications, and fee summaries"
        breadcrumbs={["CRM", "Students"]}
      />

      <div className="mb-4 flex items-center gap-3 rounded-xl border border-[#E8EAF1] bg-white p-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#778096]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by student name, code, or destination..."
            className="w-full rounded-lg border border-[#E8EAF1] bg-[#F5F6FA] py-1.5 pr-3 pl-8 text-xs focus:border-[#6258D9] focus:bg-white focus:outline-none"
          />
        </div>
        <span className="text-xs font-medium text-[#778096] tabular-nums">
          {filtered.length} students
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
              <tr>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">Destination</th>
                <th className="px-4 py-3 font-semibold">Counsellor & Officer</th>
                <th className="px-4 py-3 font-semibold">Documents</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAF1]">
              {filtered.map((stu) => {
                const counsellor = store.staff.find((s) => s.id === stu.counsellorId);
                const officer = store.staff.find((s) => s.id === stu.officerId);
                const verifiedCount = stu.documents.filter((d) => d.status === "Verified").length;
                return (
                  <tr key={stu.id} className="hover:bg-[#F5F6FA]/60">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setSelectedId(stu.id)}
                        className="text-left font-semibold text-[#182033] hover:text-[#6258D9]"
                      >
                        {stu.fullName}
                      </button>
                      <div className="text-[11px] text-[#778096] tabular-nums">{stu.studentCode}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#182033]">{stu.destinationCountry}</div>
                      <div className="text-[11px] text-[#778096]">{stu.studyLevel}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{counsellor?.fullName}</div>
                      <div className="text-[11px] text-[#778096]">Officer: {officer?.fullName}</div>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <span className="inline-flex items-center gap-1 font-medium text-[#182033]">
                        <FileCheck2 className="h-3.5 w-3.5 text-[#168B79]" />
                        {verifiedCount} / {stu.documents.length} Verified
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={stu.status} />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setSelectedId(stu.id)}
                        className="rounded border border-[#E8EAF1] px-2.5 py-1 font-medium text-[#182033] hover:bg-[#F5F6FA]"
                      >
                        Profile & Docs
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.fullName ?? "Student Profile"}
        subtitle={selected ? `${selected.studentCode} · ${selected.academicBackground}` : undefined}
      >
        {selected && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E8EAF1] bg-[#F5F6FA] p-3">
              <div>
                <span className="text-[#778096]">Email</span>
                <p className="font-semibold text-[#182033]">{selected.email}</p>
              </div>
              <div>
                <span className="text-[#778096]">Phone</span>
                <p className="font-semibold text-[#182033]">{selected.phone}</p>
              </div>
              <div>
                <span className="text-[#778096]">Destination</span>
                <p className="font-semibold text-[#182033]">
                  {selected.destinationCountry} ({selected.studyLevel})
                </p>
              </div>
              <div>
                <span className="text-[#778096]">Fee Balance</span>
                <p className="font-semibold text-[#182033] tabular-nums">
                  {studentFee
                    ? `${studentFee.currency} ${(studentFee.totalAmount - studentFee.paidAmount).toLocaleString()} due`
                    : "No agreement"}
                </p>
              </div>
            </div>

            <div>
              <h3 className="mb-2 font-semibold text-[#182033]">
                Document Checklist (Verifying unblocks Applications)
              </h3>
              <div className="space-y-2">
                {selected.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#E8EAF1] p-2.5"
                  >
                    <div>
                      <p className="font-medium text-[#182033]">
                        {doc.name}{" "}
                        {doc.required && <span className="text-[10px] text-[#D95757]">*Required</span>}
                      </p>
                      <p className="text-[11px] text-[#778096]">Updated {doc.updatedAt}</p>
                      {doc.fileKey && IS_API_MODE && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await apiJson<{ url: string }>(
                                `/api/v1/lms/files/url?key=${encodeURIComponent(doc.fileKey!)}`
                              );
                              window.open(res.url, "_blank", "noopener,noreferrer");
                            } catch (err) {
                              store.pushToast((err as Error).message, "error");
                            }
                          }}
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#6258D9] hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          View Uploaded File
                        </button>
                      )}
                    </div>
                    <select
                      value={doc.status}
                      aria-label={`Status for ${doc.name}`}
                      onChange={(e) =>
                        store.updateStudentDocStatus(
                          selected.id,
                          doc.id,
                          e.target.value as DocumentStatus
                        )
                      }
                      className="rounded border border-[#E8EAF1] bg-white px-2 py-1 text-xs font-medium"
                    >
                      <option value="Missing">Missing</option>
                      <option value="Pending Review">Pending Review</option>
                      <option value="Verified">Verified</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 font-semibold text-[#182033]">Linked Applications</h3>
              {studentApps.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#E8EAF1] p-3 text-[#778096]">
                  No applications linked yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {studentApps.map((app) => {
                    const uni = store.universities.find((u) => u.id === app.universityId);
                    return (
                      <div key={app.id} className="rounded-lg border border-[#E8EAF1] p-3">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#182033]">{app.programName}</span>
                          <StatusBadge label={app.status} />
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#778096]">
                          {uni?.name} · Intake {app.intake} · Deadline {app.deadline}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
