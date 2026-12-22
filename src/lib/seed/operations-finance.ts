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
  Priority,
  Task,
  TaskStatus,
  Visitor,
} from "@/types/domain";
import { ORG_ID, seedBranches, seedStaff } from "./org-branches";
import { seedLeads, seedStudents } from "./crm-admissions";

const priorities: Priority[] = ["High", "Medium", "Urgent", "Low"];
const taskStatuses: TaskStatus[] = ["To Do", "In Progress", "Blocked", "Done"];
const taskTypes: Task["type"][] = ["Follow-up", "Document", "Application", "Visa", "Finance", "Operations"];

export const seedTasks: Task[] = [
  "Call Amina Patel for UK intake preferences",
  "Verify IELTS scorecard for Liam Foster",
  "Review SOP draft for Hira Malik",
  "Submit Northbridge MSc Data Science application",
  "Chase tuition deposit receipt for Oliver Grant",
  "Prepare UKVI interview mock session for Samuel Boateng",
  "Follow up on Meta Ads lead batch #14",
  "Audit missing passport scans in Admissions queue",
  "Confirm biometrics slot for Ananya Rao",
  "Send fee installment reminder preview to Noor Al-Hashimi",
  "Check blocked account confirmation for Kieran Walsh",
  "Onboard newly converted walk-in student",
  "Update December intake deadline tracker",
  "Review reception walk-in logs for Tuesday",
  "Inspect scanner #2 repair status",
  "Reconcile November bank transfer receipts",
  "Prepare monthly counsellor conversion summary",
  "Archive withdrawn Sep 2026 enquiries",
].map((title, idx) => {
  const num = idx + 1;
  const isOverdue = idx < 5;
  const status: TaskStatus = idx === 2 || idx === 10 ? "Blocked" : idx >= 14 ? "Done" : taskStatuses[idx % 3];
  return {
    id: `tsk-${num}`,
    organizationId: ORG_ID,
    branchId: seedBranches[idx % seedBranches.length].id,
    title,
    description: `Operational task #${num} for ${taskTypes[idx % taskTypes.length]} workflow.`,
    type: taskTypes[idx % taskTypes.length],
    status,
    priority: priorities[idx % priorities.length],
    assigneeId: seedStaff[(idx % 6) + 2].id,
    createdById: "stf-2",
    dueAt: isOverdue ? `2026-12-0${(idx % 3) + 1}` : `2026-12-${String(10 + (idx % 15)).padStart(2, "0")}`,
    loggedMinutes: 35 + idx * 15,
    relatedEntityType: idx % 2 === 0 ? "Lead" : "Student",
    relatedEntityId: idx % 2 === 0 ? `lead-${(idx % 12) + 1}` : `stu-${(idx % 12) + 1}`,
    comments: [
      { id: `tc-${num}-1`, authorId: "stf-2", body: "Please update status before end of day.", createdAt: "2026-12-03T09:15:00Z" },
    ],
    createdAt: "2026-12-01T08:30:00Z",
  };
});

export const seedVisitors: Visitor[] = [
  { id: "vis-1", organizationId: ORG_ID, fullName: "Hamza Tariq", phone: "+44 7700 920001", purpose: "UK Postgraduate Consultation", personToMeetId: "stf-4", appointmentTime: "11:30", status: "Waiting", arrivedAt: "2026-12-05T11:15:00Z" },
  { id: "vis-2", organizationId: ORG_ID, fullName: "Meera Krishnan", phone: "+44 7700 920002", purpose: "Document Drop-off (Transcripts)", personToMeetId: "stf-5", appointmentTime: "11:45", status: "Meeting", arrivedAt: "2026-12-05T11:05:00Z" },
  { id: "vis-3", organizationId: ORG_ID, fullName: "Lucas Silva", phone: "+44 7700 920003", purpose: "Canada Study Permit Enquiry", personToMeetId: "stf-4", status: "Waiting", arrivedAt: "2026-12-05T11:25:00Z" },
  { id: "vis-4", organizationId: ORG_ID, fullName: "Aisha Bello", phone: "+44 7700 920004", purpose: "Fee Installment Receipt", personToMeetId: "stf-6", appointmentTime: "10:30", status: "Completed", arrivedAt: "2026-12-05T10:20:00Z", departedAt: "2026-12-05T10:55:00Z" },
  { id: "vis-5", organizationId: ORG_ID, fullName: "Owen Murphy", phone: "+44 7700 920005", purpose: "Walk-in Australia Enquiry", personToMeetId: "stf-8", status: "Completed", arrivedAt: "2026-12-05T09:45:00Z", departedAt: "2026-12-05T10:15:00Z", convertedLeadId: "lead-4" },
  { id: "vis-6", organizationId: ORG_ID, fullName: "Rania Mansour", phone: "+44 7700 920006", purpose: "Visa Interview Prep", personToMeetId: "stf-5", appointmentTime: "14:00", status: "Waiting", arrivedAt: "2026-12-05T11:28:00Z" },
  { id: "vis-7", organizationId: ORG_ID, fullName: "Kenji Sato", phone: "+44 7700 920007", purpose: "Initial Counselling", personToMeetId: "stf-4", appointmentTime: "09:30", status: "Cancelled", arrivedAt: "2026-12-05T09:30:00Z" },
  { id: "vis-8", organizationId: ORG_ID, fullName: "Nadia Kowalski", phone: "+44 7700 920008", purpose: "Ireland Scholarship Query", personToMeetId: "stf-8", status: "Meeting", arrivedAt: "2026-12-05T11:10:00Z" },
];

export const seedAttendance: AttendanceSession[] = Array.from({ length: 12 }, (_, idx) => {
  const stf = seedStaff[idx % seedStaff.length];
  const isToday = idx < 8;
  return {
    id: `att-${idx + 1}`,
    organizationId: ORG_ID,
    staffId: stf.id,
    date: isToday ? "2026-12-05" : "2026-12-04",
    status: isToday ? (idx % 3 === 0 ? "Not Checked In" : "Checked In") : "Checked Out",
    checkInAt: isToday && idx % 3 === 0 ? undefined : "09:05",
    checkOutAt: isToday ? undefined : "17:45",
  };
});

export const seedEquipment: EquipmentAsset[] = Array.from({ length: 14 }, (_, idx) => {
  const num = idx + 1;
  const cats: EquipmentAsset["category"][] = ["Laptop", "Monitor", "Phone", "Scanner", "Headset", "Accessory"];
  const cat = cats[idx % cats.length];
  const assigned = idx < 10 ? seedStaff[idx % seedStaff.length].id : undefined;
  const condition: EquipmentAsset["condition"] = idx === 11 ? "Needs Repair" : idx % 4 === 0 ? "Fair" : "Good";
  return {
    id: `eq-${num}`,
    organizationId: ORG_ID,
    name: `${cat} Unit #${num}`,
    category: cat,
    serialNumber: `EP-AST-${202600 + num}`,
    condition,
    assignedToId: assigned,
    repairNotes: condition === "Needs Repair" ? "Paper feed roller replacement requested." : undefined,
    history: assigned ? [{ id: `ah-${num}-1`, staffId: assigned, action: "Issued", note: "Issued for daily consultancy operations.", timestamp: "2026-10-15T09:00:00Z" }] : [],
  };
});

export const seedFeeAgreements: FeeAgreement[] = seedStudents.map((stu, idx) => {
  const num = idx + 1;
  const total = 1800 + (idx % 3) * 400;
  const inst1Paid = 600;
  const inst2Paid = idx % 2 === 0 ? 600 : 250;
  const inst3Paid = idx % 4 === 0 ? total - 1200 : 0;
  return {
    id: `fee-${num}`,
    organizationId: ORG_ID,
    studentId: stu.id,
    packageName: `${stu.destinationCountry} Full Admissions & Visa Package`,
    totalAmount: total,
    paidAmount: inst1Paid + inst2Paid + inst3Paid,
    currency: "PKR",
    createdAt: "2026-10-20T10:00:00Z",
    installments: [
      { id: `inst-${num}-1`, title: "Registration & Profile Setup", dueDate: "2026-10-25", amount: 600, paidAmount: inst1Paid, status: "Paid" },
      { id: `inst-${num}-2`, title: "Application Submission", dueDate: "2026-11-25", amount: 600, paidAmount: inst2Paid, status: inst2Paid === 600 ? "Paid" : idx % 3 === 0 ? "Overdue" : "Partially Paid" },
      { id: `inst-${num}-3`, title: "Visa Filing & Pre-Departure", dueDate: "2026-12-20", amount: total - 1200, paidAmount: inst3Paid, status: inst3Paid === total - 1200 ? "Paid" : idx % 2 === 0 ? "Due" : "Upcoming" },
    ],
  };
});

export const seedPayments: Payment[] = Array.from({ length: 18 }, (_, idx) => {
  const num = idx + 1;
  const agr = seedFeeAgreements[idx % seedFeeAgreements.length];
  const methods: Payment["method"][] = ["Bank Transfer", "Card", "Cash", "Cheque"];
  return {
    id: `pay-${num}`,
    organizationId: ORG_ID,
    studentId: agr.studentId,
    agreementId: agr.id,
    installmentId: agr.installments[idx % 2].id,
    amount: idx % 2 === 0 ? 600 : 250,
    method: methods[idx % methods.length],
    reference: `DEMO-RCPT-${8000 + num}`,
    paidAt: `2026-11-${String((idx % 25) + 1).padStart(2, "0")}T13:10:00Z`,
    receivedById: "stf-6",
  };
});

export const seedExpenses: Expense[] = [
  { id: "exp-1", organizationId: ORG_ID, title: "Office Lease – December (Demo)", category: "Rent & Utilities", amount: 3200, date: "2026-12-01", status: "Approved", recordedById: "stf-6" },
  { id: "exp-2", organizationId: ORG_ID, title: "Meta Lead Generation Campaign", category: "Marketing", amount: 950, date: "2026-12-02", status: "Approved", recordedById: "stf-6" },
  { id: "exp-3", organizationId: ORG_ID, title: "Cloud Productivity Licenses", category: "Software", amount: 420, date: "2026-12-02", status: "Approved", recordedById: "stf-6" },
  { id: "exp-4", organizationId: ORG_ID, title: "Student Fair Booth Materials", category: "Marketing", amount: 680, date: "2026-11-28", status: "Approved", recordedById: "stf-2" },
  { id: "exp-5", organizationId: ORG_ID, title: "Courier & Document Attestation", category: "Office Supplies", amount: 145, date: "2026-11-29", status: "Recorded", recordedById: "stf-3" },
  { id: "exp-6", organizationId: ORG_ID, title: "University Partner Visit Travel", category: "Travel", amount: 530, date: "2026-11-24", status: "Approved", recordedById: "stf-1" },
  { id: "exp-7", organizationId: ORG_ID, title: "Fibre Internet & VoIP Telephony", category: "Rent & Utilities", amount: 210, date: "2026-12-01", status: "Approved", recordedById: "stf-6" },
  { id: "exp-8", organizationId: ORG_ID, title: "Printer Toner & Stationery", category: "Office Supplies", amount: 115, date: "2026-12-03", status: "Recorded", recordedById: "stf-7" },
  { id: "exp-9", organizationId: ORG_ID, title: "Google Search Ads – Winter Intake", category: "Marketing", amount: 780, date: "2026-12-04", status: "Approved", recordedById: "stf-2" },
  { id: "exp-10", organizationId: ORG_ID, title: "E-Signature Platform Subscription", category: "Software", amount: 160, date: "2026-12-04", status: "Approved", recordedById: "stf-6" },
];

export const seedPayroll: PayrollRow[] = seedStaff.map((stf, idx) => {
  const baseSalary = 2600 + (7 - idx) * 250;
  const allowances = 250 + (idx % 3) * 100;
  const deductions = 180 + (idx % 2) * 50;
  const advance = idx === 3 ? 200 : 0;
  const bonus = idx === 0 || idx === 3 ? 300 : 0;
  const commission = stf.roleId === "counsellor" ? 450 : stf.roleId === "admissions_officer" ? 300 : 0;
  return {
    id: `payr-${idx + 1}`,
    organizationId: ORG_ID,
    staffId: stf.id,
    month: "December 2026",
    baseSalary,
    allowances,
    deductions,
    advance,
    bonus,
    commission,
    netPreview: baseSalary + allowances + bonus + commission - deductions - advance,
    status: idx < 3 ? "Approved Preview" : idx < 6 ? "Pending Review" : "Draft Preview",
  };
});

export const seedTemplates: MessageTemplate[] = [
  { id: "tpl-1", organizationId: ORG_ID, name: "New Enquiry Welcome", trigger: "New Enquiry", body: "Hi {{name}}, thank you for contacting EduPath Consultancy regarding {{country}} ({{intake}}). Your counsellor {{counsellor}} will reach out shortly." },
  { id: "tpl-2", organizationId: ORG_ID, name: "Consultation Reminder", trigger: "Consultation Reminder", body: "Hello {{name}}, friendly reminder for your study abroad consultation with {{counsellor}} on {{date}}." },
  { id: "tpl-3", organizationId: ORG_ID, name: "Missing Documents Checklist", trigger: "Missing Documents", body: "Hi {{name}}, please share your pending documents ({{docs}}) for {{country}}." },
  { id: "tpl-4", organizationId: ORG_ID, name: "Application Status Update", trigger: "Application Update", body: "Good news {{name}}! Your application for {{program}} at {{university}} is now: {{status}}." },
  { id: "tpl-5", organizationId: ORG_ID, name: "Fee Installment Reminder", trigger: "Fee Reminder", body: "Hello {{name}}, courtesy reminder for your upcoming fee installment of {{amount}} due on {{date}}." },
];

export const seedAutomationLogs: AutomationLog[] = Array.from({ length: 10 }, (_, idx) => {
  const tpl = seedTemplates[idx % seedTemplates.length];
  const lead = seedLeads[idx % seedLeads.length];
  return {
    id: `alog-${idx + 1}`,
    organizationId: ORG_ID,
    templateId: tpl.id,
    templateName: tpl.name,
    recipientName: lead.fullName,
    recipientPhone: lead.phone,
    renderedMessage: tpl.body.replace("{{name}}", lead.fullName).replace("{{country}}", lead.destinationCountry).replace("{{intake}}", lead.intake).replace("{{counsellor}}", "Rohan Mehta").replace("{{date}}", "2026-12-08").replace("{{docs}}", "IELTS & SOP").replace("{{program}}", "MSc Data Science").replace("{{university}}", "Northbridge Metropolitan University").replace("{{status}}", "Under Review").replace("{{amount}}", "£600"),
    status: "Preview only — Not Sent",
    createdAt: `2026-12-0${(idx % 5) + 1}T10:${String(10 + idx).padStart(2, "0")}:00Z`,
  };
});

export const seedNotifications: AppNotification[] = Array.from({ length: 15 }, (_, idx) => {
  const cats: AppNotification["category"][] = ["Lead", "Visitor", "Deadline", "Task", "Finance", "HR"];
  const cat = cats[idx % cats.length];
  return {
    id: `noti-${idx + 1}`,
    organizationId: ORG_ID,
    category: cat,
    title: cat === "Visitor" ? "Walk-in visitor waiting at Reception" : cat === "Deadline" ? "Application intake deadline approaching" : cat === "Finance" ? "Installment due / overdue alert" : cat === "Lead" ? "New enquiry assigned" : cat === "Task" ? "Overdue task requires attention" : "Attendance correction note",
    message: `Demo alert #${idx + 1} · ${cat} notification for team review.`,
    read: idx >= 6,
    link: cat === "Visitor" ? "/reception" : cat === "Deadline" ? "/applications" : cat === "Finance" ? "/finance/fees" : cat === "Lead" ? "/leads" : cat === "Task" ? "/tasks" : "/attendance",
    createdAt: `2026-12-05T0${(idx % 9) + 1}:15:00Z`,
  };
});

export const seedActivity: ActivityEvent[] = Array.from({ length: 40 }, (_, idx) => {
  const actor = seedStaff[idx % seedStaff.length];
  const actions = ["Updated lead follow-up", "Verified student document", "Moved task status", "Recorded demo fee payment", "Sent student portal invite", "Updated application stage", "Checked in at front desk", "Reviewed visa checklist"];
  return {
    id: `act-${idx + 1}`,
    organizationId: ORG_ID,
    actorId: actor.id,
    action: actions[idx % actions.length],
    entityType: idx % 2 === 0 ? "Lead" : "Student",
    entityLabel: idx % 2 === 0 ? seedLeads[idx % seedLeads.length].fullName : seedStudents[idx % seedStudents.length].fullName,
    detail: `Deterministic demo activity log entry #${idx + 1}.`,
    createdAt: `2026-12-0${(idx % 5) + 1}T${String(8 + (idx % 10)).padStart(2, "0")}:00:00Z`,
  };
});
