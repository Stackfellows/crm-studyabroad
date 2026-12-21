import type {
  ApplicationStatus,
  Branch,
  DemoState,
  DocumentStatus,
  EquipmentAsset,
  Expense,
  Lead,
  LeadSource,
  LeadStatus,
  LmsCourse,
  LmsQuizQuestion,
  Organization,
  Payment,
  Priority,
  RoleId,
  Task,
  TaskStatus,
  VisaStage,
  VisitorStatus,
} from "@/types/domain";

export const STORAGE_KEY = "edupath_crm_demo_v2";

export interface ToastMessage {
  id: string;
  title: string;
  tone: "success" | "error" | "info";
}

export interface DemoStore extends DemoState {
  hydrated: boolean;
  authenticated: boolean;
  authChecked: boolean;
  canAccessAllBranches: boolean;
  toasts: ToastMessage[];
  hydrate: () => void;
  refreshFromServer: (branchId?: string) => Promise<boolean>;
  loginWithPassword: (email: string, password: string) => Promise<{ ok: boolean; error?: string; landingRoute?: string }>;
  logout: () => Promise<void>;
  pushToast: (title: string, tone?: ToastMessage["tone"]) => void;
  dismissToast: (id: string) => void;
  resetDemo: () => void;
  switchRole: (roleId: RoleId) => void;

  // CRM & Admissions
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
  updateStudentDocStatus: (studentId: string, docId: string, status: DocumentStatus) => void;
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

  // Operations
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
  logTaskTime: (taskId: string, minutes: number) => void;
  toggleTaskTimer: (taskId: string) => void;
  registerVisitor: (input: {
    fullName: string;
    phone: string;
    purpose: string;
    personToMeetId: string;
    appointmentTime?: string;
  }) => void;
  updateVisitorStatus: (visitorId: string, status: VisitorStatus) => void;
  convertVisitorToLead: (visitorId: string) => void;
  checkInStaff: (staffId: string) => void;
  checkOutStaff: (staffId: string) => void;
  requestAttendanceCorrection: (sessionId: string, note: string) => void;
  issueEquipment: (assetId: string, staffId: string, note: string) => void;
  returnEquipment: (assetId: string, condition: EquipmentAsset["condition"], note: string) => void;

  // Finance, Comms, Settings, Branches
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
  logWhatsAppPreview: (input: {
    templateId: string;
    recipientName: string;
    recipientPhone: string;
    renderedMessage: string;
  }) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateOrganization: (patch: Partial<Organization>) => void;
  setActiveBranch: (branchId: string) => void;
  createBranch: (input: {
    name: string;
    code: string;
    city: string;
    country: string;
    adminId: string;
    timezone: string;
    currency: string;
    monthlyTarget: number;
  }) => void;
  updateBranchAdmin: (branchId: string, adminId: string) => void;
  updateBranchStatus: (branchId: string, status: Branch["status"]) => void;

  // LMS
  createLmsCourse: (input: {
    title: string;
    description: string;
    thumbnailLabel: string;
    thumbnailColor: string;
    category: LmsCourse["category"];
    youtubeTitle: string;
    youtubeUrl: string;
    durationMinutes: number;
    pdfTitle: string;
    pdfFileName: string;
  }) => void;
  addLmsVideo: (
    courseId: string,
    title: string,
    youtubeUrl: string,
    durationMinutes: number,
    options?: { fileKey?: string; fileSize?: string }
  ) => void;
  addLmsPdf: (
    courseId: string,
    title: string,
    fileName: string,
    summary: string,
    options?: { fileKey?: string; fileSize?: string }
  ) => void;
  addLmsQuizQuestion: (courseId: string, q: Omit<LmsQuizQuestion, "id">) => void;
  assignLmsCourse: (courseId: string, staffIds: string[], studentIds: string[]) => void;
  markVideoWatched: (courseId: string, videoId: string) => void;
  markPdfOpened: (courseId: string, pdfId: string) => void;
  submitLmsQuiz: (courseId: string, answers: Record<string, number>) => { score: number; total: number };
}

export type SetSlice = (fn: (state: DemoStore) => Partial<DemoStore>) => void;
export type GetSlice = () => DemoStore;

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function withPersist(
  set: SetSlice,
  updater: (state: DemoStore) => Partial<DemoStore>
) {
  set((state) => {
    const patch = updater(state);
    const merged = { ...state, ...patch };
    if (typeof window !== "undefined") {
      try {
        const snapshot: DemoState = {
          organization: merged.organization,
          branches: merged.branches,
          activeBranchId: merged.activeBranchId,
          currentRoleId: merged.currentRoleId,
          currentUserId: merged.currentUserId,
          staff: merged.staff,
          leads: merged.leads,
          students: merged.students,
          universities: merged.universities,
          applications: merged.applications,
          visaCases: merged.visaCases,
          tasks: merged.tasks,
          visitors: merged.visitors,
          attendance: merged.attendance,
          equipment: merged.equipment,
          feeAgreements: merged.feeAgreements,
          payments: merged.payments,
          expenses: merged.expenses,
          payroll: merged.payroll,
          templates: merged.templates,
          automationLogs: merged.automationLogs,
          notifications: merged.notifications,
          activity: merged.activity,
          lmsCourses: merged.lmsCourses,
          lmsProgress: merged.lmsProgress,
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      } catch {
        // Ignore quota errors
      }
    }
    return patch;
  });
}
