"use client";

import React, { useState } from "react";
import { useDemoStore } from "@/store/demo-store";
import { Dialog, PageHeader, StatusBadge } from "@/components/ui/primitives";
import type { VisaStage } from "@/types/domain";

const VISA_STAGES: VisaStage[] = [
  "Not Started",
  "Documents Pending",
  "Ready",
  "Submitted",
  "Interview",
  "Approved",
  "Refused",
];

export default function VisaCasesPage() {
  const store = useDemoStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nextStage, setNextStage] = useState<VisaStage>("Ready");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const editingCase = store.visaCases.find((v) => v.id === editingId) ?? null;

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCase) return;
    const res = store.transitionVisaStage(editingCase.id, nextStage, note);
    if (!res.ok) {
      setError(res.error ?? "Failed to update");
      return;
    }
    setError(null);
    setNote("");
    setEditingId(null);
    store.pushToast(`Visa stage updated to ${nextStage}`, "success");
  }

  return (
    <div>
      <PageHeader
        title="Visa Cases"
        subtitle="Every visa stage transition requires an audit note"
        breadcrumbs={["Admissions", "Visa Cases"]}
      />

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
              <tr>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">Country</th>
                <th className="px-4 py-3 font-semibold">Stage</th>
                <th className="px-4 py-3 font-semibold">Last Audit Note</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAF1]">
              {store.visaCases.map((vc) => {
                const stu = store.students.find((s) => s.id === vc.studentId);
                return (
                  <tr key={vc.id} className="hover:bg-[#F5F6FA]/60">
                    <td className="px-4 py-3 font-semibold text-[#182033]">
                      {stu?.fullName ?? vc.studentId}
                      <div className="text-[11px] font-normal text-[#778096]">{stu?.studentCode}</div>
                    </td>
                    <td className="px-4 py-3">{vc.country}</td>
                    <td className="px-4 py-3">
                      <StatusBadge label={vc.stage} />
                    </td>
                    <td className="max-w-md px-4 py-3 text-[#778096]">{vc.lastNote}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(vc.id);
                          setNextStage(vc.stage);
                          setError(null);
                        }}
                        className="rounded border border-[#E8EAF1] px-2.5 py-1 font-medium text-[#182033] hover:bg-[#F5F6FA]"
                      >
                        Update Stage
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog
        open={Boolean(editingCase)}
        onClose={() => setEditingId(null)}
        title="Update Visa Case Stage"
        subtitle="Audit note is mandatory for every transition"
      >
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          {error && (
            <div className="rounded-lg border border-[#D95757]/40 bg-[#D95757]/10 px-3 py-2 text-[#A32929]">
              {error}
            </div>
          )}
          <div>
            <label className="mb-1 block font-medium">New Stage</label>
            <select
              value={nextStage}
              onChange={(e) => setNextStage(e.target.value as VisaStage)}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            >
              {VISA_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-medium">Audit Note *</label>
            <textarea
              required
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Explain document check, biometrics, or decision update..."
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="rounded-lg border border-[#E8EAF1] px-3.5 py-2"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white"
            >
              Save Transition
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
