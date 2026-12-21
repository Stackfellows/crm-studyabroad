import "dotenv/config";
import { randomBytes, scryptSync } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const ORG_ID = "org-edupath-demo";
export const DEMO_PASSWORD = "Password123!";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function isoDayOffset(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function isoDateTimeOffset(days: number, hour = 10): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hour, 0, 0, 0);
  return d.toISOString();
}

export async function seedDatabase(client: PrismaClient = prisma) {
  const today = isoDayOffset(0);
  const yesterday = isoDayOffset(-1);
  const passwordHash = hashPassword(DEMO_PASSWORD);

  await client.organization.upsert({
    where: { id: ORG_ID },
    update: {},
    create: {
      id: ORG_ID,
      name: "EduPath Global Consultancy",
      code: "EDUPATH-GLB",
      timezone: "Europe/London",
      currency: "PKR",
      locale: "en-GB",
      tagline: "International Student Admissions & Visa Management",
      whatsappPreview: false,
      aiMockInsights: true,
      receptionQueue: true,
      payrollPreview: true,
    },
  });

  const branches = [
    { id: "br-london", organizationId: ORG_ID, name: "London HQ (Main Campus)", code: "LDN-01", city: "London", country: "United Kingdom", adminId: "stf-1", status: "Active", timezone: "Europe/London", currency: "PKR", monthlyTarget: 28000, monthlyRevenue: 24600 },
    { id: "br-manchester", organizationId: ORG_ID, name: "Manchester North Hub", code: "MCR-02", city: "Manchester", country: "United Kingdom", adminId: "stf-2", status: "Active", timezone: "Europe/London", currency: "PKR", monthlyTarget: 18000, monthlyRevenue: 16200 },
    { id: "br-lahore", organizationId: ORG_ID, name: "Lahore Gulberg Office", code: "LHE-03", city: "Lahore", country: "Pakistan", adminId: "stf-4", status: "Active", timezone: "Asia/Karachi", currency: "PKR", monthlyTarget: 22000, monthlyRevenue: 19400 },
    { id: "br-dubai", organizationId: ORG_ID, name: "Dubai Knowledge Park", code: "DXB-04", city: "Dubai", country: "UAE", adminId: "stf-5", status: "Setup", timezone: "Asia/Dubai", currency: "PKR", monthlyTarget: 15000, monthlyRevenue: 8900 },
  ];

  for (const b of branches) {
    await client.branch.upsert({ where: { id: b.id }, update: {}, create: b });
  }

  const staff = [
    { id: "stf-1", branchId: "br-london", fullName: "Nadia Vance", email: "nadia.vance@edupath.demo", phone: "+44 20 7946 0101", roleId: "super_admin", roleLabel: "Super Admin", department: "Executive", designation: "Managing Director", availability: "Available", activeWorkload: 6, avatarInitials: "NV" },
    { id: "stf-2", branchId: "br-manchester", fullName: "Tariq Al-Mansoor", email: "tariq.m@edupath.demo", phone: "+44 20 7946 0102", roleId: "branch_admin", roleLabel: "Branch Admin", department: "Operations", designation: "Branch Operations Manager", availability: "In Meeting", activeWorkload: 9, avatarInitials: "TA" },
    { id: "stf-3", branchId: "br-london", fullName: "Clara Bennett", email: "clara.b@edupath.demo", phone: "+44 20 7946 0103", roleId: "receptionist", roleLabel: "Receptionist", department: "Front Desk", designation: "Client Reception Coordinator", availability: "Available", activeWorkload: 5, avatarInitials: "CB" },
    { id: "stf-4", branchId: "br-lahore", fullName: "Rohan Mehta", email: "rohan.m@edupath.demo", phone: "+44 20 7946 0104", roleId: "counsellor", roleLabel: "Counsellor", department: "Counselling", designation: "Senior Education Counsellor", availability: "Available", activeWorkload: 14, avatarInitials: "RM" },
    { id: "stf-5", branchId: "br-dubai", fullName: "Hannah O'Connor", email: "hannah.o@edupath.demo", phone: "+44 20 7946 0105", roleId: "admissions_officer", roleLabel: "Admissions / Visa Officer", department: "Admissions & Visa", designation: "Lead Admissions & Visa Officer", availability: "Busy", activeWorkload: 12, avatarInitials: "HO" },
    { id: "stf-6", branchId: "br-london", fullName: "David Chen", email: "david.c@edupath.demo", phone: "+44 20 7946 0106", roleId: "accountant", roleLabel: "Accountant", department: "Finance", designation: "Finance & Accounts Lead", availability: "Available", activeWorkload: 7, avatarInitials: "DC" },
    { id: "stf-7", branchId: "br-manchester", fullName: "Sana Qureshi", email: "sana.q@edupath.demo", phone: "+44 20 7946 0107", roleId: "hr_ops", roleLabel: "HR / Operations Officer", department: "People & Assets", designation: "HR & Office Operations Officer", availability: "Available", activeWorkload: 8, avatarInitials: "SQ" },
    { id: "stf-8", branchId: "br-lahore", fullName: "Lucas Meyer", email: "lucas.m@edupath.demo", phone: "+44 20 7946 0108", roleId: "staff", roleLabel: "Staff", department: "Counselling", designation: "Junior Case Coordinator", availability: "Available", activeWorkload: 6, avatarInitials: "LM" },
  ];

  const staffBranchMap = new Map(staff.map((s) => [s.id, s.branchId]));

  for (const s of staff) {
    await client.staffMember.upsert({
      where: { id: s.id },
      update: {},
      create: { ...s, organizationId: ORG_ID, passwordHash },
    });
  }

  const countries = ["United Kingdom", "Canada", "Australia", "Germany", "Ireland"];
  const studyLevels = ["Postgraduate", "Undergraduate", "Foundation", "Diploma"];
  const priorities = ["High", "Medium", "Urgent", "Low"];
  const intakes = ["Sep 2027", "Jan 2027", "May 2027"];

  const leadNames = [
    "Amina Patel", "Liam Foster", "Zainab Hassan", "Noah Takahashi",
    "Elena Rostova", "Bilal Siddiqui", "Chloe Martin", "Arjun Nair",
    "Sofia Morales", "Omar Farooq", "Grace Kim", "Yusuf Ibrahim",
    "Maya Lin", "Daniel Brooks", "Fatima Zahra", "Ethan Clarke",
    "Priya Sharma", "Mateo Silva", "Hira Malik", "Oliver Grant",
    "Noor Al-Hashimi", "Samuel Boateng", "Ananya Rao", "Kieran Walsh",
  ];
  const leadSources = ["Website", "Meta Ads", "Google Form", "Walk-in", "Referral"];
  const leadStatuses = ["New", "Contacted", "Qualified", "Consultation Booked", "Documents Pending", "Converted", "Lost"];

  for (let idx = 0; idx < leadNames.length; idx++) {
    const num = idx + 1;
    const name = leadNames[idx];
    const source = leadSources[idx % leadSources.length];
    const status = idx < 4 ? "New" : idx >= 18 && idx < 22 ? "Converted" : leadStatuses[idx % leadStatuses.length];
    const assignedToId = idx % 3 === 0 ? "stf-4" : idx % 3 === 1 ? "stf-8" : "stf-2";
    const branchId = branches[idx % branches.length].id;
    const slug = name.toLowerCase().replace(/[^a-z]+/g, ".");
    await client.lead.upsert({
      where: { id: `lead-${num}` },
      update: {},
      create: {
        id: `lead-${num}`,
        organizationId: ORG_ID,
        branchId,
        fullName: name,
        phone: `+44 7700 900${String(100 + num).slice(0, 3)}`,
        email: `${slug}@example.demo`,
        source,
        referrerName: source === "Referral" ? `Alumni Partner #${(idx % 4) + 1}` : null,
        destinationCountry: countries[idx % countries.length],
        studyLevel: studyLevels[idx % studyLevels.length],
        intake: intakes[idx % intakes.length],
        status,
        priority: priorities[idx % priorities.length],
        assignedToId,
        followUpAt: isoDateTimeOffset((idx % 12) - 2, 10),
        convertedStudentId: status === "Converted" ? `stu-${(idx % 12) + 1}` : null,
        createdAt: new Date(isoDateTimeOffset(-(idx % 20) - 2, 9)),
        notes: {
          create: [
            {
              id: `ln-${num}-1`,
              authorId: assignedToId,
              content: `Initial enquiry captured via ${source} for ${countries[idx % countries.length]} (${intakes[idx % intakes.length]}).`,
            },
          ],
        },
      },
    });
  }

  const studentNames = [
    "Hira Malik", "Oliver Grant", "Noor Al-Hashimi", "Samuel Boateng",
    "Ananya Rao", "Kieran Walsh", "Sara Al-Jamil", "Vikram Desai",
    "Leila Haddad", "Marcus Reid", "Zoya Khan", "Toby Henderson",
  ];
  const studentStatuses = [
    "Active", "Offer Received", "Visa In Progress", "Enrolled", "Active", "Offer Received",
    "Visa In Progress", "Active", "Offer Received", "Deferred", "Active", "Enrolled",
  ];

  const studentIds: { id: string; branchId: string; destinationCountry: string }[] = [];
  for (let idx = 0; idx < studentNames.length; idx++) {
    const num = idx + 1;
    const name = studentNames[idx];
    const slug = name.toLowerCase().replace(/[^a-z]+/g, ".");
    const allVerified = idx % 3 === 0;
    const branchId = branches[idx % branches.length].id;
    const destinationCountry = countries[idx % countries.length];
    studentIds.push({ id: `stu-${num}`, branchId, destinationCountry });
    await client.student.upsert({
      where: { id: `stu-${num}` },
      update: {},
      create: {
        id: `stu-${num}`,
        organizationId: ORG_ID,
        branchId,
        leadId: idx < 4 ? `lead-${19 + idx}` : null,
        studentCode: `EDU-2026-${100 + num}`,
        fullName: name,
        phone: `+44 7700 910${String(200 + num).slice(0, 3)}`,
        email: `${slug}@student.demo`,
        destinationCountry,
        studyLevel: studyLevels[idx % studyLevels.length],
        academicBackground: idx % 2 === 0 ? "BSc Computer Science · 3.6 GPA" : "A-Levels · AAB · IELTS 7.0",
        counsellorId: idx % 2 === 0 ? "stf-4" : "stf-8",
        officerId: "stf-5",
        status: studentStatuses[idx],
        documents: {
          create: [
            { id: `doc-${num}-1`, name: "Passport Copy", required: true, status: "Verified", updatedAt: isoDayOffset(-15) },
            { id: `doc-${num}-2`, name: "Academic Transcripts", required: true, status: allVerified || idx % 2 === 0 ? "Verified" : "Pending Review", updatedAt: isoDayOffset(-12) },
            { id: `doc-${num}-3`, name: "English Language Test (IELTS/PTE)", required: true, status: allVerified ? "Verified" : "Missing", updatedAt: isoDayOffset(-10) },
            { id: `doc-${num}-4`, name: "Statement of Purpose (SOP)", required: true, status: allVerified ? "Verified" : idx % 2 === 1 ? "Missing" : "Pending Review", updatedAt: isoDayOffset(-8) },
            { id: `doc-${num}-5`, name: "Reference Letters (2x)", required: false, status: allVerified ? "Verified" : "Pending Review", updatedAt: isoDayOffset(-6) },
          ],
        },
      },
    });
  }

  const universities = [
    { id: "uni-1", name: "Northbridge Metropolitan University", country: "United Kingdom", city: "Manchester", programs: ["MSc Data Science", "BSc Business Analytics", "MBA Global Management"], intakeNotes: "Sep & Jan intakes; 14-day turnaround.", tuitionRange: "£16,500 – £21,000 / yr", partnerTier: "Direct Partner" },
    { id: "uni-2", name: "Maple Leaf Institute of Technology", country: "Canada", city: "Toronto", programs: ["BEng Software Systems", "Postgrad Diploma Cloud Ops", "MSc AI & Robotics"], intakeNotes: "Co-op pathways available.", tuitionRange: "CAD 22,000 – 28,500 / yr", partnerTier: "Featured Demo" },
    { id: "uni-3", name: "Southern Cross Coastal University", country: "Australia", city: "Melbourne", programs: ["Master of Information Technology", "Bachelor of Nursing", "Master of Finance"], intakeNotes: "GTE/GS statement required prior to CoE.", tuitionRange: "AUD 31,000 – 38,000 / yr", partnerTier: "Direct Partner" },
    { id: "uni-4", name: "Rheinland Technical Hochschule", country: "Germany", city: "Munich", programs: ["MSc Automotive Engineering", "BSc Renewable Energy", "MSc Computer Engineering"], intakeNotes: "Blocked account proof required for visa stage.", tuitionRange: "EUR 1,500 – 6,000 / yr", partnerTier: "Standard" },
    { id: "uni-5", name: "Emerald Isle University College", country: "Ireland", city: "Dublin", programs: ["MSc FinTech", "BSc Pharmaceutical Sciences", "MSc Cybersecurity"], intakeNotes: "Sep main intake; 2-year post-study work pathway.", tuitionRange: "EUR 15,800 – 22,000 / yr", partnerTier: "Direct Partner" },
    { id: "uni-6", name: "Thames Valley Business School", country: "United Kingdom", city: "London", programs: ["MSc International Marketing", "BA Accounting & Finance", "LLM Corporate Law"], intakeNotes: "CAS interview prep checklist advised.", tuitionRange: "£17,800 – £24,000 / yr", partnerTier: "Featured Demo" },
    { id: "uni-7", name: "Pacific Rim University", country: "Canada", city: "Vancouver", programs: ["BSc Environmental Science", "MSc Supply Chain", "Foundation Engineering"], intakeNotes: "PAL/attestation letter tracking required.", tuitionRange: "CAD 20,500 – 26,000 / yr", partnerTier: "Standard" },
    { id: "uni-8", name: "Harbourview University Sydney", country: "Australia", city: "Sydney", programs: ["Master of Public Health", "BCom Accounting", "Master of Data Analytics"], intakeNotes: "Feb & Jul intakes; certified transcripts mandatory.", tuitionRange: "AUD 33,000 – 40,000 / yr", partnerTier: "Direct Partner" },
  ];

  for (const u of universities) {
    await client.university.upsert({
      where: { id: u.id },
      update: {},
      create: { ...u, organizationId: ORG_ID },
    });
  }

  const appStatuses = [
    "Draft", "Documents Pending", "Ready to Submit", "Submitted", "Under Review",
    "Conditional Offer", "Unconditional Offer", "Submitted", "Documents Pending",
    "Under Review", "Conditional Offer", "Unconditional Offer", "Rejected", "Draft",
  ];

  for (let idx = 0; idx < 14; idx++) {
    const num = idx + 1;
    const stu = studentIds[idx % studentIds.length];
    const uni = universities[idx % universities.length];
    const status = appStatuses[idx];
    const missing =
      status === "Documents Pending" || status === "Draft"
        ? ["English Language Test (IELTS/PTE)", "Statement of Purpose (SOP)"]
        : [];
    await client.application.upsert({
      where: { id: `app-${num}` },
      update: {},
      create: {
        id: `app-${num}`,
        organizationId: ORG_ID,
        branchId: stu.branchId,
        studentId: stu.id,
        universityId: uni.id,
        programName: uni.programs[idx % uni.programs.length],
        intake: intakes[idx % intakes.length],
        status,
        deadline: isoDayOffset(5 + (idx % 18)),
        officerId: "stf-5",
        nextAction:
          missing.length > 0
            ? "Collect missing IELTS & SOP before submission"
            : status === "Conditional Offer"
            ? "Fulfill academic condition & pay tuition deposit"
            : "Monitor university portal response",
        missingDocuments: missing,
      },
    });
  }

  const visaStages = ["Not Started", "Documents Pending", "Ready", "Submitted", "Interview", "Approved"];
  for (let idx = 0; idx < 6; idx++) {
    const num = idx + 1;
    const appIdx = idx + 2;
    const stu = studentIds[appIdx % studentIds.length];
    await client.visaCase.upsert({
      where: { id: `visa-${num}` },
      update: {},
      create: {
        id: `visa-${num}`,
        organizationId: ORG_ID,
        branchId: stu.branchId,
        studentId: stu.id,
        applicationId: `app-${appIdx + 1}`,
        country: stu.destinationCountry,
        stage: visaStages[idx],
        officerId: "stf-5",
        biometricsDate: idx >= 3 ? isoDayOffset(7 + idx) : null,
        interviewDate: idx >= 4 ? isoDayOffset(12 + idx) : null,
        lastNote: `Stage initialized at ${visaStages[idx]} with financial & CAS/CoE checklist.`,
      },
    });
  }

  const taskTitles = [
    "Call Amina Patel for UK intake preferences",
    "Verify IELTS scorecard for Liam Foster",
    "Review SOP draft for Hira Malik",
    "Submit Northbridge MSc Data Science application",
    "Chase tuition deposit receipt for Oliver Grant",
    "Prepare UKVI interview mock session for Samuel Boateng",
    "Follow up on Meta Ads lead batch #14",
    "Audit missing passport scans in Admissions queue",
    "Confirm biometrics slot for Ananya Rao",
    "Send fee installment reminder to Noor Al-Hashimi",
    "Check blocked account confirmation for Kieran Walsh",
    "Onboard newly converted walk-in student",
    "Update intake deadline tracker",
    "Review reception walk-in logs for Tuesday",
    "Inspect scanner #2 repair status",
    "Reconcile bank transfer receipts",
    "Prepare monthly counsellor conversion summary",
    "Archive withdrawn Sep 2026 enquiries",
  ];
  const taskTypes = ["Follow-up", "Document", "Application", "Visa", "Finance", "Operations"];
  const taskStatuses = ["To Do", "In Progress", "Blocked", "Done"];

  for (let idx = 0; idx < taskTitles.length; idx++) {
    const num = idx + 1;
    const isOverdue = idx < 5;
    const status = idx === 2 || idx === 10 ? "Blocked" : idx >= 14 ? "Done" : taskStatuses[idx % 3];
    await client.task.upsert({
      where: { id: `tsk-${num}` },
      update: {},
      create: {
        id: `tsk-${num}`,
        organizationId: ORG_ID,
        branchId: branches[idx % branches.length].id,
        title: taskTitles[idx],
        description: `Operational task #${num} for ${taskTypes[idx % taskTypes.length]} workflow.`,
        type: taskTypes[idx % taskTypes.length],
        status,
        priority: priorities[idx % priorities.length],
        assigneeId: staff[(idx % 6) + 2].id,
        createdById: "stf-2",
        dueAt: isOverdue ? isoDayOffset(-(idx % 3) - 1) : isoDayOffset(5 + (idx % 15)),
        loggedMinutes: 35 + idx * 15,
        relatedEntityType: idx % 2 === 0 ? "Lead" : "Student",
        relatedEntityId: idx % 2 === 0 ? `lead-${(idx % 12) + 1}` : `stu-${(idx % 12) + 1}`,
        comments: {
          create: [{ id: `tc-${num}-1`, authorId: "stf-2", body: "Please update status before end of day." }],
        },
      },
    });
  }

  const visitors = [
    { id: "vis-1", fullName: "Hamza Tariq", phone: "+44 7700 920001", purpose: "UK Postgraduate Consultation", personToMeetId: "stf-4", appointmentTime: "11:30", status: "Waiting" },
    { id: "vis-2", fullName: "Meera Krishnan", phone: "+44 7700 920002", purpose: "Document Drop-off (Transcripts)", personToMeetId: "stf-5", appointmentTime: "11:45", status: "Meeting" },
    { id: "vis-3", fullName: "Lucas Silva", phone: "+44 7700 920003", purpose: "Canada Study Permit Enquiry", personToMeetId: "stf-4", status: "Waiting" },
    { id: "vis-4", fullName: "Aisha Bello", phone: "+44 7700 920004", purpose: "Fee Installment Receipt", personToMeetId: "stf-6", appointmentTime: "10:30", status: "Completed" },
    { id: "vis-5", fullName: "Owen Murphy", phone: "+44 7700 920005", purpose: "Walk-in Australia Enquiry", personToMeetId: "stf-8", status: "Completed", convertedLeadId: "lead-4" },
    { id: "vis-6", fullName: "Rania Mansour", phone: "+44 7700 920006", purpose: "Visa Interview Prep", personToMeetId: "stf-5", appointmentTime: "14:00", status: "Waiting" },
    { id: "vis-7", fullName: "Kenji Sato", phone: "+44 7700 920007", purpose: "Initial Counselling", personToMeetId: "stf-4", appointmentTime: "09:30", status: "Cancelled" },
    { id: "vis-8", fullName: "Nadia Kowalski", phone: "+44 7700 920008", purpose: "Ireland Scholarship Query", personToMeetId: "stf-8", status: "Meeting" },
  ];
  for (const v of visitors) {
    await client.visitor.upsert({
      where: { id: v.id },
      update: {},
      create: {
        ...v,
        organizationId: ORG_ID,
        branchId: staffBranchMap.get(v.personToMeetId) ?? "br-london",
        departedAt: v.status === "Completed" ? new Date() : null,
      },
    });
  }

  for (let idx = 0; idx < 12; idx++) {
    const stf = staff[idx % staff.length];
    const isToday = idx < 8;
    await client.attendanceSession.upsert({
      where: { staffId_date: { staffId: stf.id, date: isToday ? today : yesterday } },
      update: {},
      create: {
        id: `att-${idx + 1}`,
        organizationId: ORG_ID,
        branchId: stf.branchId,
        staffId: stf.id,
        date: isToday ? today : yesterday,
        status: isToday ? (idx % 3 === 0 ? "Not Checked In" : "Checked In") : "Checked Out",
        checkInAt: isToday && idx % 3 === 0 ? null : "09:05",
        checkOutAt: isToday ? null : "17:45",
      },
    });
  }

  const eqCats = ["Laptop", "Monitor", "Phone", "Scanner", "Headset", "Accessory"];
  for (let idx = 0; idx < 14; idx++) {
    const num = idx + 1;
    const cat = eqCats[idx % eqCats.length];
    const assigned = idx < 10 ? staff[idx % staff.length].id : null;
    const condition = idx === 11 ? "Needs Repair" : idx % 4 === 0 ? "Fair" : "Good";
    const branchId = assigned ? (staffBranchMap.get(assigned) ?? "br-london") : branches[idx % branches.length].id;
    await client.equipmentAsset.upsert({
      where: { id: `eq-${num}` },
      update: {},
      create: {
        id: `eq-${num}`,
        organizationId: ORG_ID,
        branchId,
        name: `${cat} Unit #${num}`,
        category: cat,
        serialNumber: `EP-AST-${202600 + num}`,
        condition,
        assignedToId: assigned,
        repairNotes: condition === "Needs Repair" ? "Paper feed roller replacement requested." : null,
        history: assigned
          ? { create: [{ id: `ah-${num}-1`, staffId: assigned, action: "Issued", note: "Issued for daily consultancy operations." }] }
          : undefined,
      },
    });
  }

  const agreements: { id: string; studentId: string; branchId: string; inst1: string; inst2: string }[] = [];
  for (let idx = 0; idx < studentIds.length; idx++) {
    const num = idx + 1;
    const stu = studentIds[idx];
    const total = 1800 + (idx % 3) * 400;
    const inst1Paid = 600;
    const inst2Paid = idx % 2 === 0 ? 600 : 250;
    const inst3Paid = idx % 4 === 0 ? total - 1200 : 0;
    const inst1 = `inst-${num}-1`;
    const inst2 = `inst-${num}-2`;
    agreements.push({ id: `fee-${num}`, studentId: stu.id, branchId: stu.branchId, inst1, inst2 });
    await client.feeAgreement.upsert({
      where: { id: `fee-${num}` },
      update: {},
      create: {
        id: `fee-${num}`,
        organizationId: ORG_ID,
        branchId: stu.branchId,
        studentId: stu.id,
        packageName: `${stu.destinationCountry} Full Admissions & Visa Package`,
        totalAmount: total,
        paidAmount: inst1Paid + inst2Paid + inst3Paid,
        currency: "PKR",
        installments: {
          create: [
            { id: inst1, title: "Registration & Profile Setup", dueDate: isoDayOffset(-40), amount: 600, paidAmount: inst1Paid, status: "Paid" },
            { id: inst2, title: "Application Submission", dueDate: isoDayOffset(idx % 3 === 0 ? -10 : -5), amount: 600, paidAmount: inst2Paid, status: inst2Paid === 600 ? "Paid" : idx % 3 === 0 ? "Overdue" : "Partially Paid" },
            { id: `inst-${num}-3`, title: "Visa Filing & Pre-Departure", dueDate: isoDayOffset(15), amount: total - 1200, paidAmount: inst3Paid, status: inst3Paid === total - 1200 ? "Paid" : idx % 2 === 0 ? "Due" : "Upcoming" },
          ],
        },
      },
    });
  }

  const methods = ["Bank Transfer", "Card", "Cash", "Cheque"];
  for (let idx = 0; idx < 18; idx++) {
    const num = idx + 1;
    const agr = agreements[idx % agreements.length];
    await client.payment.upsert({
      where: { id: `pay-${num}` },
      update: {},
      create: {
        id: `pay-${num}`,
        organizationId: ORG_ID,
        branchId: agr.branchId,
        studentId: agr.studentId,
        agreementId: agr.id,
        installmentId: idx % 2 === 0 ? agr.inst1 : agr.inst2,
        amount: idx % 2 === 0 ? 600 : 250,
        method: methods[idx % methods.length],
        reference: `RCPT-2026-${8000 + num}`,
        receivedById: "stf-6",
      },
    });
  }

  const expenses = [
    { id: "exp-1", title: "Office Lease – December", category: "Rent & Utilities", amount: 3200, date: isoDayOffset(-18), status: "Approved", recordedById: "stf-6" },
    { id: "exp-2", title: "Meta Lead Generation Campaign", category: "Marketing", amount: 950, date: isoDayOffset(-15), status: "Approved", recordedById: "stf-6" },
    { id: "exp-3", title: "Cloud Productivity Licenses", category: "Software", amount: 420, date: isoDayOffset(-12), status: "Approved", recordedById: "stf-6" },
    { id: "exp-4", title: "Student Fair Booth Materials", category: "Marketing", amount: 680, date: isoDayOffset(-10), status: "Approved", recordedById: "stf-2" },
    { id: "exp-5", title: "Courier & Document Attestation", category: "Office Supplies", amount: 145, date: isoDayOffset(-8), status: "Recorded", recordedById: "stf-3" },
    { id: "exp-6", title: "University Partner Visit Travel", category: "Travel", amount: 530, date: isoDayOffset(-6), status: "Approved", recordedById: "stf-1" },
    { id: "exp-7", title: "Fibre Internet & VoIP Telephony", category: "Rent & Utilities", amount: 210, date: isoDayOffset(-5), status: "Approved", recordedById: "stf-6" },
    { id: "exp-8", title: "Printer Toner & Stationery", category: "Office Supplies", amount: 115, date: isoDayOffset(-4), status: "Recorded", recordedById: "stf-7" },
    { id: "exp-9", title: "Google Search Ads – Winter Intake", category: "Marketing", amount: 780, date: isoDayOffset(-2), status: "Approved", recordedById: "stf-2" },
    { id: "exp-10", title: "E-Signature Platform Subscription", category: "Software", amount: 160, date: isoDayOffset(-1), status: "Approved", recordedById: "stf-6" },
  ];
  for (const e of expenses) {
    await client.expense.upsert({
      where: { id: e.id },
      update: {},
      create: { ...e, organizationId: ORG_ID, branchId: staffBranchMap.get(e.recordedById) ?? "br-london" },
    });
  }

  for (let idx = 0; idx < staff.length; idx++) {
    const stf = staff[idx];
    const baseSalary = 2600 + (7 - idx) * 250;
    const allowances = 250 + (idx % 3) * 100;
    const deductions = 180 + (idx % 2) * 50;
    const advance = idx === 3 ? 200 : 0;
    const bonus = idx === 0 || idx === 3 ? 300 : 0;
    const commission = stf.roleId === "counsellor" ? 450 : stf.roleId === "admissions_officer" ? 300 : 0;
    await client.payrollRow.upsert({
      where: { id: `payr-${idx + 1}` },
      update: {},
      create: {
        id: `payr-${idx + 1}`,
        organizationId: ORG_ID,
        branchId: stf.branchId,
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
      },
    });
  }

  const notiCats = ["Lead", "Visitor", "Deadline", "Task", "Finance", "HR"];
  for (let idx = 0; idx < 15; idx++) {
    const cat = notiCats[idx % notiCats.length];
    await client.appNotification.upsert({
      where: { id: `noti-${idx + 1}` },
      update: {},
      create: {
        id: `noti-${idx + 1}`,
        organizationId: ORG_ID,
        category: cat,
        title: cat === "Visitor" ? "Walk-in visitor waiting at Reception" : cat === "Deadline" ? "Application intake deadline approaching" : cat === "Finance" ? "Installment due / overdue alert" : cat === "Lead" ? "New enquiry assigned" : cat === "Task" ? "Overdue task requires attention" : "Attendance correction note",
        message: `Alert #${idx + 1} · ${cat} notification for team review.`,
        read: idx >= 6,
        link: cat === "Visitor" ? "/reception" : cat === "Deadline" ? "/applications" : cat === "Finance" ? "/finance/fees" : cat === "Lead" ? "/leads" : cat === "Task" ? "/tasks" : "/attendance",
      },
    });
  }

  const actions = ["Updated lead follow-up", "Verified student document", "Moved task status", "Recorded fee payment", "Updated application stage", "Checked in at front desk", "Reviewed visa checklist", "Assigned lead"];
  for (let idx = 0; idx < 25; idx++) {
    const actor = staff[idx % staff.length];
    await client.activityEvent.upsert({
      where: { id: `act-${idx + 1}` },
      update: {},
      create: {
        id: `act-${idx + 1}`,
        organizationId: ORG_ID,
        actorId: actor.id,
        action: actions[idx % actions.length],
        entityType: idx % 2 === 0 ? "Lead" : "Student",
        entityLabel: idx % 2 === 0 ? leadNames[idx % leadNames.length] : studentNames[idx % studentNames.length],
        detail: `Seeded activity event #${idx + 1}.`,
      },
    });
  }

  // LMS Courses
  const courses = [
    {
      id: "crs-1",
      branchId: "br-london",
      title: "UK Student Visa & CAS Interview Mastery",
      description: "Essential recorded training for counsellors and students covering UKVI credibility interviews, financial evidence, and CAS verification.",
      thumbnailLabel: "UKVI & CAS",
      thumbnailColor: "from-[#6258D9] to-[#4338CA]",
      category: "Visa & Compliance",
      instructorId: "stf-5",
      assignedStaffIds: ["stf-1", "stf-2", "stf-4", "stf-8"],
      assignedStudentIds: ["stu-1", "stu-2", "stu-3"],
      videos: [
        { id: "vid-1", title: "UK Student Visa Credibility Interview Walkthrough", youtubeUrl: "https://www.youtube.com/watch?v=M7lc1UVf-VE", durationMinutes: 14 },
        { id: "vid-2", title: "28-Day Bank Statement & CAS Checklist Explained", youtubeUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ", durationMinutes: 11 },
      ],
      pdfs: [
        { id: "pdf-1", title: "UKVI Credibility Interview Prep Handbook (2026)", fileName: "UKVI_Interview_Handbook_2026.pdf", fileSize: "1.8 MB", summary: "Common interview questions, university course rationale templates, and financial rule reminders." },
        { id: "pdf-2", title: "CAS Document Verification Checklist", fileName: "CAS_Checklist_v3.pdf", fileSize: "640 KB", summary: "Step-by-step pre-CAS audit checklist for admissions officers." },
      ],
      quiz: [
        { id: "q-1", type: "MCQ", question: "How many consecutive days must maintenance funds typically be held before UK Student Visa application?", options: ["7 days", "14 days", "28 days", "60 days"], correctIndex: 2 },
        { id: "q-2", type: "TrueFalse", question: "A student can submit a UKVI application before receiving their CAS reference number.", options: ["True", "False"], correctIndex: 1 },
      ],
    },
    {
      id: "crs-2",
      branchId: "br-lahore",
      title: "Consultancy CRM & Lead Qualification Playbook",
      description: "Staff onboarding module on handling Meta/Google Form enquiries, duplicate checks, follow-up cadence, and student conversion.",
      thumbnailLabel: "CRM PLAYBOOK",
      thumbnailColor: "from-[#168B79] to-[#0F766E]",
      category: "CRM Operations",
      instructorId: "stf-2",
      assignedStaffIds: ["stf-1", "stf-3", "stf-4", "stf-8"],
      assignedStudentIds: [],
      videos: [
        { id: "vid-3", title: "Qualifying Study Abroad Leads in 10 Minutes", youtubeUrl: "https://www.youtube.com/watch?v=ysz5S6PUM-U", durationMinutes: 12 },
      ],
      pdfs: [
        { id: "pdf-3", title: "Counsellor First-Call Script & SOP Guide", fileName: "Counsellor_Call_Script.pdf", fileSize: "920 KB", summary: "Discovery questions for budget, English proficiency, and target intake." },
      ],
      quiz: [
        { id: "q-3", type: "TrueFalse", question: "Walk-in visitors at Reception should be converted into CRM leads for follow-up tracking.", options: ["True", "False"], correctIndex: 0 },
        { id: "q-4", type: "MCQ", question: "Which stage blocks an application from moving to 'Ready to Submit'?", options: ["Optional reference letter", "Missing required documents", "University tier", "Intake month"], correctIndex: 1 },
      ],
    },
    {
      id: "crs-3",
      branchId: "br-manchester",
      title: "IELTS & Statement of Purpose (SOP) Student Orientation",
      description: "Recorded orientation for prospective students preparing academic SOPs, reference letters, and English language test submissions.",
      thumbnailLabel: "SOP & IELTS",
      thumbnailColor: "from-[#D99A28] to-[#B45309]",
      category: "Student Prep",
      instructorId: "stf-4",
      assignedStaffIds: ["stf-1", "stf-4", "stf-8"],
      assignedStudentIds: ["stu-1", "stu-4", "stu-5", "stu-6"],
      videos: [
        { id: "vid-4", title: "Structuring a High-Impact Statement of Purpose", youtubeUrl: "https://www.youtube.com/watch?v=jNQXAC9IVRw", durationMinutes: 9 },
      ],
      pdfs: [
        { id: "pdf-4", title: "SOP Structure & Do/Don't Reference Sheet", fileName: "SOP_Template_Guide.pdf", fileSize: "1.1 MB", summary: "Paragraph-by-paragraph outline for undergraduate and postgraduate applicants." },
      ],
      quiz: [
        { id: "q-5", type: "MCQ", question: "What should the final section of an academic SOP clearly explain?", options: ["Favorite hobbies", "Career goals & post-study plans", "Passport number", "Travel insurance"], correctIndex: 1 },
      ],
    },
  ];

  for (const c of courses) {
    await client.lmsCourse.upsert({
      where: { id: c.id },
      update: {},
      create: {
        id: c.id,
        organizationId: ORG_ID,
        branchId: c.branchId,
        title: c.title,
        description: c.description,
        thumbnailLabel: c.thumbnailLabel,
        thumbnailColor: c.thumbnailColor,
        category: c.category,
        instructorId: c.instructorId,
        assignedStaffIds: c.assignedStaffIds,
        assignedStudentIds: c.assignedStudentIds,
        videos: { create: c.videos },
        pdfs: { create: c.pdfs },
        quiz: { create: c.quiz },
      },
    });
  }

  const progress = [
    { id: "prog-1", courseId: "crs-1", learnerId: "stf-1", completedVideoIds: ["vid-1"], openedPdfIds: ["pdf-1"], quizScore: 2, quizTotal: 2, completed: false },
    { id: "prog-2", courseId: "crs-2", learnerId: "stf-4", completedVideoIds: ["vid-3"], openedPdfIds: ["pdf-3"], quizScore: 2, quizTotal: 2, completed: true },
    { id: "prog-3", courseId: "crs-3", learnerId: "stf-8", completedVideoIds: ["vid-4"], openedPdfIds: [], completed: false },
  ];
  for (const p of progress) {
    await client.lmsProgress.upsert({
      where: { courseId_learnerId: { courseId: p.courseId, learnerId: p.learnerId } },
      update: {},
      create: p,
    });
  }

  const ieltsTests = [
    {
      id: "ielts-1",
      branchId: "br-london",
      title: "IELTS Academic Full Mock Test — Set A",
      moduleType: "Academic",
      description: "Complete 4-skill Academic mock exam covering Listening, Reading, Writing Task 2, and Speaking Part 2.",
      durationMinutes: 60,
      createdById: "stf-1",
      sections: [
        {
          id: "isec-1",
          skill: "Listening",
          title: "Section 1: University Accommodation Enquiry",
          instructions: "Read the dialogue transcript / briefing and answer questions 1–3.",
          passageOrPrompt:
            "Transcript Excerpt: Receptionist: 'Good morning, Oakwood Halls. Rent is £185 per week including heating and Wi-Fi. The refundable deposit is £400, and quiet study hours begin at 10:00 PM.' Student: 'Great, I am arriving on September 14th for my Computer Science MSc.'",
          durationMinutes: 15,
          orderIndex: 0,
          questions: [
            {
              id: "iq-1",
              questionType: "FillBlank",
              prompt: "What is the weekly rent in pounds (number only)?",
              options: [],
              correctAnswer: "185",
              orderIndex: 0,
            },
            {
              id: "iq-2",
              questionType: "MCQ",
              prompt: "Which utility is explicitly included in the rent?",
              options: ["Laundry", "Heating and Wi-Fi", "Meal plan", "Parking"],
              correctAnswer: "Heating and Wi-Fi",
              orderIndex: 1,
            },
            {
              id: "iq-3",
              questionType: "FillBlank",
              prompt: "What is the refundable deposit amount in pounds (number only)?",
              options: [],
              correctAnswer: "400",
              orderIndex: 2,
            },
          ],
        },
        {
          id: "isec-2",
          skill: "Reading",
          title: "Academic Passage: Urban Microclimates",
          instructions: "Read the passage carefully and answer True / False / Not Given or MCQ.",
          passageOrPrompt:
            "Cities consistently record higher nighttime temperatures than surrounding rural areas, a phenomenon known as the Urban Heat Island (UHI) effect. Concrete and asphalt absorb solar radiation throughout the day and release it slowly after sunset. Recent studies across 18 European municipalities found that increasing street-tree canopy cover by 15% lowered peak summer surface temperatures by up to 2.4°C, while reflective cool-roof coatings reduced building cooling energy demand by 12%.",
          durationMinutes: 20,
          orderIndex: 1,
          questions: [
            {
              id: "iq-4",
              questionType: "TrueFalseNotGiven",
              prompt: "Concrete releases absorbed solar heat rapidly before sunset.",
              options: ["True", "False", "Not Given"],
              correctAnswer: "False",
              orderIndex: 0,
            },
            {
              id: "iq-5",
              questionType: "TrueFalseNotGiven",
              prompt: "A 15% rise in tree canopy reduced peak summer surface temperatures by up to 2.4°C.",
              options: ["True", "False", "Not Given"],
              correctAnswer: "True",
              orderIndex: 1,
            },
            {
              id: "iq-6",
              questionType: "TrueFalseNotGiven",
              prompt: "Cool-roof coatings are legally mandatory in all 18 European municipalities.",
              options: ["True", "False", "Not Given"],
              correctAnswer: "Not Given",
              orderIndex: 2,
            },
          ],
        },
        {
          id: "isec-3",
          skill: "Writing",
          title: "Writing Task 2: University Access & Remote Learning",
          instructions: "Write at least 250 words. Give reasons for your answer and include relevant examples.",
          passageOrPrompt:
            "Some universities now offer full undergraduate degrees online at lower tuition fees than on-campus programs. Do the advantages of online higher education outweigh the disadvantages?",
          durationMinutes: 20,
          orderIndex: 2,
          questions: [
            {
              id: "iq-7",
              questionType: "Essay",
              prompt: "Write your Task 2 essay response below:",
              options: [],
              correctAnswer: null,
              orderIndex: 0,
            },
          ],
        },
        {
          id: "isec-4",
          skill: "Speaking",
          title: "Speaking Part 2: Cue Card Preparation",
          instructions: "Prepare speaking notes covering all bullet points (1–2 minute response).",
          passageOrPrompt:
            "Describe a skill you learned outside school or university that helped you in your career or studies. You should say: what the skill was, how you learned it, why it was challenging, and explain how it benefited you.",
          durationMinutes: 5,
          orderIndex: 3,
          questions: [
            {
              id: "iq-8",
              questionType: "SpeakingPrompt",
              prompt: "Enter your structured speaking notes / transcript summary:",
              options: [],
              correctAnswer: null,
              orderIndex: 0,
            },
          ],
        },
      ],
    },
    {
      id: "ielts-2",
      branchId: "br-lahore",
      title: "IELTS Express Diagnostic (Listening & Reading)",
      moduleType: "General Training",
      description: "Fast 20-minute auto-graded diagnostic test for initial student intake counselling.",
      durationMinutes: 20,
      createdById: "stf-1",
      sections: [
        {
          id: "isec-5",
          skill: "Listening",
          title: "Orientation Briefing",
          instructions: "Answer the listening comprehension questions.",
          passageOrPrompt:
            "Audio Summary: All international students must register with the campus health clinic within 7 days of arrival and bring their passport and CAS letter.",
          durationMinutes: 10,
          orderIndex: 0,
          questions: [
            {
              id: "iq-9",
              questionType: "FillBlank",
              prompt: "Within how many days must students register with the health clinic (number only)?",
              options: [],
              correctAnswer: "7",
              orderIndex: 0,
            },
            {
              id: "iq-10",
              questionType: "MCQ",
              prompt: "Which two documents are required at registration?",
              options: ["Passport and CAS letter", "Driving license and bank card", "Utility bill and CV", "Offer letter only"],
              correctAnswer: "Passport and CAS letter",
              orderIndex: 1,
            },
          ],
        },
        {
          id: "isec-6",
          skill: "Reading",
          title: "Workplace & Visa Compliance Notice",
          instructions: "Read the notice and answer the questions.",
          passageOrPrompt:
            "Student visa holders enrolled in full-time degree programs may work up to 20 hours per week during academic term time and full-time during official university vacations.",
          durationMinutes: 10,
          orderIndex: 1,
          questions: [
            {
              id: "iq-11",
              questionType: "FillBlank",
              prompt: "Maximum weekly work hours permitted during academic term time (number only)?",
              options: [],
              correctAnswer: "20",
              orderIndex: 0,
            },
            {
              id: "iq-12",
              questionType: "TrueFalseNotGiven",
              prompt: "Students can work full-time during official university vacations.",
              options: ["True", "False", "Not Given"],
              correctAnswer: "True",
              orderIndex: 1,
            },
          ],
        },
      ],
    },
  ];

  for (const t of ieltsTests) {
    await client.ieltsMockTest.upsert({
      where: { id: t.id },
      update: {},
      create: {
        id: t.id,
        organizationId: ORG_ID,
        branchId: t.branchId,
        title: t.title,
        moduleType: t.moduleType,
        description: t.description,
        durationMinutes: t.durationMinutes,
        createdById: t.createdById,
        sections: {
          create: t.sections.map((s) => ({
            id: s.id,
            skill: s.skill,
            title: s.title,
            instructions: s.instructions,
            passageOrPrompt: s.passageOrPrompt,
            durationMinutes: s.durationMinutes,
            orderIndex: s.orderIndex,
            questions: { create: s.questions },
          })),
        },
      },
    });
  }

  const ieltsAttempts = [
    {
      id: "iatt-1",
      organizationId: ORG_ID,
      branchId: "br-london",
      testId: "ielts-1",
      studentId: "stu-1",
      takenByStaffId: "stf-1",
      status: "Graded",
      answers: { "iq-1": "185", "iq-2": "Heating and Wi-Fi", "iq-3": "400", "iq-4": "False", "iq-5": "True", "iq-6": "Not Given" },
      listeningBand: 8.0,
      readingBand: 7.5,
      writingBand: 7.0,
      speakingBand: 7.5,
      overallBand: 7.5,
      examinerFeedback: "Strong cohesion in Task 2 and accurate Listening detail recall.",
      submittedAt: new Date(),
      gradedAt: new Date(),
    },
    {
      id: "iatt-2",
      organizationId: ORG_ID,
      branchId: "br-lahore",
      testId: "ielts-2",
      studentId: "stu-4",
      takenByStaffId: "stf-4",
      status: "Graded",
      answers: { "iq-9": "7", "iq-10": "Passport and CAS letter", "iq-11": "20", "iq-12": "True" },
      listeningBand: 7.5,
      readingBand: 8.0,
      overallBand: 8.0,
      examinerFeedback: "Auto-graded diagnostic completed.",
      submittedAt: new Date(),
      gradedAt: new Date(),
    },
  ];
  for (const a of ieltsAttempts) {
    await client.ieltsAttempt.upsert({
      where: { id: a.id },
      update: {},
      create: a,
    });
  }

  // Enable Student Portal login for stu-1 (amina.patel@student.demo / Password123!)
  await client.student.updateMany({
    where: { id: "stu-1" },
    data: { portalEnabled: true, passwordHash: hashPassword(DEMO_PASSWORD) },
  });

  await client.leaveRequest.upsert({
    where: { id: "lv-1" },
    update: {},
    create: {
      id: "lv-1",
      organizationId: ORG_ID,
      branchId: "br-lahore",
      staffId: "stf-4",
      leaveType: "Annual",
      startDate: isoDayOffset(3),
      endDate: isoDayOffset(5),
      reason: "Family travel",
      status: "Pending",
    },
  });

  await client.employeeDocument.upsert({
    where: { id: "edoc-1" },
    update: {},
    create: {
      id: "edoc-1",
      organizationId: ORG_ID,
      staffId: "stf-4",
      title: "Employment Contract 2026",
      docType: "Contract",
      fileName: "Rohan_Mehta_Contract.pdf",
      status: "Verified",
    },
  });

  console.log(`Seeded EduPath CRM database (default staff password: ${DEMO_PASSWORD})`);
}

if (require.main === module) {
  seedDatabase()
    .catch((err) => {
      console.error(err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
