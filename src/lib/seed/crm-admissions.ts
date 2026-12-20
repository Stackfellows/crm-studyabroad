import type {
  Application,
  Lead,
  LeadSource,
  LeadStatus,
  Priority,
  Student,
  University,
  VisaCase,
} from "@/types/domain";
import { ORG_ID } from "./org-branches";

const leadNames = [
  "Amina Patel", "Liam Foster", "Zainab Hassan", "Noah Takahashi",
  "Elena Rostova", "Bilal Siddiqui", "Chloe Martin", "Arjun Nair",
  "Sofia Morales", "Omar Farooq", "Grace Kim", "Yusuf Ibrahim",
  "Maya Lin", "Daniel Brooks", "Fatima Zahra", "Ethan Clarke",
  "Priya Sharma", "Mateo Silva", "Hira Malik", "Oliver Grant",
  "Noor Al-Hashimi", "Samuel Boateng", "Ananya Rao", "Kieran Walsh",
];

const leadSources: LeadSource[] = ["Website", "Meta Ads", "Google Form", "Walk-in", "Referral"];
const leadStatuses: LeadStatus[] = [
  "New", "Contacted", "Qualified", "Consultation Booked", "Documents Pending", "Converted", "Lost",
];
const countries = ["United Kingdom", "Canada", "Australia", "Germany", "Ireland"];
const studyLevels: Lead["studyLevel"][] = ["Postgraduate", "Undergraduate", "Foundation", "Diploma"];
const priorities: Priority[] = ["High", "Medium", "Urgent", "Low"];
const intakes = ["Sep 2027", "Jan 2027", "May 2027"];

export const seedLeads: Lead[] = leadNames.map((name, idx) => {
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
  "Hira Malik", "Oliver Grant", "Noor Al-Hashimi", "Samuel Boateng",
  "Ananya Rao", "Kieran Walsh", "Sara Al-Jamil", "Vikram Desai",
  "Leila Haddad", "Marcus Reid", "Zoya Khan", "Toby Henderson",
];

const studentStatuses: Student["status"][] = [
  "Active", "Offer Received", "Visa In Progress", "Enrolled", "Active", "Offer Received",
  "Visa In Progress", "Active", "Offer Received", "Deferred", "Active", "Enrolled",
];

export const seedStudents: Student[] = studentNames.map((name, idx) => {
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

export const seedUniversities: University[] = [
  { id: "uni-1", organizationId: ORG_ID, name: "Northbridge Metropolitan University (Demo)", country: "United Kingdom", city: "Manchester", programs: ["MSc Data Science", "BSc Business Analytics", "MBA Global Management"], intakeNotes: "Sep & Jan intakes; 14-day demo turnaround.", tuitionRange: "£16,500 – £21,000 / yr", partnerTier: "Direct Partner" },
  { id: "uni-2", organizationId: ORG_ID, name: "Maple Leaf Institute of Technology (Demo)", country: "Canada", city: "Toronto", programs: ["BEng Software Systems", "Postgrad Diploma Cloud Ops", "MSc AI & Robotics"], intakeNotes: "Co-op pathways available.", tuitionRange: "CAD 22,000 – 28,500 / yr", partnerTier: "Featured Demo" },
  { id: "uni-3", organizationId: ORG_ID, name: "Southern Cross Coastal University (Demo)", country: "Australia", city: "Melbourne", programs: ["Master of Information Technology", "Bachelor of Nursing", "Master of Finance"], intakeNotes: "GTE/GS statement required prior to CoE.", tuitionRange: "AUD 31,000 – 38,000 / yr", partnerTier: "Direct Partner" },
  { id: "uni-4", organizationId: ORG_ID, name: "Rheinland Technical Hochschule (Demo)", country: "Germany", city: "Munich", programs: ["MSc Automotive Engineering", "BSc Renewable Energy", "MSc Computer Engineering"], intakeNotes: "Blocked account proof required for visa stage.", tuitionRange: "EUR 1,500 – 6,000 / yr", partnerTier: "Standard" },
  { id: "uni-5", organizationId: ORG_ID, name: "Emerald Isle University College (Demo)", country: "Ireland", city: "Dublin", programs: ["MSc FinTech", "BSc Pharmaceutical Sciences", "MSc Cybersecurity"], intakeNotes: "Sep main intake; 2-year post-study work pathway.", tuitionRange: "EUR 15,800 – 22,000 / yr", partnerTier: "Direct Partner" },
  { id: "uni-6", organizationId: ORG_ID, name: "Thames Valley Business School (Demo)", country: "United Kingdom", city: "London", programs: ["MSc International Marketing", "BA Accounting & Finance", "LLM Corporate Law"], intakeNotes: "CAS interview prep checklist advised.", tuitionRange: "£17,800 – £24,000 / yr", partnerTier: "Featured Demo" },
  { id: "uni-7", organizationId: ORG_ID, name: "Pacific Rim University (Demo)", country: "Canada", city: "Vancouver", programs: ["BSc Environmental Science", "MSc Supply Chain", "Foundation Engineering"], intakeNotes: "PAL/attestation letter tracking required.", tuitionRange: "CAD 20,500 – 26,000 / yr", partnerTier: "Standard" },
  { id: "uni-8", organizationId: ORG_ID, name: "Harbourview University Sydney (Demo)", country: "Australia", city: "Sydney", programs: ["Master of Public Health", "BCom Accounting", "Master of Data Analytics"], intakeNotes: "Feb & Jul intakes; certified transcripts mandatory.", tuitionRange: "AUD 33,000 – 40,000 / yr", partnerTier: "Direct Partner" },
];

const appStatuses: Application["status"][] = [
  "Draft", "Documents Pending", "Ready to Submit", "Submitted", "Under Review",
  "Conditional Offer", "Unconditional Offer", "Submitted", "Documents Pending",
  "Under Review", "Conditional Offer", "Unconditional Offer", "Rejected", "Draft",
];

export const seedApplications: Application[] = Array.from({ length: 14 }, (_, idx) => {
  const num = idx + 1;
  const student = seedStudents[idx % seedStudents.length];
  const uni = seedUniversities[idx % seedUniversities.length];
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
  "Not Started", "Documents Pending", "Ready", "Submitted", "Interview", "Approved",
];

export const seedVisaCases: VisaCase[] = Array.from({ length: 6 }, (_, idx) => {
  const num = idx + 1;
  const app = seedApplications[idx + 2];
  const stu = seedStudents.find((s) => s.id === app.studentId) ?? seedStudents[idx];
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
