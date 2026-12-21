"use client";

import React, { useState } from "react";
import { FileCheck2, FolderOpen } from "lucide-react";
import { apiJson, IS_API_MODE } from "@/lib/api-client";
import { useDemoStore } from "@/store/demo-store";
import { Dialog, PageHeader, StatusBadge } from "@/components/ui/primitives";
import type { StaffMember } from "@/types/domain";

interface EmpDoc {
  id: string;
  title: string;
  docType: string;
  fileName: string;
  status: string;
}

export default function StaffPage() {
  const store = useDemoStore();
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [docs, setDocs] = useState<EmpDoc[]>([]);
  const [docForm, setDocForm] = useState({ title: "", docType: "Contract", fileName: "Contract.pdf" });
  const [exitCleared, setExitCleared] = useState(false);
  const [exitNotes, setExitNotes] = useState("");

  async function openHrModal(stf: StaffMember) {
    setSelectedStaff(stf);
    setExitCleared(Boolean(stf.exitChecklistCleared));
    setExitNotes(stf.exitChecklistNotes ?? "");
    if (!IS_API_MODE) return;
    try {
      const list = await apiJson<EmpDoc[]>(`/api/v1/staff/${stf.id}/documents`);
      setDocs(list);
    } catch {
      setDocs([]);
    }
  }

  async function handleAddDoc(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedStaff) return;
    try {
      await apiJson(`/api/v1/staff/${selectedStaff.id}/documents`, {
        method: "POST",
        body: JSON.stringify(docForm),
      });
      const list = await apiJson<EmpDoc[]>(`/api/v1/staff/${selectedStaff.id}/documents`);
      setDocs(list);
      setDocForm({ title: "", docType: "Contract", fileName: "Document.pdf" });
      store.pushToast("Employee document recorded", "success");
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    }
  }

  async function handleSaveExit() {
    if (!selectedStaff) return;
    try {
      await apiJson(`/api/v1/staff/${selectedStaff.id}/exit-checklist`, {
        method: "POST",
        body: JSON.stringify({ cleared: exitCleared, notes: exitNotes }),
      });
      await store.refreshFromServer(store.activeBranchId);
      store.pushToast("Exit equipment checklist saved", "success");
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    }
  }

  return (
    <div>
      <PageHeader
        title="Staff & Teams"
        subtitle="Consultancy staff directory, HR documents, and exit equipment checklists"
        breadcrumbs={["Operations", "Staff"]}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {store.staff.map((stf) => (
          <div key={stf.id} className="rounded-xl border border-[#E8EAF1] bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#6258D9]/15 text-xs font-bold text-[#6258D9]">
                  {stf.avatarInitials}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#182033]">{stf.fullName}</h3>
                  <p className="text-xs text-[#778096]">{stf.designation}</p>
                </div>
              </div>
            </div>
            <div className="mt-4 space-y-1.5 border-t border-[#E8EAF1] pt-3 text-xs">
              <div className="flex justify-between">
                <span className="text-[#778096]">Role</span>
                <span className="font-medium text-[#182033]">{stf.roleLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#778096]">Department</span>
                <span className="font-medium text-[#182033]">{stf.department}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#778096]">Active Workload</span>
                <span className="font-semibold tabular-nums text-[#182033]">{stf.activeWorkload} items</span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[#778096]">Status</span>
                <StatusBadge label={stf.availability} />
              </div>
            </div>
            {IS_API_MODE && (
              <button
                type="button"
                onClick={() => void openHrModal(stf)}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E8EAF1] bg-[#F5F6FA] py-1.5 text-xs font-medium text-[#182033] hover:bg-[#E8EAF1]/60"
              >
                <FolderOpen className="h-3.5 w-3.5 text-[#6258D9]" />
                <span>HR Docs & Exit Checklist</span>
              </button>
            )}
          </div>
        ))}
      </div>

      <Dialog
        open={Boolean(selectedStaff)}
        onClose={() => setSelectedStaff(null)}
        title={selectedStaff ? `HR File · ${selectedStaff.fullName}` : "HR File"}
      >
        {selectedStaff && (
          <div className="space-y-4 text-xs">
            <div>
              <div className="mb-2 font-semibold text-[#182033]">Employee Documents & Contracts</div>
              <div className="space-y-1.5">
                {docs.map((d) => (
                  <div key={d.id} className="flex items-center justify-between rounded-lg border border-[#E8EAF1] px-3 py-2">
                    <div>
                      <div className="font-medium text-[#182033]">{d.title}</div>
                      <div className="text-[11px] text-[#778096]">{d.docType} · {d.fileName}</div>
                    </div>
                    <StatusBadge label={d.status} />
                  </div>
                ))}
                {docs.length === 0 && <p className="text-[#778096]">No documents attached yet.</p>}
              </div>
              <form onSubmit={(e) => void handleAddDoc(e)} className="mt-2 grid grid-cols-3 gap-2">
                <input
                  required
                  placeholder="Title"
                  value={docForm.title}
                  onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
                  className="rounded-lg border border-[#E8EAF1] px-2.5 py-1.5"
                />
                <select
                  value={docForm.docType}
                  onChange={(e) => setDocForm({ ...docForm, docType: e.target.value })}
                  className="rounded-lg border border-[#E8EAF1] px-2 py-1.5"
                >
                  <option value="Contract">Contract</option>
                  <option value="ID / Passport">ID / Passport</option>
                  <option value="Qualification">Qualification</option>
                  <option value="Offer Letter">Offer Letter</option>
                </select>
                <button type="submit" className="rounded-lg bg-[#6258D9] px-3 py-1.5 font-medium text-white">
                  + Add Doc
                </button>
              </form>
            </div>

            <div className="border-t border-[#E8EAF1] pt-3">
              <div className="mb-2 flex items-center gap-1.5 font-semibold text-[#182033]">
                <FileCheck2 className="h-4 w-4 text-[#168B79]" />
                <span>Exit Equipment Return Checklist</span>
              </div>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={exitCleared} onChange={(e) => setExitCleared(e.target.checked)} />
                <span>All laptops, SIMs, and office accessories returned</span>
              </label>
              <input
                value={exitNotes}
                onChange={(e) => setExitNotes(e.target.value)}
                placeholder="Handover / asset condition notes..."
                className="mt-2 w-full rounded-lg border border-[#E8EAF1] px-3 py-1.5"
              />
              <div className="mt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setSelectedStaff(null)} className="rounded-lg border border-[#E8EAF1] px-3.5 py-2">
                  Close
                </button>
                <button type="button" onClick={() => void handleSaveExit()} className="rounded-lg bg-[#168B79] px-4 py-2 font-medium text-white">
                  Save Checklist
                </button>
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
