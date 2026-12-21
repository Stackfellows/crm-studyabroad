import { IS_API_MODE, apiJson } from "@/lib/api-client";
import type { Task } from "@/types/domain";
import { uid, withPersist, type DemoStore, type GetSlice, type SetSlice } from "../types";

export function createOpsSlice(
  set: SetSlice,
  get: GetSlice
): Pick<
  DemoStore,
  | "createTask"
  | "moveTaskStatus"
  | "addTaskComment"
  | "logTaskTime"
  | "toggleTaskTimer"
  | "registerVisitor"
  | "updateVisitorStatus"
  | "convertVisitorToLead"
  | "checkInStaff"
  | "checkOutStaff"
  | "requestAttendanceCorrection"
  | "issueEquipment"
  | "returnEquipment"
> {
  const sync = (path: string, method: string, body?: unknown) => {
    if (!IS_API_MODE) return;
    void apiJson(path, {
      method,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
      .then(() => get().refreshFromServer(get().activeBranchId))
      .catch((err) => {
        get().pushToast((err as Error).message, "error");
        void get().refreshFromServer(get().activeBranchId);
      });
  };

  return {
    createTask: (input) => {
      const state = get();
      const task: Task = {
        id: uid("tsk"),
        organizationId: state.organization.id,
        branchId: state.activeBranchId === "all" ? "br-london" : state.activeBranchId,
        title: input.title,
        description: input.description,
        type: input.type,
        status: "To Do",
        priority: input.priority,
        assigneeId: input.assigneeId,
        createdById: state.currentUserId,
        dueAt: input.dueAt,
        loggedMinutes: 0,
        relatedEntityType: input.relatedEntityType,
        relatedEntityId: input.relatedEntityId,
        comments: [],
        createdAt: new Date().toISOString(),
      };
      withPersist(set, (s) => ({ tasks: [task, ...s.tasks] }));
      get().pushToast("Task created", "success");
      sync("/api/v1/tasks", "POST", { ...input, branchId: task.branchId });
    },

    moveTaskStatus: (taskId, status) => {
      withPersist(set, (s) => ({
        tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
      }));
      sync(`/api/v1/tasks/${taskId}`, "PATCH", { status });
    },

    addTaskComment: (taskId, body) => {
      if (!body.trim()) return;
      withPersist(set, (s) => ({
        tasks: s.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                comments: [...t.comments, { id: uid("tc"), authorId: s.currentUserId, body: body.trim(), createdAt: new Date().toISOString() }],
              }
            : t
        ),
      }));
      sync(`/api/v1/tasks/${taskId}/comments`, "POST", { body: body.trim() });
    },

    logTaskTime: (taskId, minutes) => {
      if (minutes <= 0) return;
      withPersist(set, (s) => ({
        tasks: s.tasks.map((t) =>
          t.id === taskId ? { ...t, loggedMinutes: (t.loggedMinutes ?? 0) + minutes } : t
        ),
      }));
      get().pushToast(`Logged ${minutes} mins on task`, "success");
      sync(`/api/v1/tasks/${taskId}`, "PATCH", { loggedMinutesAdd: minutes });
    },

    toggleTaskTimer: (taskId) => {
      const task = get().tasks.find((t) => t.id === taskId);
      if (!task) return;
      if (task.timerRunningSince) {
        const elapsed = Math.max(1, Math.round((Date.now() - new Date(task.timerRunningSince).getTime()) / 60000));
        withPersist(set, (s) => ({
          tasks: s.tasks.map((t) =>
            t.id === taskId ? { ...t, timerRunningSince: undefined, loggedMinutes: (t.loggedMinutes ?? 0) + elapsed } : t
          ),
        }));
        get().pushToast(`Timer stopped (+${elapsed}m logged)`, "info");
      } else {
        withPersist(set, (s) => ({
          tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, timerRunningSince: new Date().toISOString() } : t)),
        }));
        get().pushToast("Work timer started", "success");
      }
      sync(`/api/v1/tasks/${taskId}`, "PATCH", { toggleTimer: true });
    },

    registerVisitor: (input) => {
      const state = get();
      const visitor = {
        id: uid("vis"),
        organizationId: state.organization.id,
        fullName: input.fullName,
        phone: input.phone,
        purpose: input.purpose,
        personToMeetId: input.personToMeetId,
        appointmentTime: input.appointmentTime,
        status: "Waiting" as const,
        arrivedAt: new Date().toISOString(),
      };
      const staffName = state.staff.find((st) => st.id === input.personToMeetId)?.fullName ?? "Staff";
      withPersist(set, (s) => ({
        visitors: [visitor, ...s.visitors],
        notifications: [
          {
            id: uid("noti"),
            organizationId: s.organization.id,
            category: "Visitor",
            title: `Visitor arrived: ${visitor.fullName}`,
            message: `Waiting at reception to meet ${staffName} (${visitor.purpose}).`,
            read: false,
            link: "/reception",
            createdAt: new Date().toISOString(),
          },
          ...s.notifications,
        ],
      }));
      get().pushToast(`Visitor ${visitor.fullName} registered & ${staffName} notified`, "success");
      sync("/api/v1/reception/visitors", "POST", { ...input, branchId: state.activeBranchId });
    },

    updateVisitorStatus: (visitorId, status) => {
      withPersist(set, (s) => ({
        visitors: s.visitors.map((v) =>
          v.id === visitorId
            ? { ...v, status, departedAt: status === "Completed" || status === "Cancelled" ? new Date().toISOString() : v.departedAt }
            : v
        ),
      }));
      sync(`/api/v1/reception/visitors/${visitorId}`, "PATCH", { status });
    },

    convertVisitorToLead: (visitorId) => {
      const state = get();
      const vis = state.visitors.find((v) => v.id === visitorId);
      if (!vis || vis.convertedLeadId) return;
      if (IS_API_MODE) {
        get().pushToast(`Converting visitor ${vis.fullName} to Walk-in Lead...`, "info");
        sync(`/api/v1/reception/visitors/${visitorId}/convert`, "POST");
        return;
      }
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const res = get().createLead({
        fullName: vis.fullName,
        phone: vis.phone,
        email: `${vis.fullName.toLowerCase().replace(/[^a-z]+/g, ".")}@walkin.demo`,
        source: "Walk-in",
        destinationCountry: "United Kingdom",
        studyLevel: "Postgraduate",
        intake: "Sep 2027",
        priority: "High",
        assignedToId: vis.personToMeetId,
        followUpAt: tomorrow,
      });
      if (res.leadId) {
        withPersist(set, (s) => ({
          visitors: s.visitors.map((v) => (v.id === visitorId ? { ...v, convertedLeadId: res.leadId } : v)),
        }));
        get().pushToast(`Converted visitor ${vis.fullName} to Walk-in Lead`, "success");
      }
    },

    checkInStaff: (staffId) => {
      const today = new Date().toISOString().slice(0, 10);
      const nowTime = new Date().toTimeString().slice(0, 5);
      withPersist(set, (s) => {
        const existing = s.attendance.find((a) => a.staffId === staffId && a.date === today);
        if (existing) {
          return {
            attendance: s.attendance.map((a) =>
              a.id === existing.id ? { ...a, status: "Checked In", checkInAt: a.checkInAt ?? nowTime } : a
            ),
          };
        }
        return {
          attendance: [
            { id: uid("att"), organizationId: s.organization.id, staffId, date: today, status: "Checked In", checkInAt: nowTime },
            ...s.attendance,
          ],
        };
      });
      get().pushToast("Check-in recorded", "success");
      sync("/api/v1/attendance/check-in", "POST", { staffId });
    },

    checkOutStaff: (staffId) => {
      const today = new Date().toISOString().slice(0, 10);
      const nowTime = new Date().toTimeString().slice(0, 5);
      withPersist(set, (s) => ({
        attendance: s.attendance.map((a) =>
          a.staffId === staffId && a.date === today ? { ...a, status: "Checked Out", checkOutAt: nowTime } : a
        ),
      }));
      get().pushToast("Check-out recorded", "info");
      sync("/api/v1/attendance/check-out", "POST", { staffId });
    },

    requestAttendanceCorrection: (sessionId, note) => {
      if (!note.trim()) return;
      withPersist(set, (s) => ({
        attendance: s.attendance.map((a) => (a.id === sessionId ? { ...a, correctionRequest: note.trim() } : a)),
      }));
      get().pushToast("Correction request logged", "success");
      sync(`/api/v1/attendance/${sessionId}/correction`, "POST", { note: note.trim() });
    },

    issueEquipment: (assetId, staffId, note) => {
      withPersist(set, (s) => ({
        equipment: s.equipment.map((eq) =>
          eq.id === assetId
            ? {
                ...eq,
                assignedToId: staffId,
                history: [{ id: uid("ah"), staffId, action: "Issued", note: note || "Issued to staff.", timestamp: new Date().toISOString() }, ...eq.history],
              }
            : eq
        ),
      }));
      get().pushToast("Equipment issued", "success");
      sync(`/api/v1/equipment/${assetId}/issue`, "POST", { staffId, note });
    },

    returnEquipment: (assetId, condition, note) => {
      withPersist(set, (s) => {
        const asset = s.equipment.find((e) => e.id === assetId);
        const prevStaff = asset?.assignedToId ?? s.currentUserId;
        return {
          equipment: s.equipment.map((eq) =>
            eq.id === assetId
              ? {
                  ...eq,
                  assignedToId: undefined,
                  condition,
                  repairNotes: condition === "Needs Repair" ? note || "Marked for repair" : eq.repairNotes,
                  history: [{ id: uid("ah"), staffId: prevStaff, action: "Returned", note: note || `Returned (${condition}).`, timestamp: new Date().toISOString() }, ...eq.history],
                }
              : eq
          ),
        };
      });
      get().pushToast("Equipment returned to inventory", "info");
      sync(`/api/v1/equipment/${assetId}/return`, "POST", { condition, note });
    },
  };
}
