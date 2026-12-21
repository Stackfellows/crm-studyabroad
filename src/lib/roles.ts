import type { RoleId } from "@/types/domain";

export interface RoleDefinition {
  id: RoleId;
  label: string;
  description: string;
  landingRoute: string;
  defaultStaffId: string;
  permissions: string[];
}

export const ROLES: Record<RoleId, RoleDefinition> = {
  super_admin: {
    id: "super_admin",
    label: "Super Admin",
    description: "Central multi-branch oversight, branch creation, branch admins, and organization config.",
    landingRoute: "/super-admin",
    defaultStaffId: "stf-1",
    permissions: ["all", "super_admin", "branches", "lms_admin"],
  },
  branch_admin: {
    id: "branch_admin",
    label: "Branch Admin",
    description: "Full branch operations, local users, LMS course assignment, and branch reporting.",
    landingRoute: "/dashboard",
    defaultStaffId: "stf-2",
    permissions: ["crm", "admissions", "operations", "finance", "lms_admin", "reports"],
  },
  owner_admin: {
    id: "owner_admin",
    label: "Owner / Admin",
    description: "Full organization overview, settings, finance, LMS, and operations.",
    landingRoute: "/dashboard",
    defaultStaffId: "stf-1",
    permissions: ["all"],
  },
  manager: {
    id: "manager",
    label: "Manager",
    description: "Team operations, lead assignment, task time-tracking, and reports.",
    landingRoute: "/dashboard",
    defaultStaffId: "stf-2",
    permissions: ["crm", "admissions", "operations", "reports", "communications", "lms_admin"],
  },
  receptionist: {
    id: "receptionist",
    label: "Receptionist",
    description: "Walk-in visitor queue, appointments, and front-desk lead capture.",
    landingRoute: "/reception",
    defaultStaffId: "stf-3",
    permissions: ["reception", "leads_create", "notifications", "lms_learn"],
  },
  counsellor: {
    id: "counsellor",
    label: "Counsellor",
    description: "Assigned leads, consultations, student onboarding, and assigned LMS training.",
    landingRoute: "/leads",
    defaultStaffId: "stf-4",
    permissions: ["crm", "students", "tasks", "communications", "lms_learn"],
  },
  admissions_officer: {
    id: "admissions_officer",
    label: "Admissions / Visa Officer",
    description: "University applications, document checks, visa cases, and compliance training.",
    landingRoute: "/applications",
    defaultStaffId: "stf-5",
    permissions: ["admissions", "students", "tasks", "communications", "lms_learn"],
  },
  accountant: {
    id: "accountant",
    label: "Accountant",
    description: "Fee agreements, installment receipts, expenses, and payroll previews.",
    landingRoute: "/finance/overview",
    defaultStaffId: "stf-6",
    permissions: ["finance", "payroll", "reports", "lms_learn"],
  },
  hr_ops: {
    id: "hr_ops",
    label: "HR / Operations Officer",
    description: "Staff directory, attendance records, equipment register, and LMS onboarding.",
    landingRoute: "/staff",
    defaultStaffId: "stf-7",
    permissions: ["operations", "payroll", "reports", "lms_admin"],
  },
  staff: {
    id: "staff",
    label: "Staff",
    description: "Personal task queue, time tracking, attendance, and assigned LMS courses.",
    landingRoute: "/tasks",
    defaultStaffId: "stf-8",
    permissions: ["tasks", "attendance", "lms_learn"],
  },
  student: {
    id: "student",
    label: "Student",
    description: "Student self-service portal for documents, applications, fees, LMS, and IELTS mock tests.",
    landingRoute: "/student-portal",
    defaultStaffId: "stu-1",
    permissions: ["student_portal", "lms_learn"],
  },
};

export const ROLE_LIST: RoleDefinition[] = Object.values(ROLES);
