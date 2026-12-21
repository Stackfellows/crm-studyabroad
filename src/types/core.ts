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

export interface Branch {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  city: string;
  country: string;
  adminId: string;
  status: "Active" | "Setup" | "Inactive";
  timezone: string;
  currency: string;
  monthlyTarget: number;
  monthlyRevenue: number;
}

export interface Organization {
  id: string;
  name: string;
  code: string;
  timezone: string;
  currency: string;
  locale: string;
  tagline: string;
  featureFlags: {
    whatsappPreview: boolean;
    aiMockInsights: boolean;
    receptionQueue: boolean;
    payrollPreview: boolean;
  };
}

export interface StaffMember {
  id: string;
  organizationId: string;
  branchId: string;
  fullName: string;
  email: string;
  phone: string;
  roleId: RoleId;
  roleLabel: string;
  department: string;
  designation: string;
  availability: "Available" | "In Meeting" | "Busy" | "On Leave";
  activeWorkload: number;
  avatarInitials: string;
  customPermissions?: string[];
  exitChecklistCleared?: boolean;
  exitChecklistNotes?: string | null;
}
