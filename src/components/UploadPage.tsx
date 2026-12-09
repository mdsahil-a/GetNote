import { useRef, useState } from 'react';
import { FileUp } from 'lucide-react';
import type {
  AcademicResource,
  Branch,
  ExamType,
  NoteCategory,
  Regulation,
  ResourceKind,
  StudyYear,
  UploaderRole,
} from '../types';

interface UploadPageProps {
  defaultRole: UploaderRole;
  onUpload: (resource: AcademicResource) => void;
  onCancel: () => void;
}

const REGULATIONS: Regulation[] = ['R22', 'R20', 'R19', 'R18'];
const YEARS: StudyYear[] = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
const BRANCHES: Branch[] = ['IT', 'CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'AI & DS'];
const EXAM_TYPES: ExamType[] = ['Mid 1', 'Mid 2', 'Semester', 'Supplementary'];
const NOTE_CATEGORIES: NoteCategory[] = [
  'Lecture Notes',
  'Unit Summary',
  'Lab Manual',
  'Question Bank',
];

function inferSemester(year: StudyYear): number {
  switch (year) {
    case '1st Year':
      return 1;
    case '2nd Year':
      return 3;
    case '3rd Year':
      return 5;
    case '4th Year':
      return 7;
  }
}

export function UploadPage({ defaultRole, onUpload, onCancel }: UploadPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [kind, setKind] = useState<ResourceKind>('question_paper');
  const [role, setRole] = useState<UploaderRole>(defaultRole);
  const [uploaderName, setUploaderName] = useState('');
  const [subject, setSubject] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [regulation, setRegulation] = useState<Regulation>('R22');
  const [year, setYear] = useState<StudyYear>('3rd Year');
  const [branch, setBranch] = useState<Branch>('IT');
  const [examType, setExamType] = useState<ExamType>('Mid 1');
  const [noteCategory, setNoteCategory] = useState<NoteCategory>('Lecture Notes');
  const [examYear, setExamYear] = useState<number>(2025);
  const [examMonth, setExamMonth] = useState('Nov 2025');
  const [description, setDescription] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');

  const handleFilePick = (file: File | undefined) => {
    if (!file) return;
    if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Select a .pdf file.');
      return;
    }
    setError('');
    setSelectedFile(file);
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSubject = subject.trim();
    if (!cleanSubject) {
      setError('Enter the subject name.');
      return;
    }

    const cleanName = uploaderName.trim() || (role === 'Faculty' ? 'Faculty Member' : 'Student');
    const cleanCode = subjectCode.trim().toUpperCase() || `${branch.replace(/[^A-Z]/g, '')}501PC`;
    const fileUrl = selectedFile ? URL.createObjectURL(selectedFile) : undefined;
    const generatedFileName =
      selectedFile?.name ||
      `${regulation}_${year.replace(/\s+/g, '')}_${branch}_${cleanSubject
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_|_$/g, '')}_${kind === 'question_paper' ? examType.replace(/\s+/g, '') : 'Notes'}.pdf`;

    const autoTags = [
      cleanSubject.toLowerCase(),
      cleanCode.toLowerCase(),
      year.toLowerCase(),
      branch.toLowerCase(),
      regulation.toLowerCase(),
      kind === 'question_paper' ? examType.toLowerCase() : 'notes',
      ...tagsInput
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    ];

    const newResource: AcademicResource = {
      id: `upload-${Date.now()}`,
      kind,
      title:
        kind === 'question_paper'
          ? `${cleanSubject} — ${examType} (${examYear})`
          : `${cleanSubject} — ${noteCategory}`,
      subject: cleanSubject,
      subjectCode: cleanCode,
      regulation,
      year,
      semesterNumber: inferSemester(year),
      branch,
      examType: kind === 'question_paper' ? examType : undefined,
      noteCategory: kind === 'subject_notes' ? noteCategory : undefined,
      examYear,
      examMonth: examMonth.trim() || `${examYear}`,
      uploaderName: cleanName,
      uploaderRole: role,
      uploadedAt: new Date().toISOString().slice(0, 10),
      downloads: 0,
      views: 0,
      fileSize: selectedFile ? formatBytes(selectedFile.size) : '1.2 MB',
      pages: kind === 'question_paper' ? 2 : 24,
      tags: Array.from(new Set(autoTags)),
      description:
        description.trim() ||
        `${regulation} ${year} ${branch} ${kind === 'question_paper' ? examType : noteCategory} for ${cleanSubject}.`,
      verifiedByFaculty: role === 'Faculty',
      fileName: generatedFileName,
      fileUrl,
      previewContent: {
        duration:
          kind === 'question_paper'
            ? examType === 'Semester' || examType === 'Supplementary'
              ? '3 Hours'
              : '90 Minutes'
            : undefined,
        maxMarks:
          kind === 'question_paper'
            ? examType === 'Semester' || examType === 'Supplementary'
              ? '70 Marks'
              : '30 Marks'
            : undefined,
        sections: [
          {
            heading: kind === 'question_paper' ? `${examType} Paper` : noteCategory,
            items: [
              `Subject: ${cleanSubject} (${cleanCode})`,
              `${regulation} · ${year} · ${branch}`,
              description.trim() || 'Uploaded PDF file.',
            ],
          },
        ],
      },
    };

    onUpload(newResource);
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 font-display text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
        Upload
      </h1>

      <form onSubmit={handleSubmit} className="neu-raised space-y-6 rounded-3xl p-6 sm:p-8">
        <div>
          <label className="mb-2 block text-xs font-semibold text-slate-500">Type</label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setKind('question_paper')}
              className={`rounded-2xl p-3 text-sm font-semibold transition-all ${
                kind === 'question_paper'
                  ? 'neu-inset text-purple-700'
                  : 'neu-btn text-slate-600'
              }`}
            >
              Question Paper
            </button>
            <button
              type="button"
              onClick={() => setKind('subject_notes')}
              className={`rounded-2xl p-3 text-sm font-semibold transition-all ${
                kind === 'subject_notes'
                  ? 'neu-inset text-purple-700'
                  : 'neu-btn text-slate-600'
              }`}
            >
              Subject PDF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">Role</label>
            <div className="neu-inset-sm grid grid-cols-2 gap-2 rounded-2xl p-1.5">
              <button
                type="button"
                onClick={() => setRole('Student')}
                className={`rounded-xl py-2 text-xs font-semibold transition-all ${
                  role === 'Student' ? 'neu-raised-sm text-purple-700' : 'text-slate-500'
                }`}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => setRole('Faculty')}
                className={`rounded-xl py-2 text-xs font-semibold transition-all ${
                  role === 'Faculty' ? 'neu-raised-sm text-purple-700' : 'text-slate-500'
                }`}
              >
                Faculty
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="upload-name" className="mb-2 block text-xs font-semibold text-slate-500">
              Name
            </label>
            <input
              id="upload-name"
              type="text"
              value={uploaderName}
              onChange={(e) => setUploaderName(e.target.value)}
              placeholder="Your name"
              className="neu-inset-sm w-full rounded-2xl px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="upload-subject" className="mb-2 block text-xs font-semibold text-slate-500">
              Subject
            </label>
            <input
              id="upload-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Automata & Compiler Design"
              className="neu-inset-sm w-full rounded-2xl px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="upload-code" className="mb-2 block text-xs font-semibold text-slate-500">
              Subject Code
            </label>
            <input
              id="upload-code"
              type="text"
              value={subjectCode}
              onChange={(e) => setSubjectCode(e.target.value)}
              placeholder="IT501PC"
              className="neu-inset-sm w-full rounded-2xl px-4 py-2.5 font-mono text-sm text-slate-800 uppercase placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">Regulation</label>
            <select
              value={regulation}
              onChange={(e) => setRegulation(e.target.value as Regulation)}
              className="neu-inset-sm w-full rounded-2xl px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:outline-none"
            >
              {REGULATIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">Year</label>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value as StudyYear)}
              className="neu-inset-sm w-full rounded-2xl px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:outline-none"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">Branch</label>
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value as Branch)}
              className="neu-inset-sm w-full rounded-2xl px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:outline-none"
            >
              {BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">Exam Year</label>
            <select
              value={examYear}
              onChange={(e) => setExamYear(Number(e.target.value))}
              className="neu-inset-sm w-full rounded-2xl px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:outline-none"
            >
              {[2026, 2025, 2024, 2023, 2022].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            {kind === 'question_paper' ? (
              <>
                <label className="mb-2 block text-xs font-semibold text-slate-500">Exam</label>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {EXAM_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setExamType(type)}
                      className={`rounded-2xl px-3 py-2.5 text-xs font-semibold transition-all ${
                        examType === type
                          ? 'neu-inset-sm text-purple-700'
                          : 'neu-btn text-slate-600'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <label className="mb-2 block text-xs font-semibold text-slate-500">Category</label>
                <div className="grid grid-cols-2 gap-2.5">
                  {NOTE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNoteCategory(cat)}
                      className={`rounded-2xl px-3 py-2.5 text-xs font-semibold transition-all ${
                        noteCategory === cat
                          ? 'neu-inset-sm text-purple-700'
                          : 'neu-btn text-slate-600'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <div>
            <label htmlFor="upload-month" className="mb-2 block text-xs font-semibold text-slate-500">
              Month
            </label>
            <input
              id="upload-month"
              type="text"
              value={examMonth}
              onChange={(e) => setExamMonth(e.target.value)}
              placeholder="Oct 2025"
              className="neu-inset-sm w-full rounded-2xl px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold text-slate-500">PDF File</label>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFilePick(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`neu-inset cursor-pointer rounded-3xl p-6 text-center transition-all ${
              isDragging ? 'ring-2 ring-purple-500/40' : ''
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => handleFilePick(e.target.files?.[0])}
            />
            {selectedFile ? (
              <p className="text-sm font-semibold text-slate-700">
                {selectedFile.name} ({formatBytes(selectedFile.size)})
              </p>
            ) : (
              <div className="space-y-1">
                <FileUp className="mx-auto h-6 w-6 text-slate-400" />
                <p className="text-xs font-medium text-slate-600">
                  Drop a PDF here or click to select
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="upload-desc" className="mb-2 block text-xs font-semibold text-slate-500">
              Notes
            </label>
            <textarea
              id="upload-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Topics covered"
              className="neu-inset-sm w-full rounded-2xl px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="upload-tags" className="mb-2 block text-xs font-semibold text-slate-500">
              Keywords
            </label>
            <textarea
              id="upload-tags"
              rows={2}
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="automata, dfa, mid 1"
              className="neu-inset-sm w-full rounded-2xl px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <p className="text-xs font-semibold text-rose-600">{error}</p>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="neu-btn rounded-2xl px-5 py-2.5 text-sm font-semibold text-slate-600"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="neu-btn-primary rounded-2xl px-6 py-2.5 text-sm font-semibold"
          >
            Upload
          </button>
        </div>
      </form>
    </div>
  );
}
