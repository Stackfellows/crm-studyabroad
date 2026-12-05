"use client";

import React, { useState } from "react";
import { useDemoStore } from "@/store/demo-store";
import { Dialog, PageHeader, StatusBadge } from "@/components/ui/primitives";
import type { EquipmentAsset } from "@/types/domain";

export default function EquipmentPage() {
  const store = useDemoStore();
  const [issueAssetId, setIssueAssetId] = useState<string | null>(null);
  const [returnAssetId, setReturnAssetId] = useState<string | null>(null);
  const [staffId, setStaffId] = useState("stf-4");
  const [condition, setCondition] = useState<EquipmentAsset["condition"]>("Good");
  const [note, setNote] = useState("");

  return (
    <div>
      <PageHeader
        title="Equipment Register"
        subtitle="Issue, return, and track office hardware condition and assignment history"
        breadcrumbs={["Operations", "Equipment"]}
      />

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
              <tr>
                <th className="px-4 py-3 font-semibold">Asset</th>
                <th className="px-4 py-3 font-semibold">Serial #</th>
                <th className="px-4 py-3 font-semibold">Condition</th>
                <th className="px-4 py-3 font-semibold">Assigned To</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAF1]">
              {store.equipment.map((eq) => {
                const assignee = store.staff.find((s) => s.id === eq.assignedToId);
                return (
                  <tr key={eq.id} className="hover:bg-[#F5F6FA]/60">
                    <td className="px-4 py-3 font-semibold text-[#182033]">
                      {eq.name}
                      <div className="text-[11px] font-normal text-[#778096]">{eq.category}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#778096]">
                      {eq.serialNumber}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={eq.condition} />
                    </td>
                    <td className="px-4 py-3 text-[#182033]">
                      {assignee ? assignee.fullName : <span className="text-[#778096]">In Stock</span>}
                    </td>
                    <td className="px-4 py-3">
                      {eq.assignedToId ? (
                        <button
                          type="button"
                          onClick={() => setReturnAssetId(eq.id)}
                          className="rounded border border-[#E8EAF1] px-2.5 py-1 font-medium text-[#182033] hover:bg-[#F5F6FA]"
                        >
                          Return Asset
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setIssueAssetId(eq.id)}
                          className="rounded bg-[#6258D9]/10 px-2.5 py-1 font-medium text-[#6258D9] hover:bg-[#6258D9]/20"
                        >
                          Issue to Staff
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={Boolean(issueAssetId)} onClose={() => setIssueAssetId(null)} title="Issue Equipment">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (issueAssetId) store.issueEquipment(issueAssetId, staffId, note);
            setNote("");
            setIssueAssetId(null);
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="mb-1 block font-medium">Assign To</label>
            <select
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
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
            <label className="mb-1 block font-medium">Issue Note</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note..."
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setIssueAssetId(null)} className="rounded-lg border border-[#E8EAF1] px-3 py-2">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white">
              Confirm Issue
            </button>
          </div>
        </form>
      </Dialog>

      <Dialog open={Boolean(returnAssetId)} onClose={() => setReturnAssetId(null)} title="Return Equipment">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (returnAssetId) store.returnEquipment(returnAssetId, condition, note);
            setNote("");
            setReturnAssetId(null);
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="mb-1 block font-medium">Return Condition</label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as EquipmentAsset["condition"])}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            >
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
              <option value="Needs Repair">Needs Repair</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-medium">Return / Repair Notes</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Condition notes..."
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReturnAssetId(null)} className="rounded-lg border border-[#E8EAF1] px-3 py-2">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#168B79] px-4 py-2 font-medium text-white">
              Confirm Return
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
