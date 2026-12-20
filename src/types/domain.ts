export * from "./core";
export * from "./crm";
export * from "./operations";
export * from "./lms";

import type { Branch, Organization, RoleId, StaffMember } from "./core";
import type { Application, Lead, Student, University, VisaCase } from "./crm";
import type { LmsCourse, LmsProgress } from "./lms";
import type {
  ActivityEvent,
  AppNotification,
  AttendanceSession,
  AutomationLog,
  EquipmentAsset,
  Expense,
  FeeAgreement,
  MessageTemplate,
  Payment,
  PayrollRow,
  Task,
  Visitor,
} from "./operations";

export interface DemoState {
  organization: Organization;
  branches: Branch[];
  activeBranchId: string;
  currentRoleId: RoleId;
  currentUserId: string;
  staff: StaffMember[];
  leads: Lead[];
  students: Student[];
  universities: University[];
  applications: Application[];
  visaCases: VisaCase[];
  tasks: Task[];
  visitors: Visitor[];
  attendance: AttendanceSession[];
  equipment: EquipmentAsset[];
  feeAgreements: FeeAgreement[];
  payments: Payment[];
  expenses: Expense[];
  payroll: PayrollRow[];
  templates: MessageTemplate[];
  automationLogs: AutomationLog[];
  notifications: AppNotification[];
  activity: ActivityEvent[];
  lmsCourses: LmsCourse[];
  lmsProgress: LmsProgress[];
}
