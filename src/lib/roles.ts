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
  owner_admin: {
    id: "owner_admin",
    label: "Owner / Admin",
    description: "Full organization overview, settings, finance, and operations.",
    landingRoute: "/dashboard",
    defaultStaffId: "stf-1",
    permissions: ["all"],
  },
  manager: {
    id: "manager",
    label: "Manager",
    description: "Team operations, lead assignment, task oversight, and reports.",
    landingRoute: "/dashboard",
    defaultStaffId: "stf-2",
    permissions: ["crm", "admissions", "operations", "reports", "communications"],
  },
  receptionist: {
    id: "receptionist",
    label: "Receptionist",
    description: "Walk-in visitor queue, appointments, and front-desk lead capture.",
    landingRoute: "/reception",
    defaultStaffId: "stf-3",
    permissions: ["reception", "leads_create", "notifications"],
  },
  counsellor: {
    id: "counsellor",
    label: "Counsellor",
    description: "Assigned leads, consultations, student onboarding, and follow-ups.",
    landingRoute: "/leads",
    defaultStaffId: "stf-4",
    permissions: ["crm", "students", "tasks", "communications"],
  },
  admissions_officer: {
    id: "admissions_officer",
    label: "Admissions / Visa Officer",
    description: "University applications, document checks, and visa case progression.",
    landingRoute: "/applications",
    defaultStaffId: "stf-5",
    permissions: ["admissions", "students", "tasks", "communications"],
  },
  accountant: {
    id: "accountant",
    label: "Accountant",
    description: "Fee agreements, installment receipts, expenses, and payroll previews.",
    landingRoute: "/finance/overview",
    defaultStaffId: "stf-6",
    permissions: ["finance", "payroll", "reports"],
  },
  hr_ops: {
    id: "hr_ops",
    label: "HR / Operations Officer",
    description: "Staff directory, attendance records, equipment register, and payroll.",
    landingRoute: "/staff",
    defaultStaffId: "stf-7",
    permissions: ["operations", "payroll", "reports"],
  },
  staff: {
    id: "staff",
    label: "Staff",
    description: "Personal task queue, attendance check-in, and assigned records.",
    landingRoute: "/tasks",
    defaultStaffId: "stf-8",
    permissions: ["tasks", "attendance"],
  },
};

export const ROLE_LIST: RoleDefinition[] = Object.values(ROLES);
