export type PageId = 'search' | 'papers' | 'notes' | 'saved' | 'upload';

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
  title: string;
  subject: string;
  subjectCode: string;
  regulation: Regulation;
  year: StudyYear;
  semesterNumber: number;
  branch: Branch;
  examType?: ExamType;
  noteCategory?: NoteCategory;
  examYear: number;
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
  fileName: string;
  fileUrl?: string;
  previewContent: {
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
