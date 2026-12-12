export type PageId = 'search' | 'papers' | 'notes' | 'saved' | 'upload' | 'profile';

export type ResourceKind = 'question_paper' | 'subject_notes';

export type Regulation = 'R22' | 'R20' | 'R19' | 'R18';

export type StudyYear = '1st Year' | '2nd Year' | '3rd Year' | '4th Year';

export type Branch = 'IT' | 'CSE' | 'ECE' | 'EEE' | 'MECH' | 'CIVIL' | 'AI & DS';

export type ExamType = 'Mid 1' | 'Mid 2' | 'Semester' | 'Supplementary';

export type NoteCategory =
  | 'Lecture Notes'
  | 'Unit Summary'
  | 'Lab Manual'
  | 'Question Bank';

export type UploaderRole = 'Student' | 'Faculty';

export interface PreviewSection {
  heading: string;
  items: string[];
}

export interface AcademicResource {
  id: string;
  kind: ResourceKind;
  resourceType?: 'paper' | 'notes';
  title: string;
  subject: string;
  subjectCode: string;
  regulation: Regulation;
  year: StudyYear;
  semesterNumber: number;
  semester?: number;
  branch: Branch;
  examType?: ExamType;
  noteCategory?: NoteCategory;
  documentType?: string;
  examYear: number;
  academicYear?: string;
  examMonth: string;
  uploaderName: string;
  uploaderRole: UploaderRole;
  uploadedAt: string;
  downloads: number;
  views: number;
  fileSize: string;
  pages: number;
  tags: string[];
  description: string;
  verifiedByFaculty: boolean;
  isPublished?: boolean;
  status?: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string | null;
  fileName: string;
  fileUrl?: string;
  pdfUrl?: string;
  downloadUrl?: string;
  previewContent?: {
    duration?: string;
    maxMarks?: string;
    sections: PreviewSection[];
  };
}

export interface FilterState {
  kind: 'all' | ResourceKind;
  regulation: 'all' | Regulation;
  year: 'all' | StudyYear;
  branch: 'all' | Branch;
  examType: 'all' | ExamType;
  examYear: 'all' | number;
  onlyVerified: boolean;
  onlyBookmarked: boolean;
  sortBy: 'relevance' | 'newest' | 'downloads';
}

export interface UserProfile {
  id: string;
  registerNumber: string;
  branch: Branch;
  fullName: string;
  email: string | null;
  role: 'student' | 'admin';
  savedDocumentIds: string[];
  savedCount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface DocumentCounts {
  papers: number;
  notes: number;
  total: number;
}
