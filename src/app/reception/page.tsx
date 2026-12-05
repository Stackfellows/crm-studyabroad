"use client";

import React, { useState } from "react";
import { Plus, UserPlus } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { Dialog, PageHeader, StatusBadge } from "@/components/ui/primitives";
import type { VisitorStatus } from "@/types/domain";

export default function ReceptionPage() {
  const store = useDemoStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    purpose: "Study Abroad Consultation",
    personToMeetId: "stf-4",
    appointmentTime: "12:00",
  });

  return (
    <div>
      <PageHeader
        title="Reception & Front Desk"
        subtitle="Register walk-in visitors, notify staff in-app, manage queue status, and convert to leads"
        breadcrumbs={["Operations", "Reception"]}
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#5248c7]"
          >
            <Plus className="h-4 w-4" />
            <span>Register Visitor</span>
          </button>
        }
      />

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
              <tr>
                <th className="px-4 py-3 font-semibold">Visitor</th>
                <th className="px-4 py-3 font-semibold">Purpose</th>
                <th className="px-4 py-3 font-semibold">Person to Meet</th>
                <th className="px-4 py-3 font-semibold">Queue Status</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAF1]">
              {store.visitors.map((vis) => {
                const staff = store.staff.find((s) => s.id === vis.personToMeetId);
                return (
                  <tr key={vis.id} className="hover:bg-[#F5F6FA]/60">
                    <td className="px-4 py-3 font-semibold text-[#182033]">
                      {vis.fullName}
                      <div className="text-[11px] font-normal text-[#778096]">{vis.phone}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{vis.purpose}</div>
                      {vis.appointmentTime && (
                        <div className="text-[11px] text-[#778096]">Appt: {vis.appointmentTime}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">{staff?.fullName ?? "Front Desk"}</td>
                    <td className="px-4 py-3">
                      <select
                        value={vis.status}
                        aria-label={`Queue status for ${vis.fullName}`}
                        onChange={(e) =>
                          store.updateVisitorStatus(vis.id, e.target.value as VisitorStatus)
                        }
                        className="rounded border border-[#E8EAF1] bg-white px-2 py-1 text-xs"
                      >
                        <option value="Waiting">Waiting</option>
                        <option value="Meeting">Meeting</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      {vis.convertedLeadId ? (
                        <StatusBadge label="Converted" />
                      ) : (
                        <button
                          type="button"
                          onClick={() => store.convertVisitorToLead(vis.id)}
                          className="inline-flex items-center gap-1 rounded bg-[#168B79]/10 px-2.5 py-1 font-medium text-[#168B79] hover:bg-[#168B79]/20"
                        >
                          <UserPlus className="h-3 w-3" />
                          Convert to Lead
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

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Register Walk-in Visitor"
        subtitle="Automatically creates an in-app notification for the selected staff member"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.fullName.trim() || !form.phone.trim()) return;
            store.registerVisitor(form);
            setOpen(false);
            setForm({ ...form, fullName: "", phone: "" });
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="mb-1 block font-medium">Visitor Name *</label>
            <input
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium">Phone *</label>
            <input
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium">Purpose</label>
            <input
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium">Person to Meet</label>
            <select
              value={form.personToMeetId}
              onChange={(e) => setForm({ ...form, personToMeetId: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            >
              {store.staff.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.fullName} ({st.department})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-[#E8EAF1] px-3.5 py-2"
            >
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white">
              Register & Notify
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
