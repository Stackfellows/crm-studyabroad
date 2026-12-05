import type {
  ActivityEvent,
  AppNotification,
  Application,
  AttendanceSession,
  AutomationLog,
  DemoState,
  EquipmentAsset,
  Expense,
  FeeAgreement,
  Lead,
  LeadSource,
  LeadStatus,
  MessageTemplate,
  Payment,
  PayrollRow,
  Priority,
  StaffMember,
  Student,
  Task,
  TaskStatus,
  University,
  VisaCase,
  Visitor,
} from "@/types/domain";

const ORG_ID = "org-edupath-demo";

const staff: StaffMember[] = [
  {
    id: "stf-1",
    organizationId: ORG_ID,
    fullName: "Nadia Vance",
    email: "nadia.vance@edupath.demo",
    phone: "+44 20 7946 0101",
    roleId: "owner_admin",
    roleLabel: "Owner / Admin",
    department: "Executive",
    designation: "Managing Director",
    availability: "Available",
    activeWorkload: 6,
    avatarInitials: "NV",
  },
  {
    id: "stf-2",
    organizationId: ORG_ID,
    fullName: "Tariq Al-Mansoor",
    email: "tariq.m@edupath.demo",
    phone: "+44 20 7946 0102",
    roleId: "manager",
    roleLabel: "Manager",
    department: "Operations",
    designation: "Operations Manager",
    availability: "In Meeting",
    activeWorkload: 9,
    avatarInitials: "TA",
  },
  {
    id: "stf-3",
    organizationId: ORG_ID,
    fullName: "Clara Bennett",
    email: "clara.b@edupath.demo",
    phone: "+44 20 7946 0103",
    roleId: "receptionist",
    roleLabel: "Receptionist",
    department: "Front Desk",
    designation: "Client Reception Coordinator",
    availability: "Available",
    activeWorkload: 5,
    avatarInitials: "CB",
  },
  {
    id: "stf-4",
    organizationId: ORG_ID,
    fullName: "Rohan Mehta",
    email: "rohan.m@edupath.demo",
    phone: "+44 20 7946 0104",
    roleId: "counsellor",
    roleLabel: "Counsellor",
    department: "Counselling",
    designation: "Senior Education Counsellor",
    availability: "Available",
    activeWorkload: 14,
    avatarInitials: "RM",
  },
  {
    id: "stf-5",
    organizationId: ORG_ID,
    fullName: "Hannah O'Connor",
    email: "hannah.o@edupath.demo",
    phone: "+44 20 7946 0105",
    roleId: "admissions_officer",
    roleLabel: "Admissions / Visa Officer",
    department: "Admissions & Visa",
    designation: "Lead Admissions & Visa Officer",
    availability: "Busy",
    activeWorkload: 12,
    avatarInitials: "HO",
  },
  {
    id: "stf-6",
    organizationId: ORG_ID,
    fullName: "David Chen",
    email: "david.c@edupath.demo",
    phone: "+44 20 7946 0106",
    roleId: "accountant",
    roleLabel: "Accountant",
    department: "Finance",
    designation: "Finance & Accounts Lead",
    availability: "Available",
    activeWorkload: 7,
    avatarInitials: "DC",
  },
  {
    id: "stf-7",
    organizationId: ORG_ID,
    fullName: "Sana Qureshi",
    email: "sana.q@edupath.demo",
    phone: "+44 20 7946 0107",
    roleId: "hr_ops",
    roleLabel: "HR / Operations Officer",
    department: "People & Assets",
    designation: "HR & Office Operations Officer",
    availability: "Available",
    activeWorkload: 8,
    avatarInitials: "SQ",
  },
  {
    id: "stf-8",
    organizationId: ORG_ID,
    fullName: "Lucas Meyer",
    email: "lucas.m@edupath.demo",
    phone: "+44 20 7946 0108",
    roleId: "staff",
    roleLabel: "Staff",
    department: "Counselling",
    designation: "Junior Case Coordinator",
    availability: "Available",
    activeWorkload: 6,
    avatarInitials: "LM",
  },
];

const leadNames = [
  "Amina Patel",
  "Liam Foster",
  "Zainab Hassan",
  "Noah Takahashi",
  "Elena Rostova",
  "Bilal Siddiqui",
  "Chloe Martin",
  "Arjun Nair",
  "Sofia Morales",
  "Omar Farooq",
  "Grace Kim",
  "Yusuf Ibrahim",
  "Maya Lin",
  "Daniel Brooks",
  "Fatima Zahra",
  "Ethan Clarke",
  "Priya Sharma",
  "Mateo Silva",
  "Hira Malik",
  "Oliver Grant",
  "Noor Al-Hashimi",
  "Samuel Boateng",
  "Ananya Rao",
  "Kieran Walsh",
];

const leadSources: LeadSource[] = ["Website", "Meta Ads", "Google Form", "Walk-in", "Referral"];
const leadStatuses: LeadStatus[] = [
  "New",
  "Contacted",
  "Qualified",
  "Consultation Booked",
  "Documents Pending",
  "Converted",
  "Lost",
];
const countries = ["United Kingdom", "Canada", "Australia", "Germany", "Ireland"];
const studyLevels: Lead["studyLevel"][] = ["Postgraduate", "Undergraduate", "Foundation", "Diploma"];
const priorities: Priority[] = ["High", "Medium", "Urgent", "Low"];
const intakes = ["Sep 2027", "Jan 2027", "May 2027"];

const leads: Lead[] = leadNames.map((name, idx) => {
  const num = idx + 1;
  const source = leadSources[idx % leadSources.length];
  const status = idx < 4 ? "New" : idx >= 18 && idx < 22 ? "Converted" : leadStatuses[idx % leadStatuses.length];
  const assignedToId = idx % 3 === 0 ? "stf-4" : idx % 3 === 1 ? "stf-8" : "stf-2";
  const slug = name.toLowerCase().replace(/[^a-z]+/g, ".");
  return {
    id: `lead-${num}`,
    organizationId: ORG_ID,
    fullName: name,
    phone: `+44 7700 900${String(100 + num).slice(0, 3)}`,
    email: `${slug}@example.demo`,
    source,
    referrerName: source === "Referral" ? `Alumni Partner #${(idx % 4) + 1}` : undefined,
    destinationCountry: countries[idx % countries.length],
    studyLevel: studyLevels[idx % studyLevels.length],
    intake: intakes[idx % intakes.length],
    status,
    priority: priorities[idx % priorities.length],
    assignedToId,
    followUpAt: `2026-12-${String((idx % 12) + 4).padStart(2, "0")}T10:30:00Z`,
    createdAt: `2026-11-${String((idx % 25) + 1).padStart(2, "0")}T09:00:00Z`,
    convertedStudentId: status === "Converted" ? `stu-${(idx % 12) + 1}` : undefined,
    notes: [
      {
        id: `ln-${num}-1`,
        authorId: assignedToId,
        content: `Initial enquiry captured via ${source} for ${countries[idx % countries.length]} (${intakes[idx % intakes.length]}).`,
        createdAt: `2026-11-${String((idx % 25) + 1).padStart(2, "0")}T11:00:00Z`,
      },
    ],
  };
});

const studentNames = [
  "Hira Malik",
  "Oliver Grant",
  "Noor Al-Hashimi",
  "Samuel Boateng",
  "Ananya Rao",
  "Kieran Walsh",
  "Sara Al-Jamil",
  "Vikram Desai",
  "Leila Haddad",
  "Marcus Reid",
  "Zoya Khan",
  "Toby Henderson",
];

const studentStatuses: Student["status"][] = [
  "Active",
  "Offer Received",
  "Visa In Progress",
  "Enrolled",
  "Active",
  "Offer Received",
  "Visa In Progress",
  "Active",
  "Offer Received",
  "Deferred",
  "Active",
  "Enrolled",
];

const students: Student[] = studentNames.map((name, idx) => {
  const num = idx + 1;
  const slug = name.toLowerCase().replace(/[^a-z]+/g, ".");
  const allVerified = idx % 3 === 0;
  return {
    id: `stu-${num}`,
    organizationId: ORG_ID,
    leadId: idx < 4 ? `lead-${19 + idx}` : undefined,
    studentCode: `EDU-2026-${String(100 + num)}`,
    fullName: name,
    phone: `+44 7700 910${String(200 + num).slice(0, 3)}`,
    email: `${slug}@student.demo`,
    destinationCountry: countries[idx % countries.length],
    studyLevel: studyLevels[idx % studyLevels.length],
    academicBackground: idx % 2 === 0 ? "BSc Computer Science · 3.6 GPA" : "A-Levels · AAB · IELTS 7.0",
    counsellorId: idx % 2 === 0 ? "stf-4" : "stf-8",
    officerId: "stf-5",
    status: studentStatuses[idx],
    createdAt: `2026-10-${String(num + 5).padStart(2, "0")}T10:00:00Z`,
    documents: [
      { id: `doc-${num}-1`, name: "Passport Copy", required: true, status: "Verified", updatedAt: "2026-11-18" },
      { id: `doc-${num}-2`, name: "Academic Transcripts", required: true, status: allVerified || idx % 2 === 0 ? "Verified" : "Pending Review", updatedAt: "2026-11-20" },
      { id: `doc-${num}-3`, name: "English Language Test (IELTS/PTE)", required: true, status: allVerified ? "Verified" : "Missing", updatedAt: "2026-11-22" },
      { id: `doc-${num}-4`, name: "Statement of Purpose (SOP)", required: true, status: allVerified ? "Verified" : idx % 2 === 1 ? "Missing" : "Pending Review", updatedAt: "2026-11-24" },
      { id: `doc-${num}-5`, name: "Reference Letters (2x)", required: false, status: allVerified ? "Verified" : "Pending Review", updatedAt: "2026-11-25" },
    ],
  };
});

const universities: University[] = [
  {
    id: "uni-1",
    organizationId: ORG_ID,
    name: "Northbridge Metropolitan University (Demo)",
    country: "United Kingdom",
    city: "Manchester",
    programs: ["MSc Data Science", "BSc Business Analytics", "MBA Global Management"],
    intakeNotes: "Sep & Jan intakes; 14-day demo turnaround on complete files.",
    tuitionRange: "£16,500 – £21,000 / yr",
    partnerTier: "Direct Partner",
  },
  {
    id: "uni-2",
    organizationId: ORG_ID,
    name: "Maple Leaf Institute of Technology (Demo)",
    country: "Canada",
    city: "Toronto",
    programs: ["BEng Software Systems", "Postgrad Diploma Cloud Ops", "MSc AI & Robotics"],
    intakeNotes: "Co-op pathways available; early deposit deadline 45 days before intake.",
    tuitionRange: "CAD 22,000 – 28,500 / yr",
    partnerTier: "Featured Demo",
  },
  {
    id: "uni-3",
    organizationId: ORG_ID,
    name: "Southern Cross Coastal University (Demo)",
    country: "Australia",
    city: "Melbourne",
    programs: ["Master of Information Technology", "Bachelor of Nursing", "Master of Finance"],
    intakeNotes: "GTE/GS statement required prior to CoE issuance.",
    tuitionRange: "AUD 31,000 – 38,000 / yr",
    partnerTier: "Direct Partner",
  },
  {
    id: "uni-4",
    organizationId: ORG_ID,
    name: "Rheinland Technical Hochschule (Demo)",
    country: "Germany",
    city: "Munich",
    programs: ["MSc Automotive Engineering", "BSc Renewable Energy", "MSc Computer Engineering"],
    intakeNotes: "Blocked account proof required for visa stage.",
    tuitionRange: "EUR 1,500 – 6,000 / yr",
    partnerTier: "Standard",
  },
  {
    id: "uni-5",
    organizationId: ORG_ID,
    name: "Emerald Isle University College (Demo)",
    country: "Ireland",
    city: "Dublin",
    programs: ["MSc FinTech", "BSc Pharmaceutical Sciences", "MSc Cybersecurity"],
    intakeNotes: "Sep main intake; 2-year post-study work pathway note.",
    tuitionRange: "EUR 15,800 – 22,000 / yr",
    partnerTier: "Direct Partner",
  },
  {
    id: "uni-6",
    organizationId: ORG_ID,
    name: "Thames Valley Business School (Demo)",
    country: "United Kingdom",
    city: "London",
    programs: ["MSc International Marketing", "BA Accounting & Finance", "LLM Corporate Law"],
    intakeNotes: "CAS interview prep checklist advised for high-priority cases.",
    tuitionRange: "£17,800 – £24,000 / yr",
    partnerTier: "Featured Demo",
  },
  {
    id: "uni-7",
    organizationId: ORG_ID,
    name: "Pacific Rim University (Demo)",
    country: "Canada",
    city: "Vancouver",
    programs: ["BSc Environmental Science", "MSc Supply Chain", "Foundation Engineering"],
    intakeNotes: "PAL/attestation letter tracking required.",
    tuitionRange: "CAD 20,500 – 26,000 / yr",
    partnerTier: "Standard",
  },
  {
    id: "uni-8",
    organizationId: ORG_ID,
    name: "Harbourview University Sydney (Demo)",
    country: "Australia",
    city: "Sydney",
    programs: ["Master of Public Health", "BCom Accounting", "Master of Data Analytics"],
    intakeNotes: "Feb & Jul intakes; certified transcripts mandatory.",
    tuitionRange: "AUD 33,000 – 40,000 / yr",
    partnerTier: "Direct Partner",
  },
];

const appStatuses: Application["status"][] = [
  "Draft",
  "Documents Pending",
  "Ready to Submit",
  "Submitted",
  "Under Review",
  "Conditional Offer",
  "Unconditional Offer",
  "Submitted",
  "Documents Pending",
  "Under Review",
  "Conditional Offer",
  "Unconditional Offer",
  "Rejected",
  "Draft",
];

const applications: Application[] = Array.from({ length: 14 }, (_, idx) => {
  const num = idx + 1;
  const student = students[idx % students.length];
  const uni = universities[idx % universities.length];
  const status = appStatuses[idx];
  const missing =
    status === "Documents Pending" || status === "Draft"
      ? ["English Language Test (IELTS/PTE)", "Statement of Purpose (SOP)"]
      : [];
  return {
    id: `app-${num}`,
    organizationId: ORG_ID,
    studentId: student.id,
    universityId: uni.id,
    programName: uni.programs[idx % uni.programs.length],
    intake: intakes[idx % intakes.length],
    status,
    deadline: `2026-12-${String(10 + (idx % 18)).padStart(2, "0")}`,
    officerId: "stf-5",
    nextAction:
      missing.length > 0
        ? "Collect missing IELTS & SOP before submission"
        : status === "Conditional Offer"
        ? "Fulfill academic condition & pay tuition deposit"
        : "Monitor university portal response",
    missingDocuments: missing,
    updatedAt: `2026-12-0${(idx % 4) + 1}T14:20:00Z`,
  };
});

const visaStages: VisaCase["stage"][] = [
  "Not Started",
  "Documents Pending",
  "Ready",
  "Submitted",
  "Interview",
  "Approved",
];

const visaCases: VisaCase[] = Array.from({ length: 6 }, (_, idx) => {
  const num = idx + 1;
  const app = applications[idx + 2];
  const stu = students.find((s) => s.id === app.studentId) ?? students[idx];
  return {
    id: `visa-${num}`,
    organizationId: ORG_ID,
    studentId: stu.id,
    applicationId: app.id,
    country: stu.destinationCountry,
    stage: visaStages[idx],
    officerId: "stf-5",
    biometricsDate: idx >= 3 ? `2026-12-${12 + idx}` : undefined,
    interviewDate: idx >= 4 ? `2026-12-${16 + idx}` : undefined,
    lastNote: `Stage initialized at ${visaStages[idx]} with financial & CAS/CoE checklist.`,
    updatedAt: "2026-12-04T12:00:00Z",
  };
});

const taskStatuses: TaskStatus[] = ["To Do", "In Progress", "Blocked", "Done"];
const taskTypes: Task["type"][] = ["Follow-up", "Document", "Application", "Visa", "Finance", "Operations"];

const tasks: Task[] = [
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
    title,
    description: `Operational task #${num} for ${taskTypes[idx % taskTypes.length]} workflow.`,
    type: taskTypes[idx % taskTypes.length],
    status,
    priority: priorities[idx % priorities.length],
    assigneeId: staff[(idx % 6) + 2].id,
    createdById: "stf-2",
    dueAt: isOverdue ? `2026-12-0${(idx % 3) + 1}` : `2026-12-${String(10 + (idx % 15)).padStart(2, "0")}`,
    relatedEntityType: idx % 2 === 0 ? "Lead" : "Student",
    relatedEntityId: idx % 2 === 0 ? `lead-${(idx % 12) + 1}` : `stu-${(idx % 12) + 1}`,
    comments: [
      {
        id: `tc-${num}-1`,
        authorId: "stf-2",
        body: "Please update status before end of day.",
        createdAt: "2026-12-03T09:15:00Z",
      },
    ],
    createdAt: "2026-12-01T08:30:00Z",
  };
});

const visitors: Visitor[] = [
  { id: "vis-1", organizationId: ORG_ID, fullName: "Hamza Tariq", phone: "+44 7700 920001", purpose: "UK Postgraduate Consultation", personToMeetId: "stf-4", appointmentTime: "11:30", status: "Waiting", arrivedAt: "2026-12-05T11:15:00Z" },
  { id: "vis-2", organizationId: ORG_ID, fullName: "Meera Krishnan", phone: "+44 7700 920002", purpose: "Document Drop-off (Transcripts)", personToMeetId: "stf-5", appointmentTime: "11:45", status: "Meeting", arrivedAt: "2026-12-05T11:05:00Z" },
  { id: "vis-3", organizationId: ORG_ID, fullName: "Lucas Silva", phone: "+44 7700 920003", purpose: "Canada Study Permit Enquiry", personToMeetId: "stf-4", status: "Waiting", arrivedAt: "2026-12-05T11:25:00Z" },
  { id: "vis-4", organizationId: ORG_ID, fullName: "Aisha Bello", phone: "+44 7700 920004", purpose: "Fee Installment Receipt", personToMeetId: "stf-6", appointmentTime: "10:30", status: "Completed", arrivedAt: "2026-12-05T10:20:00Z", departedAt: "2026-12-05T10:55:00Z" },
  { id: "vis-5", organizationId: ORG_ID, fullName: "Owen Murphy", phone: "+44 7700 920005", purpose: "Walk-in Australia Enquiry", personToMeetId: "stf-8", status: "Completed", arrivedAt: "2026-12-05T09:45:00Z", departedAt: "2026-12-05T10:15:00Z", convertedLeadId: "lead-4" },
  { id: "vis-6", organizationId: ORG_ID, fullName: "Rania Mansour", phone: "+44 7700 920006", purpose: "Visa Interview Prep", personToMeetId: "stf-5", appointmentTime: "14:00", status: "Waiting", arrivedAt: "2026-12-05T11:28:00Z" },
  { id: "vis-7", organizationId: ORG_ID, fullName: "Kenji Sato", phone: "+44 7700 920007", purpose: "Initial Counselling", personToMeetId: "stf-4", appointmentTime: "09:30", status: "Cancelled", arrivedAt: "2026-12-05T09:30:00Z" },
  { id: "vis-8", organizationId: ORG_ID, fullName: "Nadia Kowalski", phone: "+44 7700 920008", purpose: "Ireland Scholarship Query", personToMeetId: "stf-8", status: "Meeting", arrivedAt: "2026-12-05T11:10:00Z" },
];

const attendance: AttendanceSession[] = Array.from({ length: 12 }, (_, idx) => {
  const stf = staff[idx % staff.length];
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

const equipment: EquipmentAsset[] = Array.from({ length: 14 }, (_, idx) => {
  const num = idx + 1;
  const cats: EquipmentAsset["category"][] = ["Laptop", "Monitor", "Phone", "Scanner", "Headset", "Accessory"];
  const cat = cats[idx % cats.length];
  const assigned = idx < 10 ? staff[idx % staff.length].id : undefined;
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
    history: assigned
      ? [
          {
            id: `ah-${num}-1`,
            staffId: assigned,
            action: "Issued",
            note: "Issued for daily consultancy operations.",
            timestamp: "2026-10-15T09:00:00Z",
          },
        ]
      : [],
  };
});

const feeAgreements: FeeAgreement[] = students.map((stu, idx) => {
  const num = idx + 1;
  const total = 1800 + (idx % 3) * 400;
  const inst1Paid = 600;
  const inst2Paid = idx % 2 === 0 ? 600 : 250;
  const inst3Paid = idx % 4 === 0 ? total - 1200 : 0;
  const paid = inst1Paid + inst2Paid + inst3Paid;
  return {
    id: `fee-${num}`,
    organizationId: ORG_ID,
    studentId: stu.id,
    packageName: `${stu.destinationCountry} Full Admissions & Visa Package`,
    totalAmount: total,
    paidAmount: paid,
    currency: "GBP",
    createdAt: "2026-10-20T10:00:00Z",
    installments: [
      { id: `inst-${num}-1`, title: "Registration & Profile Setup", dueDate: "2026-10-25", amount: 600, paidAmount: inst1Paid, status: "Paid" },
      {
        id: `inst-${num}-2`,
        title: "Application Submission",
        dueDate: "2026-11-25",
        amount: 600,
        paidAmount: inst2Paid,
        status: inst2Paid === 600 ? "Paid" : idx % 3 === 0 ? "Overdue" : "Partially Paid",
      },
      {
        id: `inst-${num}-3`,
        title: "Visa Filing & Pre-Departure",
        dueDate: "2026-12-20",
        amount: total - 1200,
        paidAmount: inst3Paid,
        status: inst3Paid === total - 1200 ? "Paid" : idx % 2 === 0 ? "Due" : "Upcoming",
      },
    ],
  };
});

const payments: Payment[] = Array.from({ length: 18 }, (_, idx) => {
  const num = idx + 1;
  const agr = feeAgreements[idx % feeAgreements.length];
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

const expenses: Expense[] = [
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

const payroll: PayrollRow[] = staff.map((stf, idx) => {
  const baseSalary = 2600 + (7 - idx) * 250;
  const allowances = 250 + (idx % 3) * 100;
  const deductions = 180 + (idx % 2) * 50;
  const advance = idx === 3 ? 200 : 0;
  const bonus = idx === 0 || idx === 3 ? 300 : 0;
  const commission = stf.roleId === "counsellor" ? 450 : stf.roleId === "admissions_officer" ? 300 : 0;
  const netPreview = baseSalary + allowances + bonus + commission - deductions - advance;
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
    netPreview,
    status: idx < 3 ? "Approved Preview" : idx < 6 ? "Pending Review" : "Draft Preview",
  };
});

const templates: MessageTemplate[] = [
  {
    id: "tpl-1",
    organizationId: ORG_ID,
    name: "New Enquiry Welcome",
    trigger: "New Enquiry",
    body: "Hi {{name}}, thank you for contacting EduPath Consultancy regarding {{country}} ({{intake}}). Your counsellor {{counsellor}} will reach out shortly.",
  },
  {
    id: "tpl-2",
    organizationId: ORG_ID,
    name: "Consultation Reminder",
    trigger: "Consultation Reminder",
    body: "Hello {{name}}, friendly reminder for your study abroad consultation with {{counsellor}} on {{date}}. Reply if you need to reschedule.",
  },
  {
    id: "tpl-3",
    organizationId: ORG_ID,
    name: "Missing Documents Checklist",
    trigger: "Missing Documents",
    body: "Hi {{name}}, we are preparing your {{country}} application. Please share your pending documents ({{docs}}) so we can meet the upcoming deadline.",
  },
  {
    id: "tpl-4",
    organizationId: ORG_ID,
    name: "Application Status Update",
    trigger: "Application Update",
    body: "Good news {{name}}! Your application for {{program}} at {{university}} is now marked as: {{status}}.",
  },
  {
    id: "tpl-5",
    organizationId: ORG_ID,
    name: "Fee Installment Reminder",
    trigger: "Fee Reminder",
    body: "Hello {{name}}, this is a courtesy reminder for your upcoming fee installment of {{amount}} due on {{date}}. Contact accounts for assistance.",
  },
];

const automationLogs: AutomationLog[] = Array.from({ length: 10 }, (_, idx) => {
  const tpl = templates[idx % templates.length];
  const lead = leads[idx % leads.length];
  return {
    id: `alog-${idx + 1}`,
    organizationId: ORG_ID,
    templateId: tpl.id,
    templateName: tpl.name,
    recipientName: lead.fullName,
    recipientPhone: lead.phone,
    renderedMessage: tpl.body
      .replace("{{name}}", lead.fullName)
      .replace("{{country}}", lead.destinationCountry)
      .replace("{{intake}}", lead.intake)
      .replace("{{counsellor}}", "Rohan Mehta")
      .replace("{{date}}", "2026-12-08")
      .replace("{{docs}}", "IELTS & SOP")
      .replace("{{program}}", "MSc Data Science")
      .replace("{{university}}", "Northbridge Metropolitan University")
      .replace("{{status}}", "Under Review")
      .replace("{{amount}}", "£600"),
    status: "Preview only — Not Sent",
    createdAt: `2026-12-0${(idx % 5) + 1}T10:${String(10 + idx).padStart(2, "0")}:00Z`,
  };
});

const notifications: AppNotification[] = Array.from({ length: 15 }, (_, idx) => {
  const cats: AppNotification["category"][] = ["Lead", "Visitor", "Deadline", "Task", "Finance", "HR"];
  const cat = cats[idx % cats.length];
  return {
    id: `noti-${idx + 1}`,
    organizationId: ORG_ID,
    category: cat,
    title:
      cat === "Visitor"
        ? "Walk-in visitor waiting at Reception"
        : cat === "Deadline"
        ? "Application intake deadline approaching"
        : cat === "Finance"
        ? "Installment due / overdue alert"
        : cat === "Lead"
        ? "New enquiry assigned"
        : cat === "Task"
        ? "Overdue task requires attention"
        : "Attendance correction note",
    message: `Demo alert #${idx + 1} · ${cat} notification for team review.`,
    read: idx >= 6,
    link:
      cat === "Visitor"
        ? "/reception"
        : cat === "Deadline"
        ? "/applications"
        : cat === "Finance"
        ? "/finance/fees"
        : cat === "Lead"
        ? "/leads"
        : cat === "Task"
        ? "/tasks"
        : "/attendance",
    createdAt: `2026-12-05T0${(idx % 9) + 1}:15:00Z`,
  };
});

const activity: ActivityEvent[] = Array.from({ length: 40 }, (_, idx) => {
  const actor = staff[idx % staff.length];
  const actions = [
    "Updated lead follow-up",
    "Verified student document",
    "Moved task status",
    "Recorded demo fee payment",
    "Logged WhatsApp preview",
    "Updated application stage",
    "Checked in at front desk",
    "Reviewed visa checklist",
  ];
  return {
    id: `act-${idx + 1}`,
    organizationId: ORG_ID,
    actorId: actor.id,
    action: actions[idx % actions.length],
    entityType: idx % 2 === 0 ? "Lead" : "Student",
    entityLabel: idx % 2 === 0 ? leads[idx % leads.length].fullName : students[idx % students.length].fullName,
    detail: `Deterministic demo activity log entry #${idx + 1}.`,
    createdAt: `2026-12-0${(idx % 5) + 1}T${String(8 + (idx % 10)).padStart(2, "0")}:00:00Z`,
  };
});

export function createSeedState(): DemoState {
  return {
    organization: {
      id: ORG_ID,
      name: "EduPath Global Consultancy (Demo)",
      code: "EDUPATH-DEMO",
      timezone: "Europe/London",
      currency: "GBP",
      locale: "en-GB",
      tagline: "Admissions, Visa & Operations Workspace",
      featureFlags: {
        whatsappPreview: true,
        aiMockInsights: true,
        receptionQueue: true,
        payrollPreview: true,
      },
    },
    currentRoleId: "owner_admin",
    currentUserId: "stf-1",
    staff,
    leads,
    students,
    universities,
    applications,
    visaCases,
    tasks,
    visitors,
    attendance,
    equipment,
    feeAgreements,
    payments,
    expenses,
    payroll,
    templates,
    automationLogs,
    notifications,
    activity,
  };
}
