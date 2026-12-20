import type { LmsCourse, LmsProgress } from "@/types/domain";
import { ORG_ID } from "./org-branches";

export const seedLmsCourses: LmsCourse[] = [
  {
    id: "crs-1",
    organizationId: ORG_ID,
    branchId: "br-london",
    title: "UK Student Visa & CAS Interview Mastery",
    description:
      "Essential recorded training for counsellors and students covering UKVI credibility interviews, financial evidence, and CAS verification.",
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
    createdAt: "2026-11-15T10:00:00Z",
  },
  {
    id: "crs-2",
    organizationId: ORG_ID,
    branchId: "br-lahore",
    title: "Consultancy CRM & Lead Qualification Playbook",
    description:
      "Staff onboarding module on handling Meta/Google Form enquiries, duplicate checks, follow-up cadence, and student conversion.",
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
    createdAt: "2026-11-20T09:30:00Z",
  },
  {
    id: "crs-3",
    organizationId: ORG_ID,
    branchId: "br-manchester",
    title: "IELTS & Statement of Purpose (SOP) Student Orientation",
    description:
      "Recorded orientation for prospective students preparing academic SOPs, reference letters, and English language test submissions.",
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
    createdAt: "2026-11-25T14:00:00Z",
  },
];

export const seedLmsProgress: LmsProgress[] = [
  { id: "prog-1", courseId: "crs-1", learnerId: "stf-1", completedVideoIds: ["vid-1"], openedPdfIds: ["pdf-1"], quizScore: 2, quizTotal: 2, completed: false, updatedAt: "2026-12-04T11:00:00Z" },
  { id: "prog-2", courseId: "crs-2", learnerId: "stf-4", completedVideoIds: ["vid-3"], openedPdfIds: ["pdf-3"], quizScore: 2, quizTotal: 2, completed: true, updatedAt: "2026-12-05T09:15:00Z" },
  { id: "prog-3", courseId: "crs-3", learnerId: "stf-8", completedVideoIds: ["vid-4"], openedPdfIds: [], completed: false, updatedAt: "2026-12-05T10:30:00Z" },
];
