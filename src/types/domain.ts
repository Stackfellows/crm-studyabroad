export type RoleId =
  | "owner_admin"
  | "manager"
  | "receptionist"
  | "counsellor"
  | "admissions_officer"
  | "accountant"
  | "hr_ops"
  | "staff";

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
}

export type LeadSource =
  | "Website"
  | "Meta Ads"
  | "Google Form"
  | "Walk-in"
  | "Referral";

export type LeadStatus =
  | "New"
  | "Contacted"
  | "Qualified"
  | "Consultation Booked"
  | "Documents Pending"
  | "Converted"
  | "Lost";

export type Priority = "Low" | "Medium" | "High" | "Urgent";

export interface LeadNote {
  id: string;
  authorId: string;
  content: string;
  createdAt: string;
}

export interface Lead {
  id: string;
  organizationId: string;
  fullName: string;
  phone: string;
  email: string;
  source: LeadSource;
  referrerName?: string;
  destinationCountry: string;
  studyLevel: "Undergraduate" | "Postgraduate" | "Foundation" | "Diploma";
  intake: string;
  status: LeadStatus;
  priority: Priority;
  assignedToId: string;
  followUpAt: string;
  createdAt: string;
  notes: LeadNote[];
  convertedStudentId?: string;
}

export type DocumentStatus = "Missing" | "Pending Review" | "Verified";

export interface StudentDocument {
  id: string;
  name: string;
  required: boolean;
  status: DocumentStatus;
  updatedAt: string;
}

export interface Student {
  id: string;
  organizationId: string;
  leadId?: string;
  studentCode: string;
  fullName: string;
  phone: string;
  email: string;
  destinationCountry: string;
  studyLevel: string;
  academicBackground: string;
  counsellorId: string;
  officerId: string;
  status: "Active" | "Offer Received" | "Visa In Progress" | "Enrolled" | "Deferred";
  documents: StudentDocument[];
  createdAt: string;
}

export interface University {
  id: string;
  organizationId: string;
  name: string;
  country: string;
  city: string;
  programs: string[];
  intakeNotes: string;
  tuitionRange: string;
  partnerTier: "Direct Partner" | "Standard" | "Featured Demo";
}

export type ApplicationStatus =
  | "Draft"
  | "Documents Pending"
  | "Ready to Submit"
  | "Submitted"
  | "Under Review"
  | "Conditional Offer"
  | "Unconditional Offer"
  | "Rejected"
  | "Withdrawn";

export interface Application {
  id: string;
  organizationId: string;
  studentId: string;
  universityId: string;
  programName: string;
  intake: string;
  status: ApplicationStatus;
  deadline: string;
  officerId: string;
  nextAction: string;
  missingDocuments: string[];
  updatedAt: string;
}

export type VisaStage =
  | "Not Started"
  | "Documents Pending"
  | "Ready"
  | "Submitted"
  | "Interview"
  | "Approved"
  | "Refused";

export interface VisaCase {
  id: string;
  organizationId: string;
  studentId: string;
  applicationId: string;
  country: string;
  stage: VisaStage;
  officerId: string;
  biometricsDate?: string;
  interviewDate?: string;
  lastNote: string;
  updatedAt: string;
}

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
  title: string;
  description: string;
  type: "Follow-up" | "Document" | "Application" | "Visa" | "Finance" | "Operations";
  status: TaskStatus;
  priority: Priority;
  assigneeId: string;
  createdById: string;
  dueAt: string;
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
  category: "Rent & Utilities" | "Marketing" | "Software" | "Travel" | "Office Supplies";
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

export interface DemoState {
  organization: Organization;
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
}
