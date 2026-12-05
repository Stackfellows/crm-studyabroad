"use client";

import { create } from "zustand";
import { ROLES } from "@/lib/roles";
import { createSeedState } from "@/lib/seed";
import type {
  Application,
  ApplicationStatus,
  DemoState,
  DocumentStatus,
  EquipmentAsset,
  Expense,
  Lead,
  LeadSource,
  LeadStatus,
  Organization,
  Payment,
  Priority,
  RoleId,
  Task,
  TaskStatus,
  VisaStage,
  VisitorStatus,
} from "@/types/domain";

const STORAGE_KEY = "edupath_crm_demo_v1";

function loadInitialState(): DemoState {
  if (typeof window === "undefined") {
    return createSeedState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as DemoState;
    if (!parsed || !parsed.organization || !Array.isArray(parsed.leads)) {
      return createSeedState();
    }
    return parsed;
  } catch {
    return createSeedState();
  }
}

function saveState(state: DemoState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface ToastMessage {
  id: string;
  title: string;
  tone: "success" | "error" | "info";
}

interface DemoStore extends DemoState {
  hydrated: boolean;
  toasts: ToastMessage[];
  hydrate: () => void;
  pushToast: (title: string, tone?: ToastMessage["tone"]) => void;
  dismissToast: (id: string) => void;
  resetDemo: () => void;
  switchRole: (roleId: RoleId) => void;

  // Leads
  createLead: (input: {
    fullName: string;
    phone: string;
    email: string;
    source: LeadSource;
    referrerName?: string;
    destinationCountry: string;
    studyLevel: Lead["studyLevel"];
    intake: string;
    priority: Priority;
    assignedToId: string;
    followUpAt: string;
  }) => { ok: boolean; duplicateWarning?: string; leadId?: string };
  updateLeadStatus: (leadId: string, status: LeadStatus) => void;
  assignLead: (leadId: string, staffId: string) => void;
  addLeadNote: (leadId: string, content: string) => void;
  convertLeadToStudent: (leadId: string) => { ok: boolean; studentId?: string };

  // Students
  updateStudentDocStatus: (studentId: string, docId: string, status: DocumentStatus) => void;

  // Applications & Visa
  createApplication: (input: {
    studentId: string;
    universityId: string;
    programName: string;
    intake: string;
    deadline: string;
    officerId: string;
    nextAction: string;
  }) => void;
  transitionApplicationStatus: (
    appId: string,
    nextStatus: ApplicationStatus
  ) => { ok: boolean; error?: string };
  transitionVisaStage: (
    visaId: string,
    nextStage: VisaStage,
    note: string
  ) => { ok: boolean; error?: string };

  // Tasks
  createTask: (input: {
    title: string;
    description: string;
    type: Task["type"];
    priority: Priority;
    assigneeId: string;
    dueAt: string;
    relatedEntityType?: Task["relatedEntityType"];
    relatedEntityId?: string;
  }) => void;
  moveTaskStatus: (taskId: string, status: TaskStatus) => void;
  addTaskComment: (taskId: string, body: string) => void;

  // Reception
  registerVisitor: (input: {
    fullName: string;
    phone: string;
    purpose: string;
    personToMeetId: string;
    appointmentTime?: string;
  }) => void;
  updateVisitorStatus: (visitorId: string, status: VisitorStatus) => void;
  convertVisitorToLead: (visitorId: string) => void;

  // Attendance
  checkInStaff: (staffId: string) => void;
  checkOutStaff: (staffId: string) => void;
  requestAttendanceCorrection: (sessionId: string, note: string) => void;

  // Equipment
  issueEquipment: (assetId: string, staffId: string, note: string) => void;
  returnEquipment: (assetId: string, condition: EquipmentAsset["condition"], note: string) => void;

  // Finance & Payroll
  recordPayment: (input: {
    agreementId: string;
    installmentId: string;
    amount: number;
    method: Payment["method"];
  }) => { ok: boolean; error?: string; payment?: Payment };
  createExpense: (input: {
    title: string;
    category: Expense["category"];
    amount: number;
    date: string;
  }) => void;
  approvePayrollRow: (rowId: string) => void;

  // WhatsApp Preview
  logWhatsAppPreview: (input: {
    templateId: string;
    recipientName: string;
    recipientPhone: string;
    renderedMessage: string;
  }) => void;

  // Notifications & Settings
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateOrganization: (patch: Partial<Organization>) => void;
}

function extractDemoState(s: DemoStore): DemoState {
  return {
    organization: s.organization,
    currentRoleId: s.currentRoleId,
    currentUserId: s.currentUserId,
    staff: s.staff,
    leads: s.leads,
    students: s.students,
    universities: s.universities,
    applications: s.applications,
    visaCases: s.visaCases,
    tasks: s.tasks,
    visitors: s.visitors,
    attendance: s.attendance,
    equipment: s.equipment,
    feeAgreements: s.feeAgreements,
    payments: s.payments,
    expenses: s.expenses,
    payroll: s.payroll,
    templates: s.templates,
    automationLogs: s.automationLogs,
    notifications: s.notifications,
    activity: s.activity,
  };
}

function withPersist(
  set: (fn: (state: DemoStore) => Partial<DemoStore>) => void,
  updater: (state: DemoStore) => Partial<DemoStore>
) {
  set((state) => {
    const patch = updater(state);
    const merged = { ...state, ...patch };
    saveState(extractDemoState(merged));
    return patch;
  });
}

export const useDemoStore = create<DemoStore>((set, get) => ({
  ...createSeedState(),
  hydrated: false,
  toasts: [],

  hydrate: () => {
    if (get().hydrated) return;
    const loaded = loadInitialState();
    set({ ...loaded, hydrated: true });
  },

  pushToast: (title, tone = "info") => {
    const id = uid("toast");
    set((s) => ({ toasts: [...s.toasts, { id, title, tone }] }));
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
      }, 3600);
    }
  },

  dismissToast: (id) => {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },

  resetDemo: () => {
    const fresh = createSeedState();
    saveState(fresh);
    set({ ...fresh, hydrated: true });
    get().pushToast("Demo data reset to deterministic baseline.", "info");
  },

  switchRole: (roleId) => {
    const role = ROLES[roleId];
    withPersist(set, (s) => ({
      currentRoleId: roleId,
      currentUserId: role.defaultStaffId,
      activity: [
        {
          id: uid("act"),
          organizationId: s.organization.id,
          actorId: role.defaultStaffId,
          action: "Switched demo role",
          entityType: "Session",
          entityLabel: role.label,
          detail: `Active demo persona changed to ${role.label}.`,
          createdAt: new Date().toISOString(),
        },
        ...s.activity,
      ],
    }));
    get().pushToast(`Switched active role to ${role.label}`, "info");
  },

  createLead: (input) => {
    const state = get();
    const dup = state.leads.find(
      (l) =>
        l.phone.replace(/\s+/g, "") === input.phone.replace(/\s+/g, "") ||
        l.email.toLowerCase() === input.email.toLowerCase()
    );
    const newLead: Lead = {
      id: uid("lead"),
      organizationId: state.organization.id,
      fullName: input.fullName,
      phone: input.phone,
      email: input.email,
      source: input.source,
      referrerName: input.referrerName,
      destinationCountry: input.destinationCountry,
      studyLevel: input.studyLevel,
      intake: input.intake,
      status: "New",
      priority: input.priority,
      assignedToId: input.assignedToId,
      followUpAt: input.followUpAt,
      createdAt: new Date().toISOString(),
      notes: [
        {
          id: uid("ln"),
          authorId: state.currentUserId,
          content: `Lead created from ${input.source}.`,
          createdAt: new Date().toISOString(),
        },
      ],
    };

    withPersist(set, (s) => ({
      leads: [newLead, ...s.leads],
      notifications: [
        {
          id: uid("noti"),
          organizationId: s.organization.id,
          category: "Lead",
          title: `New Lead: ${newLead.fullName}`,
          message: `Assigned to ${s.staff.find((x) => x.id === newLead.assignedToId)?.fullName ?? "Staff"} (${newLead.source}).`,
          read: false,
          link: "/leads",
          createdAt: new Date().toISOString(),
        },
        ...s.notifications,
      ],
      activity: [
        {
          id: uid("act"),
          organizationId: s.organization.id,
          actorId: s.currentUserId,
          action: "Created lead",
          entityType: "Lead",
          entityLabel: newLead.fullName,
          detail: `Source: ${newLead.source} · ${newLead.destinationCountry}`,
          createdAt: new Date().toISOString(),
        },
        ...s.activity,
      ],
    }));

    return {
      ok: true,
      leadId: newLead.id,
      duplicateWarning: dup ? `Possible duplicate matches existing lead: ${dup.fullName} (${dup.phone})` : undefined,
    };
  },

  updateLeadStatus: (leadId, status) => {
    withPersist(set, (s) => ({
      leads: s.leads.map((l) => (l.id === leadId ? { ...l, status } : l)),
      activity: [
        {
          id: uid("act"),
          organizationId: s.organization.id,
          actorId: s.currentUserId,
          action: "Updated lead status",
          entityType: "Lead",
          entityLabel: s.leads.find((l) => l.id === leadId)?.fullName ?? leadId,
          detail: `Status changed to ${status}`,
          createdAt: new Date().toISOString(),
        },
        ...s.activity,
      ],
    }));
  },

  assignLead: (leadId, staffId) => {
    withPersist(set, (s) => ({
      leads: s.leads.map((l) => (l.id === leadId ? { ...l, assignedToId: staffId } : l)),
      activity: [
        {
          id: uid("act"),
          organizationId: s.organization.id,
          actorId: s.currentUserId,
          action: "Assigned lead",
          entityType: "Lead",
          entityLabel: s.leads.find((l) => l.id === leadId)?.fullName ?? leadId,
          detail: `Assigned to ${s.staff.find((st) => st.id === staffId)?.fullName ?? staffId}`,
          createdAt: new Date().toISOString(),
        },
        ...s.activity,
      ],
    }));
  },

  addLeadNote: (leadId, content) => {
    if (!content.trim()) return;
    withPersist(set, (s) => ({
      leads: s.leads.map((l) =>
        l.id === leadId
          ? {
              ...l,
              notes: [
                {
                  id: uid("ln"),
                  authorId: s.currentUserId,
                  content: content.trim(),
                  createdAt: new Date().toISOString(),
                },
                ...l.notes,
              ],
            }
          : l
      ),
    }));
  },

  convertLeadToStudent: (leadId) => {
    const state = get();
    const lead = state.leads.find((l) => l.id === leadId);
    if (!lead) return { ok: false };
    if (lead.convertedStudentId) return { ok: true, studentId: lead.convertedStudentId };

    const studentId = uid("stu");
    const newStudent = {
      id: studentId,
      organizationId: state.organization.id,
      leadId: lead.id,
      studentCode: `EDU-2026-${String(100 + state.students.length + 1)}`,
      fullName: lead.fullName,
      phone: lead.phone,
      email: lead.email,
      destinationCountry: lead.destinationCountry,
      studyLevel: lead.studyLevel,
      academicBackground: "Converted from CRM Lead · Pending academic review",
      counsellorId: lead.assignedToId,
      officerId: "stf-5",
      status: "Active" as const,
      createdAt: new Date().toISOString(),
      documents: [
        { id: uid("doc"), name: "Passport Copy", required: true, status: "Missing" as const, updatedAt: "2026-12-05" },
        { id: uid("doc"), name: "Academic Transcripts", required: true, status: "Missing" as const, updatedAt: "2026-12-05" },
        { id: uid("doc"), name: "English Language Test (IELTS/PTE)", required: true, status: "Missing" as const, updatedAt: "2026-12-05" },
        { id: uid("doc"), name: "Statement of Purpose (SOP)", required: true, status: "Missing" as const, updatedAt: "2026-12-05" },
      ],
    };

    withPersist(set, (s) => ({
      students: [newStudent, ...s.students],
      leads: s.leads.map((l) =>
        l.id === leadId ? { ...l, status: "Converted", convertedStudentId: studentId } : l
      ),
      activity: [
        {
          id: uid("act"),
          organizationId: s.organization.id,
          actorId: s.currentUserId,
          action: "Converted lead to student",
          entityType: "Student",
          entityLabel: newStudent.fullName,
          detail: `Created ${newStudent.studentCode} from Lead ${lead.id}`,
          createdAt: new Date().toISOString(),
        },
        ...s.activity,
      ],
    }));

    get().pushToast(`Converted ${lead.fullName} to Student ${newStudent.studentCode}`, "success");
    return { ok: true, studentId };
  },

  updateStudentDocStatus: (studentId, docId, status) => {
    withPersist(set, (s) => {
      const updatedStudents = s.students.map((stu) =>
        stu.id === studentId
          ? {
              ...stu,
              documents: stu.documents.map((d) =>
                d.id === docId ? { ...d, status, updatedAt: new Date().toISOString().slice(0, 10) } : d
              ),
            }
          : stu
      );
      const stu = updatedStudents.find((x) => x.id === studentId);
      const missingNames = stu
        ? stu.documents.filter((d) => d.required && d.status !== "Verified").map((d) => d.name)
        : [];
      const updatedApps = s.applications.map((a) =>
        a.studentId === studentId ? { ...a, missingDocuments: missingNames } : a
      );
      return { students: updatedStudents, applications: updatedApps };
    });
  },

  createApplication: (input) => {
    const state = get();
    const stu = state.students.find((s) => s.id === input.studentId);
    const missing = stu
      ? stu.documents.filter((d) => d.required && d.status !== "Verified").map((d) => d.name)
      : [];
    const newApp: Application = {
      id: uid("app"),
      organizationId: state.organization.id,
      studentId: input.studentId,
      universityId: input.universityId,
      programName: input.programName,
      intake: input.intake,
      status: missing.length > 0 ? "Documents Pending" : "Draft",
      deadline: input.deadline,
      officerId: input.officerId,
      nextAction: input.nextAction,
      missingDocuments: missing,
      updatedAt: new Date().toISOString(),
    };
    withPersist(set, (s) => ({
      applications: [newApp, ...s.applications],
      activity: [
        {
          id: uid("act"),
          organizationId: s.organization.id,
          actorId: s.currentUserId,
          action: "Created application",
          entityType: "Application",
          entityLabel: `${stu?.fullName ?? "Student"} · ${input.programName}`,
          detail: `Intake ${input.intake} · Deadline ${input.deadline}`,
          createdAt: new Date().toISOString(),
        },
        ...s.activity,
      ],
    }));
    get().pushToast("Application created", "success");
  },

  transitionApplicationStatus: (appId, nextStatus) => {
    const state = get();
    const app = state.applications.find((a) => a.id === appId);
    if (!app) return { ok: false, error: "Application not found" };
    const gatedStages: ApplicationStatus[] = [
      "Ready to Submit",
      "Submitted",
      "Under Review",
      "Conditional Offer",
      "Unconditional Offer",
    ];
    if (gatedStages.includes(nextStatus) && app.missingDocuments.length > 0) {
      return {
        ok: false,
        error: `Blocked: Missing required documents (${app.missingDocuments.join(", ")}). Verify them on the Student profile first.`,
      };
    }

    withPersist(set, (s) => ({
      applications: s.applications.map((a) =>
        a.id === appId ? { ...a, status: nextStatus, updatedAt: new Date().toISOString() } : a
      ),
      activity: [
        {
          id: uid("act"),
          organizationId: s.organization.id,
          actorId: s.currentUserId,
          action: "Transitioned application",
          entityType: "Application",
          entityLabel: app.programName,
          detail: `Moved from ${app.status} to ${nextStatus}`,
          createdAt: new Date().toISOString(),
        },
        ...s.activity,
      ],
    }));
    return { ok: true };
  },

  transitionVisaStage: (visaId, nextStage, note) => {
    if (!note.trim()) {
      return { ok: false, error: "A transition note is required for visa audit history." };
    }
    const state = get();
    const vc = state.visaCases.find((v) => v.id === visaId);
    if (!vc) return { ok: false, error: "Visa case not found." };

    withPersist(set, (s) => ({
      visaCases: s.visaCases.map((v) =>
        v.id === visaId
          ? { ...v, stage: nextStage, lastNote: note.trim(), updatedAt: new Date().toISOString() }
          : v
      ),
      activity: [
        {
          id: uid("act"),
          organizationId: s.organization.id,
          actorId: s.currentUserId,
          action: "Updated visa stage",
          entityType: "VisaCase",
          entityLabel: `${vc.country} (${vc.id})`,
          detail: `${vc.stage} -> ${nextStage}: ${note.trim()}`,
          createdAt: new Date().toISOString(),
        },
        ...s.activity,
      ],
    }));
    return { ok: true };
  },

  createTask: (input) => {
    const state = get();
    const task: Task = {
      id: uid("tsk"),
      organizationId: state.organization.id,
      title: input.title,
      description: input.description,
      type: input.type,
      status: "To Do",
      priority: input.priority,
      assigneeId: input.assigneeId,
      createdById: state.currentUserId,
      dueAt: input.dueAt,
      relatedEntityType: input.relatedEntityType,
      relatedEntityId: input.relatedEntityId,
      comments: [],
      createdAt: new Date().toISOString(),
    };
    withPersist(set, (s) => ({
      tasks: [task, ...s.tasks],
      activity: [
        {
          id: uid("act"),
          organizationId: s.organization.id,
          actorId: s.currentUserId,
          action: "Created task",
          entityType: "Task",
          entityLabel: task.title,
          detail: `Due ${task.dueAt} · Priority ${task.priority}`,
          createdAt: new Date().toISOString(),
        },
        ...s.activity,
      ],
    }));
    get().pushToast("Task created", "success");
  },

  moveTaskStatus: (taskId, status) => {
    withPersist(set, (s) => ({
      tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
    }));
  },

  addTaskComment: (taskId, body) => {
    if (!body.trim()) return;
    withPersist(set, (s) => ({
      tasks: s.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              comments: [
                ...t.comments,
                {
                  id: uid("tc"),
                  authorId: s.currentUserId,
                  body: body.trim(),
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : t
      ),
    }));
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
      activity: [
        {
          id: uid("act"),
          organizationId: s.organization.id,
          actorId: s.currentUserId,
          action: "Registered walk-in visitor",
          entityType: "Visitor",
          entityLabel: visitor.fullName,
          detail: `To meet ${staffName}`,
          createdAt: new Date().toISOString(),
        },
        ...s.activity,
      ],
    }));
    get().pushToast(`Visitor ${visitor.fullName} registered & ${staffName} notified`, "success");
  },

  updateVisitorStatus: (visitorId, status) => {
    withPersist(set, (s) => ({
      visitors: s.visitors.map((v) =>
        v.id === visitorId
          ? {
              ...v,
              status,
              departedAt: status === "Completed" || status === "Cancelled" ? new Date().toISOString() : v.departedAt,
            }
          : v
      ),
    }));
  },

  convertVisitorToLead: (visitorId) => {
    const state = get();
    const vis = state.visitors.find((v) => v.id === visitorId);
    if (!vis || vis.convertedLeadId) return;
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
      followUpAt: "2026-12-06T11:00:00Z",
    });
    if (res.leadId) {
      withPersist(set, (s) => ({
        visitors: s.visitors.map((v) => (v.id === visitorId ? { ...v, convertedLeadId: res.leadId } : v)),
      }));
      get().pushToast(`Converted visitor ${vis.fullName} to Walk-in Lead`, "success");
    }
  },

  checkInStaff: (staffId) => {
    const nowTime = new Date().toTimeString().slice(0, 5);
    withPersist(set, (s) => {
      const existing = s.attendance.find((a) => a.staffId === staffId && a.date === "2026-12-05");
      if (existing) {
        return {
          attendance: s.attendance.map((a) =>
            a.id === existing.id ? { ...a, status: "Checked In", checkInAt: a.checkInAt ?? nowTime } : a
          ),
        };
      }
      return {
        attendance: [
          {
            id: uid("att"),
            organizationId: s.organization.id,
            staffId,
            date: "2026-12-05",
            status: "Checked In",
            checkInAt: nowTime,
          },
          ...s.attendance,
        ],
      };
    });
    get().pushToast("Explicit demo check-in recorded", "success");
  },

  checkOutStaff: (staffId) => {
    const nowTime = new Date().toTimeString().slice(0, 5);
    withPersist(set, (s) => ({
      attendance: s.attendance.map((a) =>
        a.staffId === staffId && a.date === "2026-12-05"
          ? { ...a, status: "Checked Out", checkOutAt: nowTime }
          : a
      ),
    }));
    get().pushToast("Explicit demo check-out recorded", "info");
  },

  requestAttendanceCorrection: (sessionId, note) => {
    if (!note.trim()) return;
    withPersist(set, (s) => ({
      attendance: s.attendance.map((a) =>
        a.id === sessionId ? { ...a, correctionRequest: note.trim() } : a
      ),
    }));
    get().pushToast("Correction request logged", "success");
  },

  issueEquipment: (assetId, staffId, note) => {
    withPersist(set, (s) => ({
      equipment: s.equipment.map((eq) =>
        eq.id === assetId
          ? {
              ...eq,
              assignedToId: staffId,
              history: [
                {
                  id: uid("ah"),
                  staffId,
                  action: "Issued",
                  note: note || "Issued to staff member.",
                  timestamp: new Date().toISOString(),
                },
                ...eq.history,
              ],
            }
          : eq
      ),
    }));
    get().pushToast("Equipment issued", "success");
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
                repairNotes: condition === "Needs Repair" ? note || "Marked for repair on return" : eq.repairNotes,
                history: [
                  {
                    id: uid("ah"),
                    staffId: prevStaff,
                    action: "Returned",
                    note: note || `Returned in ${condition} condition.`,
                    timestamp: new Date().toISOString(),
                  },
                  ...eq.history,
                ],
              }
            : eq
        ),
      };
    });
    get().pushToast("Equipment returned to inventory", "info");
  },

  recordPayment: (input) => {
    const state = get();
    const agr = state.feeAgreements.find((a) => a.id === input.agreementId);
    if (!agr) return { ok: false, error: "Fee agreement not found." };
    const inst = agr.installments.find((i) => i.id === input.installmentId);
    if (!inst) return { ok: false, error: "Installment not found." };
    const remaining = inst.amount - inst.paidAmount;
    if (input.amount <= 0) return { ok: false, error: "Amount must be greater than 0." };
    if (input.amount > remaining) {
      return {
        ok: false,
        error: `Overpayment blocked: remaining balance on this installment is ${agr.currency} ${remaining}.`,
      };
    }

    const payment: Payment = {
      id: uid("pay"),
      organizationId: state.organization.id,
      studentId: agr.studentId,
      agreementId: agr.id,
      installmentId: inst.id,
      amount: input.amount,
      method: input.method,
      reference: `DEMO-RCPT-${Math.floor(10000 + Math.random() * 89999)}`,
      paidAt: new Date().toISOString(),
      receivedById: state.currentUserId,
    };

    withPersist(set, (s) => ({
      payments: [payment, ...s.payments],
      feeAgreements: s.feeAgreements.map((f) => {
        if (f.id !== agr.id) return f;
        const nextInstallments = f.installments.map((item) => {
          if (item.id !== inst.id) return item;
          const nextPaid = item.paidAmount + input.amount;
          return {
            ...item,
            paidAmount: nextPaid,
            status: nextPaid >= item.amount ? ("Paid" as const) : ("Partially Paid" as const),
          };
        });
        return {
          ...f,
          paidAmount: f.paidAmount + input.amount,
          installments: nextInstallments,
        };
      }),
      activity: [
        {
          id: uid("act"),
          organizationId: s.organization.id,
          actorId: s.currentUserId,
          action: "Recorded demo payment",
          entityType: "Payment",
          entityLabel: payment.reference,
          detail: `${agr.currency} ${input.amount} via ${input.method}`,
          createdAt: new Date().toISOString(),
        },
        ...s.activity,
      ],
    }));

    return { ok: true, payment };
  },

  createExpense: (input) => {
    const state = get();
    const exp: Expense = {
      id: uid("exp"),
      organizationId: state.organization.id,
      title: input.title,
      category: input.category,
      amount: input.amount,
      date: input.date,
      status: "Recorded",
      recordedById: state.currentUserId,
    };
    withPersist(set, (s) => ({ expenses: [exp, ...s.expenses] }));
    get().pushToast("Expense recorded", "success");
  },

  approvePayrollRow: (rowId) => {
    withPersist(set, (s) => ({
      payroll: s.payroll.map((p) => (p.id === rowId ? { ...p, status: "Approved Preview" } : p)),
    }));
    get().pushToast("Payroll row marked Approved Preview", "success");
  },

  logWhatsAppPreview: (input) => {
    withPersist(set, (s) => ({
      automationLogs: [
        {
          id: uid("alog"),
          organizationId: s.organization.id,
          templateId: input.templateId,
          templateName: s.templates.find((t) => t.id === input.templateId)?.name ?? "Template",
          recipientName: input.recipientName,
          recipientPhone: input.recipientPhone,
          renderedMessage: input.renderedMessage,
          status: "Preview only — Not Sent",
          createdAt: new Date().toISOString(),
        },
        ...s.automationLogs,
      ],
    }));
    get().pushToast("WhatsApp preview logged (Not Sent)", "info");
  },

  markNotificationRead: (id) => {
    withPersist(set, (s) => ({
      notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  },

  markAllNotificationsRead: () => {
    withPersist(set, (s) => ({
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    }));
  },

  updateOrganization: (patch) => {
    withPersist(set, (s) => ({
      organization: { ...s.organization, ...patch },
    }));
    get().pushToast("Organization settings updated", "success");
  },
}));
