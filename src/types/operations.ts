import type { Priority } from "./crm";

export type TaskStatus = "To Do" | "In Progress" | "Blocked" | "Done";

export interface TaskComment {
  id: string;
  authorId: string;
  body: string;
  createdAt: string;
}

export interface Task {
  id: string;
  organizationId: string;
  branchId: string;
  title: string;
  description: string;
  type: "Follow-up" | "Document" | "Application" | "Visa" | "Finance" | "Operations";
  status: TaskStatus;
  priority: Priority;
  assigneeId: string;
  createdById: string;
  dueAt: string;
  loggedMinutes: number;
  timerRunningSince?: string;
  relatedEntityType?: "Lead" | "Student" | "Application" | "Visitor" | "VisaCase";
  relatedEntityId?: string;
  comments: TaskComment[];
  createdAt: string;
}

export type VisitorStatus = "Waiting" | "Meeting" | "Completed" | "Cancelled";

export interface Visitor {
  id: string;
  organizationId: string;
  fullName: string;
  phone: string;
  purpose: string;
  personToMeetId: string;
  appointmentTime?: string;
  status: VisitorStatus;
  arrivedAt: string;
  departedAt?: string;
  convertedLeadId?: string;
}

export interface AttendanceSession {
  id: string;
  organizationId: string;
  staffId: string;
  date: string;
  status: "Not Checked In" | "Checked In" | "Checked Out";
  checkInAt?: string;
  checkOutAt?: string;
  correctionRequest?: string;
}

export type AssetCondition = "Good" | "Fair" | "Needs Repair";

export interface AssetAssignmentHistory {
  id: string;
  staffId: string;
  action: "Issued" | "Returned" | "Repair Logged";
  note: string;
  timestamp: string;
}

export interface EquipmentAsset {
  id: string;
  organizationId: string;
  name: string;
  category: "Laptop" | "Monitor" | "Phone" | "Scanner" | "Headset" | "Accessory";
  serialNumber: string;
  condition: AssetCondition;
  assignedToId?: string;
  repairNotes?: string;
  history: AssetAssignmentHistory[];
}

export type InstallmentStatus = "Upcoming" | "Due" | "Partially Paid" | "Paid" | "Overdue";

export interface Installment {
  id: string;
  title: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: InstallmentStatus;
}

export interface FeeAgreement {
  id: string;
  organizationId: string;
  studentId: string;
  packageName: string;
  totalAmount: number;
  paidAmount: number;
  currency: string;
  installments: Installment[];
  createdAt: string;
}

export interface Payment {
  id: string;
  organizationId: string;
  studentId: string;
  agreementId: string;
  installmentId: string;
  amount: number;
  method: "Bank Transfer" | "Card" | "Cash" | "Cheque";
  reference: string;
  paidAt: string;
  receivedById: string;
}

export interface Expense {
  id: string;
  organizationId: string;
  title: string;
  category: "Rent & Utilities" | "Marketing" | "Software" | "Travel" | "Office Supplies" | "Payroll";
  amount: number;
  date: string;
  status: "Recorded" | "Approved";
  recordedById: string;
}

export interface PayrollRow {
  id: string;
  organizationId: string;
  staffId: string;
  month: string;
  baseSalary: number;
  allowances: number;
  deductions: number;
  advance: number;
  bonus: number;
  commission: number;
  netPreview: number;
  status: "Draft Preview" | "Pending Review" | "Approved Preview";
}

export interface MessageTemplate {
  id: string;
  organizationId: string;
  name: string;
  trigger:
    | "New Enquiry"
    | "Consultation Reminder"
    | "Missing Documents"
    | "Application Update"
    | "Fee Reminder";
  body: string;
}

export interface AutomationLog {
  id: string;
  organizationId: string;
  templateId: string;
  templateName: string;
  recipientName: string;
  recipientPhone: string;
  renderedMessage: string;
  status: "Preview only — Not Sent";
  createdAt: string;
}

export interface AppNotification {
  id: string;
  organizationId: string;
  category: "Lead" | "Visitor" | "Deadline" | "Task" | "Finance" | "HR";
  title: string;
  message: string;
  read: boolean;
  link?: string;
  createdAt: string;
}

export interface ActivityEvent {
  id: string;
  organizationId: string;
  actorId: string;
  action: string;
  entityType: string;
  entityLabel: string;
  detail: string;
  createdAt: string;
}
