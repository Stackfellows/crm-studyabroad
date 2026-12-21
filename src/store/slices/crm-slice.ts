import { IS_API_MODE, apiJson } from "@/lib/api-client";
import type { Application, ApplicationStatus, Lead } from "@/types/domain";
import { uid, withPersist, type DemoStore, type GetSlice, type SetSlice } from "../types";

export function createCrmSlice(
  set: SetSlice,
  get: GetSlice
): Pick<
  DemoStore,
  | "createLead"
  | "updateLeadStatus"
  | "assignLead"
  | "addLeadNote"
  | "convertLeadToStudent"
  | "updateStudentDocStatus"
  | "createApplication"
  | "transitionApplicationStatus"
  | "transitionVisaStage"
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

      sync("/api/v1/leads", "POST", { ...input, branchId: state.activeBranchId });

      return {
        ok: true,
        leadId: newLead.id,
        duplicateWarning: dup
          ? `Possible duplicate matches existing lead: ${dup.fullName} (${dup.phone})`
          : undefined,
      };
    },

    updateLeadStatus: (leadId, status) => {
      withPersist(set, (s) => ({
        leads: s.leads.map((l) => (l.id === leadId ? { ...l, status } : l)),
      }));
      sync(`/api/v1/leads/${leadId}`, "PATCH", { status });
    },

    assignLead: (leadId, staffId) => {
      withPersist(set, (s) => ({
        leads: s.leads.map((l) => (l.id === leadId ? { ...l, assignedToId: staffId } : l)),
      }));
      sync(`/api/v1/leads/${leadId}`, "PATCH", { assignedToId: staffId });
    },

    addLeadNote: (leadId, content) => {
      if (!content.trim()) return;
      withPersist(set, (s) => ({
        leads: s.leads.map((l) =>
          l.id === leadId
            ? {
                ...l,
                notes: [
                  { id: uid("ln"), authorId: s.currentUserId, content: content.trim(), createdAt: new Date().toISOString() },
                  ...l.notes,
                ],
              }
            : l
        ),
      }));
      sync(`/api/v1/leads/${leadId}/notes`, "POST", { content: content.trim() });
    },

    convertLeadToStudent: (leadId) => {
      const state = get();
      const lead = state.leads.find((l) => l.id === leadId);
      if (!lead) return { ok: false };
      if (lead.convertedStudentId) return { ok: true, studentId: lead.convertedStudentId };

      const studentId = uid("stu");
      const today = new Date().toISOString().slice(0, 10);
      const year = new Date().getUTCFullYear();
      const newStudent = {
        id: studentId,
        organizationId: state.organization.id,
        leadId: lead.id,
        studentCode: `EDU-${year}-${String(101 + state.students.length)}`,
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
          { id: uid("doc"), name: "Passport Copy", required: true, status: "Missing" as const, updatedAt: today },
          { id: uid("doc"), name: "Academic Transcripts", required: true, status: "Missing" as const, updatedAt: today },
          { id: uid("doc"), name: "English Language Test (IELTS/PTE)", required: true, status: "Missing" as const, updatedAt: today },
          { id: uid("doc"), name: "Statement of Purpose (SOP)", required: true, status: "Missing" as const, updatedAt: today },
        ],
      };

      withPersist(set, (s) => ({
        students: [newStudent, ...s.students],
        leads: s.leads.map((l) =>
          l.id === leadId ? { ...l, status: "Converted", convertedStudentId: studentId } : l
        ),
      }));

      get().pushToast(`Converted ${lead.fullName} to Student ${newStudent.studentCode}`, "success");
      sync(`/api/v1/leads/${leadId}/convert`, "POST");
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
        return {
          students: updatedStudents,
          applications: s.applications.map((a) =>
            a.studentId === studentId ? { ...a, missingDocuments: missingNames } : a
          ),
        };
      });
      sync(`/api/v1/students/${studentId}/documents/${docId}`, "PATCH", { status });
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
      withPersist(set, (s) => ({ applications: [newApp, ...s.applications] }));
      get().pushToast("Application created", "success");
      sync("/api/v1/applications", "POST", input);
    },

    transitionApplicationStatus: (appId, nextStatus) => {
      const state = get();
      const app = state.applications.find((a) => a.id === appId);
      if (!app) return { ok: false, error: "Application not found" };
      const gatedStages: ApplicationStatus[] = [
        "Ready to Submit", "Submitted", "Under Review", "Conditional Offer", "Unconditional Offer",
      ];
      if (gatedStages.includes(nextStatus) && app.missingDocuments.length > 0) {
        return {
          ok: false,
          error: `Blocked: Missing required documents (${app.missingDocuments.join(", ")}).`,
        };
      }
      withPersist(set, (s) => ({
        applications: s.applications.map((a) =>
          a.id === appId ? { ...a, status: nextStatus, updatedAt: new Date().toISOString() } : a
        ),
      }));
      sync(`/api/v1/applications/${appId}/status`, "PATCH", { status: nextStatus });
      return { ok: true };
    },

    transitionVisaStage: (visaId, nextStage, note) => {
      if (!note.trim()) return { ok: false, error: "A transition note is required." };
      withPersist(set, (s) => ({
        visaCases: s.visaCases.map((v) =>
          v.id === visaId ? { ...v, stage: nextStage, lastNote: note.trim(), updatedAt: new Date().toISOString() } : v
        ),
      }));
      sync(`/api/v1/visa-cases/${visaId}/stage`, "PATCH", { stage: nextStage, note: note.trim() });
      return { ok: true };
    },
  };
}
