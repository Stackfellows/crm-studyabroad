export type RoleId =
  | "super_admin"
  | "branch_admin"
  | "owner_admin"
  | "manager"
  | "receptionist"
  | "counsellor"
  | "admissions_officer"
  | "accountant"
  | "hr_ops"
  | "staff"
  | "student";

export interface RoleDefinition {
  id: RoleId;
  label: string;
  description: string;
  landingRoute: string;
  permissions: string[];
}

export const ROLES: Record<RoleId, RoleDefinition> = {
  super_admin: {
    id: "super_admin",
    label: "Super Admin",
    description: "Central multi-branch oversight, branch creation, branch admins, and organization config.",
    landingRoute: "/super-admin",
    permissions: ["all", "super_admin", "branches", "lms_admin", "staff_directory"],
  },
  branch_admin: {
    id: "branch_admin",
    label: "Branch Admin",
    description: "Full branch operations, local users, LMS course assignment, and branch reporting.",
    landingRoute: "/dashboard",
    permissions: ["crm", "admissions", "operations", "finance", "lms_admin", "reports", "staff_directory"],
  },
  owner_admin: {
    id: "owner_admin",
    label: "Owner / Admin",
    description: "Full organization overview, settings, finance, LMS, and operations.",
    landingRoute: "/dashboard",
    permissions: ["all", "staff_directory"],
  },
  manager: {
    id: "manager",
    label: "Manager",
    description: "Team operations, lead assignment, task time-tracking, and reports.",
    landingRoute: "/dashboard",
    permissions: ["crm", "admissions", "operations", "reports", "lms_admin", "staff_directory"],
  },
  receptionist: {
    id: "receptionist",
    label: "Receptionist",
    description: "Walk-in visitor queue, appointments, and front-desk lead capture.",
    landingRoute: "/reception",
    permissions: ["reception", "leads_create", "notifications", "lms_learn", "staff_directory"],
  },
  counsellor: {
    id: "counsellor",
    label: "Counsellor",
    description: "Assigned leads, consultations, student onboarding, and assigned LMS training.",
    landingRoute: "/leads",
    permissions: ["crm", "students", "tasks", "lms_learn", "staff_directory"],
  },
  admissions_officer: {
    id: "admissions_officer",
    label: "Admissions / Visa Officer",
    description: "University applications, document checks, visa cases, and compliance training.",
    landingRoute: "/applications",
    permissions: ["admissions", "students", "tasks", "lms_learn", "staff_directory"],
  },
  accountant: {
    id: "accountant",
    label: "Accountant",
    description: "Fee agreements, installment receipts, expenses, and payroll previews.",
    landingRoute: "/finance/overview",
    permissions: ["finance", "payroll", "reports", "lms_learn", "staff_directory"],
  },
  hr_ops: {
    id: "hr_ops",
    label: "HR / Operations Officer",
    description: "Staff directory, attendance records, equipment register, and LMS onboarding.",
    landingRoute: "/staff",
    permissions: ["operations", "payroll", "reports", "lms_admin", "staff_directory"],
  },
  staff: {
    id: "staff",
    label: "Staff",
    description: "Personal task queue, time tracking, attendance, and assigned LMS courses.",
    landingRoute: "/tasks",
    permissions: ["tasks", "attendance", "lms_learn", "staff_directory"],
  },
  student: {
    id: "student",
    label: "Student",
    description: "Student self-service portal for documents, applications, fees, LMS, and IELTS mock tests.",
    landingRoute: "/student-portal",
    permissions: ["student_portal", "lms_learn"],
  },
};

export const ROLE_LIST = Object.values(ROLES);

export function canAccessAllBranches(roleId: string): boolean {
  return roleId === "super_admin" || roleId === "owner_admin";
}

export function hasAnyPermission(
  roleId: string,
  required: string[],
  customPermissions: string[] = [],
): boolean {
  if (required.length === 0) return true;
  const role = ROLES[roleId as RoleId];
  const merged = new Set([...(role?.permissions ?? []), ...customPermissions]);
  if (merged.has("all")) return true;
  return required.some((perm) => merged.has(perm));
}
