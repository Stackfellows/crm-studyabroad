import type { DemoState } from "@/types/domain";
import { ORG_ID, seedBranches, seedStaff } from "./seed/org-branches";
import {
  seedApplications,
  seedLeads,
  seedStudents,
  seedUniversities,
  seedVisaCases,
} from "./seed/crm-admissions";
import {
  seedActivity,
  seedAttendance,
  seedAutomationLogs,
  seedEquipment,
  seedExpenses,
  seedFeeAgreements,
  seedNotifications,
  seedPayments,
  seedPayroll,
  seedTasks,
  seedTemplates,
  seedVisitors,
} from "./seed/operations-finance";
import { seedLmsCourses, seedLmsProgress } from "./seed/lms";

export function createSeedState(): DemoState {
  return {
    organization: {
      id: ORG_ID,
      name: "EduPath Global Consultancy (Demo)",
      code: "EDUPATH-DEMO",
      timezone: "Europe/London",
      currency: "PKR",
      locale: "en-GB",
      tagline: "Multi-Branch Admissions, Operations & Lightweight LMS",
      featureFlags: {
        whatsappPreview: true,
        aiMockInsights: true,
        receptionQueue: true,
        payrollPreview: true,
      },
    },
    branches: seedBranches,
    activeBranchId: "all",
    currentRoleId: "super_admin",
    currentUserId: "stf-1",
    staff: seedStaff,
    leads: seedLeads,
    students: seedStudents,
    universities: seedUniversities,
    applications: seedApplications,
    visaCases: seedVisaCases,
    tasks: seedTasks,
    visitors: seedVisitors,
    attendance: seedAttendance,
    equipment: seedEquipment,
    feeAgreements: seedFeeAgreements,
    payments: seedPayments,
    expenses: seedExpenses,
    payroll: seedPayroll,
    templates: seedTemplates,
    automationLogs: seedAutomationLogs,
    notifications: seedNotifications,
    activity: seedActivity,
    lmsCourses: seedLmsCourses,
    lmsProgress: seedLmsProgress,
  };
}
