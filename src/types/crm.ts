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
  fileKey?: string | null;
  rejectionReason?: string | null;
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
