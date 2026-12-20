export interface LmsVideoLesson {
  id: string;
  title: string;
  youtubeUrl: string;
  durationMinutes: number;
}

export interface LmsPdfMaterial {
  id: string;
  title: string;
  fileName: string;
  fileSize: string;
  summary: string;
}

export interface LmsQuizQuestion {
  id: string;
  type: "MCQ" | "TrueFalse";
  question: string;
  options: string[];
  correctIndex: number;
}

export interface LmsCourse {
  id: string;
  organizationId: string;
  branchId: string;
  title: string;
  description: string;
  thumbnailLabel: string;
  thumbnailColor: string;
  category: "Staff Onboarding" | "Student Prep" | "Visa & Compliance" | "CRM Operations";
  instructorId: string;
  assignedStaffIds: string[];
  assignedStudentIds: string[];
  videos: LmsVideoLesson[];
  pdfs: LmsPdfMaterial[];
  quiz: LmsQuizQuestion[];
  createdAt: string;
}

export interface LmsProgress {
  id: string;
  courseId: string;
  learnerId: string;
  completedVideoIds: string[];
  openedPdfIds: string[];
  quizScore?: number;
  quizTotal?: number;
  completed: boolean;
  updatedAt: string;
}
