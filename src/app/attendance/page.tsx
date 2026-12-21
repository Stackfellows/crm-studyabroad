"use client";

import React, { useState } from "react";
import { LogIn, LogOut } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { Dialog, PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function AttendancePage() {
  const store = useDemoStore();
  const [correctionId, setCorrectionId] = useState<string | null>(null);
  const [note, setNote] = useState("");

  const currentUser = store.staff.find((s) => s.id === store.currentUserId) ?? store.staff[0];
  const todaySession = store.attendance.find(
    (a) => a.staffId === currentUser.id && a.date === new Date().toISOString().slice(0, 10)
  );

  return (
    <div>
      <PageHeader
        title="Attendance Simulation"
        subtitle="Explicit authenticated check-in/out actions only — no hardware or device surveillance"
        breadcrumbs={["Operations", "Attendance"]}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => store.checkInStaff(currentUser.id)}
              disabled={todaySession?.status === "Checked In"}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#168B79] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#127666] disabled:opacity-50"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Explicit Check In ({currentUser.avatarInitials})</span>
            </button>
            <button
              type="button"
              onClick={() => store.checkOutStaff(currentUser.id)}
              disabled={todaySession?.status !== "Checked In"}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF1] bg-white px-3.5 py-2 text-xs font-medium text-[#182033] hover:bg-[#F5F6FA] disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Check Out</span>
            </button>
          </div>
        }
      />

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
            <tr>
              <th className="px-4 py-3 font-semibold">Staff Member</th>
              <th className="px-4 py-3 font-semibold">Date</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Check In / Out</th>
              <th className="px-4 py-3 font-semibold">Correction</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EAF1]">
            {store.attendance.map((ses) => {
              const stf = store.staff.find((s) => s.id === ses.staffId);
              return (
                <tr key={ses.id} className="hover:bg-[#F5F6FA]/60">
                  <td className="px-4 py-3 font-semibold text-[#182033]">{stf?.fullName}</td>
                  <td className="px-4 py-3 tabular-nums">{ses.date}</td>
                  <td className="px-4 py-3">
                    <StatusBadge label={ses.status} />
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[#778096]">
                    {ses.checkInAt ?? "—"} / {ses.checkOutAt ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    {ses.correctionRequest ? (
                      <span className="text-[#D99A28]">{ses.correctionRequest}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setCorrectionId(ses.id)}
                        className="rounded border border-[#E8EAF1] px-2.5 py-1 font-medium text-[#182033] hover:bg-[#F5F6FA]"
                      >
                        Request Correction
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Dialog
        open={Boolean(correctionId)}
        onClose={() => setCorrectionId(null)}
        title="Request Attendance Correction"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (correctionId) store.requestAttendanceCorrection(correctionId, note);
            setNote("");
            setCorrectionId(null);
          }}
          className="space-y-3 text-xs"
        >
          <textarea
            required
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Reason for time correction..."
            className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCorrectionId(null)}
              className="rounded-lg border border-[#E8EAF1] px-3.5 py-2"
            >
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white">
              Submit Request
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
