"use client";

import React, { useCallback, useEffect, useState } from "react";
import { LogIn, LogOut, CalendarPlus, Shield, Check, X } from "lucide-react";
import { apiJson, IS_API_MODE } from "@/lib/api-client";
import { ROLES } from "@/lib/roles";
import { useDemoStore } from "@/store/demo-store";
import { Dialog, PageHeader, StatusBadge } from "@/components/ui/primitives";

interface LeaveRequestRow {
  id: string;
  staffId: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  reviewNote?: string | null;
}

interface DeviceLoginRow {
  id: string;
  staffId: string;
  deviceName: string;
  ipAddress: string;
  userAgent: string;
  isTrusted: boolean;
  loggedInAt: string;
}

export default function AttendancePage() {
  const store = useDemoStore();
  const [tab, setTab] = useState<"attendance" | "leaves" | "devices">("attendance");
  const [correctionId, setCorrectionId] = useState<string | null>(null);
  const [note, setNote] = useState("");

  const [leaves, setLeaves] = useState<LeaveRequestRow[]>([]);
  const [devices, setDevices] = useState<DeviceLoginRow[]>([]);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    leaveType: "Annual",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    reason: "",
  });

  const currentUser = store.staff.find((s) => s.id === store.currentUserId) ?? store.staff[0];
  const todaySession = store.attendance.find(
    (a) => a.staffId === currentUser?.id && a.date === new Date().toISOString().slice(0, 10)
  );
  const perms = ROLES[store.currentRoleId]?.permissions ?? [];
  const canApprove = perms.includes("all") || perms.includes("operations") || perms.includes("super_admin");

  const loadExtras = useCallback(async () => {
    if (!IS_API_MODE) return;
    const qs = store.activeBranchId !== "all" ? `?branchId=${encodeURIComponent(store.activeBranchId)}` : "";
    try {
      const lv = await apiJson<LeaveRequestRow[]>(`/api/v1/leave-requests${qs}`);
      setLeaves(lv);
      if (canApprove) {
        const dv = await apiJson<DeviceLoginRow[]>(`/api/v1/devices${qs}`);
        setDevices(dv);
      }
    } catch {
      // ignore if role lacks device access
    }
  }, [store.activeBranchId, canApprove]);

  useEffect(() => {
    void loadExtras();
  }, [loadExtras]);

  async function submitLeave(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiJson("/api/v1/leave-requests", { method: "POST", body: JSON.stringify(leaveForm) });
      store.pushToast("Leave request submitted", "success");
      setLeaveOpen(false);
      setLeaveForm({ ...leaveForm, reason: "" });
      await loadExtras();
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    }
  }

  async function reviewLeave(id: string, status: "Approved" | "Rejected") {
    try {
      await apiJson(`/api/v1/leave-requests/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      store.pushToast(`Leave ${status.toLowerCase()}`, "success");
      await loadExtras();
      await store.refreshFromServer(store.activeBranchId);
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    }
  }

  async function toggleDeviceTrust(id: string, isTrusted: boolean) {
    try {
      await apiJson(`/api/v1/devices/${id}/trust`, { method: "PATCH", body: JSON.stringify({ isTrusted }) });
      await loadExtras();
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Attendance, Leave & Device Logs"
        subtitle="Authenticated check-in/out, leave approvals, and authorized device login history"
        breadcrumbs={["Operations", "Attendance"]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLeaveOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#5248C7]"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              <span>Request Leave</span>
            </button>
            <button
              type="button"
              onClick={() => currentUser && store.checkInStaff(currentUser.id)}
              disabled={!currentUser || todaySession?.status === "Checked In"}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#168B79] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#127666] disabled:opacity-50"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Check In ({currentUser?.avatarInitials})</span>
            </button>
            <button
              type="button"
              onClick={() => currentUser && store.checkOutStaff(currentUser.id)}
              disabled={!currentUser || todaySession?.status !== "Checked In"}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF1] bg-white px-3.5 py-2 text-xs font-medium text-[#182033] hover:bg-[#F5F6FA] disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Check Out</span>
            </button>
          </div>
        }
      />

      <div className="flex gap-2 rounded-xl border border-[#E8EAF1] bg-white p-3 text-xs">
        <button
          type="button"
          onClick={() => setTab("attendance")}
          className={`rounded-lg px-3.5 py-1.5 font-semibold ${tab === "attendance" ? "bg-[#6258D9] text-white" : "bg-[#F5F6FA] text-[#778096]"}`}
        >
          Daily Attendance ({store.attendance.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("leaves")}
          className={`rounded-lg px-3.5 py-1.5 font-semibold ${tab === "leaves" ? "bg-[#6258D9] text-white" : "bg-[#F5F6FA] text-[#778096]"}`}
        >
          Leave Requests ({leaves.length})
        </button>
        {canApprove && (
          <button
            type="button"
            onClick={() => setTab("devices")}
            className={`rounded-lg px-3.5 py-1.5 font-semibold ${tab === "devices" ? "bg-[#6258D9] text-white" : "bg-[#F5F6FA] text-[#778096]"}`}
          >
            Device & Login History ({devices.length})
          </button>
        )}
      </div>

      {tab === "attendance" && (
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
                    <td className="px-4 py-3"><StatusBadge label={ses.status} /></td>
                    <td className="px-4 py-3 tabular-nums text-[#778096]">{ses.checkInAt ?? "—"} / {ses.checkOutAt ?? "—"}</td>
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
      )}

      {tab === "leaves" && (
        <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
              <tr>
                <th className="px-4 py-3 font-semibold">Staff</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Dates</th>
                <th className="px-4 py-3 font-semibold">Reason</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAF1]">
              {leaves.map((lv) => {
                const stf = store.staff.find((s) => s.id === lv.staffId);
                return (
                  <tr key={lv.id} className="hover:bg-[#F5F6FA]/60">
                    <td className="px-4 py-3 font-semibold text-[#182033]">{stf?.fullName ?? lv.staffId}</td>
                    <td className="px-4 py-3">{lv.leaveType}</td>
                    <td className="px-4 py-3 tabular-nums text-[#778096]">{lv.startDate} → {lv.endDate}</td>
                    <td className="px-4 py-3 text-[#778096]">{lv.reason}</td>
                    <td className="px-4 py-3"><StatusBadge label={lv.status} /></td>
                    <td className="px-4 py-3 text-right">
                      {canApprove && lv.status === "Pending" && (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => void reviewLeave(lv.id, "Approved")}
                            className="inline-flex items-center gap-1 rounded bg-[#168B79] px-2 py-1 text-[11px] font-medium text-white"
                          >
                            <Check className="h-3 w-3" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => void reviewLeave(lv.id, "Rejected")}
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
            </tbody>
          </table>
        </div>
      )}

      {tab === "devices" && canApprove && (
        <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
              <tr>
                <th className="px-4 py-3 font-semibold">Staff</th>
                <th className="px-4 py-3 font-semibold">Device</th>
                <th className="px-4 py-3 font-semibold">IP Address</th>
                <th className="px-4 py-3 font-semibold">Logged In</th>
                <th className="px-4 py-3 text-right font-semibold">Trust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAF1]">
              {devices.map((d) => {
                const stf = store.staff.find((s) => s.id === d.staffId);
                return (
                  <tr key={d.id} className="hover:bg-[#F5F6FA]/60">
                    <td className="px-4 py-3 font-semibold text-[#182033]">{stf?.fullName ?? d.staffId}</td>
                    <td className="px-4 py-3">{d.deviceName}</td>
                    <td className="px-4 py-3 tabular-nums text-[#778096]">{d.ipAddress}</td>
                    <td className="px-4 py-3 tabular-nums text-[#778096]">{new Date(d.loggedInAt).toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void toggleDeviceTrust(d.id, !d.isTrusted)}
                        className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium ${
                          d.isTrusted ? "bg-[#168B79]/10 text-[#168B79]" : "bg-[#D95757]/10 text-[#D95757]"
                        }`}
                      >
                        <Shield className="h-3 w-3" />
                        {d.isTrusted ? "Trusted" : "Flagged"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={Boolean(correctionId)} onClose={() => setCorrectionId(null)} title="Request Attendance Correction">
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
            <button type="button" onClick={() => setCorrectionId(null)} className="rounded-lg border border-[#E8EAF1] px-3.5 py-2">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white">
              Submit Request
            </button>
          </div>
        </form>
      </Dialog>

      <Dialog open={leaveOpen} onClose={() => setLeaveOpen(false)} title="Submit Leave Request">
        <form onSubmit={(e) => void submitLeave(e)} className="space-y-3 text-xs">
          <select
            value={leaveForm.leaveType}
            onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}
            className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
          >
            <option value="Annual">Annual Leave</option>
            <option value="Sick">Sick Leave</option>
            <option value="Casual">Casual Leave</option>
            <option value="Emergency">Emergency Leave</option>
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              required
              value={leaveForm.startDate}
              onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
              className="rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
            <input
              type="date"
              required
              value={leaveForm.endDate}
              onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
              className="rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <textarea
            required
            rows={2}
            placeholder="Reason..."
            value={leaveForm.reason}
            onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
            className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLeaveOpen(false)} className="rounded-lg border border-[#E8EAF1] px-3.5 py-2">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white">
              Submit Leave
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
