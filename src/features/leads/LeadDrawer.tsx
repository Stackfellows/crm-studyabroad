"use client";

import React, { useState } from "react";
import { ArrowRightLeft } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { Drawer } from "@/components/ui/primitives";
import type { Lead, LeadStatus } from "@/types/domain";

const LEAD_STATUSES: LeadStatus[] = [
  "New", "Contacted", "Qualified", "Consultation Booked", "Documents Pending", "Converted", "Lost",
];

export function LeadDrawer({
  lead,
  onClose,
}: {
  lead: Lead | null;
  onClose: () => void;
}) {
  const store = useDemoStore();
  const [noteInput, setNoteInput] = useState("");

  return (
    <Drawer
      open={Boolean(lead)}
      onClose={onClose}
      title={lead?.fullName ?? "Lead"}
      subtitle={lead ? `${lead.source} · ${lead.email}` : undefined}
    >
      {lead && (
        <div className="space-y-5 text-xs">
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E8EAF1] bg-[#F5F6FA] p-3">
            <div>
              <span className="text-[#778096]">Phone</span>
              <p className="font-semibold text-[#182033]">{lead.phone}</p>
            </div>
            <div>
              <span className="text-[#778096]">Destination</span>
              <p className="font-semibold text-[#182033]">
                {lead.destinationCountry} ({lead.intake})
              </p>
            </div>
            <div>
              <label className="text-[#778096]" htmlFor="drawer-lead-status">Stage</label>
              <select
                id="drawer-lead-status"
                value={lead.status}
                onChange={(e) => store.updateLeadStatus(lead.id, e.target.value as LeadStatus)}
                className="mt-1 w-full rounded-lg border border-[#E8EAF1] bg-white px-2.5 py-1.5 font-medium"
              >
                {LEAD_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[#778096]" htmlFor="drawer-lead-assignee">Counsellor</label>
              <select
                id="drawer-lead-assignee"
                value={lead.assignedToId}
                onChange={(e) => store.assignLead(lead.id, e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E8EAF1] bg-white px-2.5 py-1.5 font-medium"
              >
                {store.staff.map((st) => (
                  <option key={st.id} value={st.id}>{st.fullName}</option>
                ))}
              </select>
            </div>
          </div>

          {lead.status !== "Converted" ? (
            <button
              type="button"
              onClick={() => store.convertLeadToStudent(lead.id)}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#168B79] px-4 py-2.5 font-medium text-white hover:bg-[#127666]"
            >
              <ArrowRightLeft className="h-4 w-4" />
              <span>Convert to Linked Student Profile</span>
            </button>
          ) : (
            <div className="rounded-lg border border-[#168B79]/30 bg-[#168B79]/10 px-3 py-2 font-medium text-[#168B79]">
              Converted to Student ID: {lead.convertedStudentId}
            </div>
          )}

          <div>
            <h3 className="mb-2 font-semibold text-[#182033]">Counsellor Notes & Timeline</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Add follow-up note..."
                className="flex-1 rounded-lg border border-[#E8EAF1] px-3 py-2 text-xs focus:border-[#6258D9] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  store.addLeadNote(lead.id, noteInput);
                  setNoteInput("");
                }}
                className="rounded-lg bg-[#6258D9] px-3 py-2 font-medium text-white hover:bg-[#5248c7]"
              >
                Save Note
              </button>
            </div>
            <div className="mt-3 space-y-2.5">
              {lead.notes.map((n) => {
                const author = store.staff.find((s) => s.id === n.authorId);
                return (
                  <div key={n.id} className="rounded-lg border border-[#E8EAF1] p-3">
                    <div className="flex items-center justify-between text-[11px] text-[#778096]">
                      <span className="font-semibold text-[#182033]">{author?.fullName ?? "Staff"}</span>
                      <span>{n.createdAt.slice(0, 10)}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#182033]">{n.content}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </Drawer>
  );
}
