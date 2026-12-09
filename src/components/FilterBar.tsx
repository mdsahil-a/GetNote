import { RotateCcw } from 'lucide-react';
import type { Branch, ExamType, FilterState, Regulation, StudyYear } from '../types';

interface FilterBarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  resultCount: number;
  availableYears: number[];
  showExamType?: boolean;
}

const REGULATIONS: Regulation[] = ['R22', 'R20', 'R19', 'R18'];
const STUDY_YEARS: StudyYear[] = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
const BRANCHES: Branch[] = ['IT', 'CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'AI & DS'];
const EXAM_TYPES: ExamType[] = ['Mid 1', 'Mid 2', 'Semester', 'Supplementary'];

export function FilterBar({
  filters,
  onChange,
  onReset,
  resultCount,
  availableYears,
  showExamType = true,
}: FilterBarProps) {
  const hasActiveFilters =
    filters.regulation !== 'all' ||
    filters.year !== 'all' ||
    filters.branch !== 'all' ||
    filters.examType !== 'all' ||
    filters.examYear !== 'all';

  return (
    <div className="neu-raised rounded-3xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5">
        <span className="text-xs font-semibold text-slate-500">
          {resultCount} {resultCount === 1 ? 'file' : 'files'}
        </span>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Sort by"
            value={filters.sortBy}
            onChange={(e) =>
              onChange({ ...filters, sortBy: e.target.value as FilterState['sortBy'] })
            }
            className="neu-inset-sm rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none"
          >
            <option value="relevance">Latest</option>
            <option value="downloads">Most Downloaded</option>
            <option value="newest">Recently Uploaded</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="neu-btn inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      <div
        className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${
          showExamType ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
        }`}
      >
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold text-slate-500">
            Regulation
          </label>
          <select
            value={filters.regulation}
            onChange={(e) =>
              onChange({
                ...filters,
                regulation: e.target.value as FilterState['regulation'],
              })
            }
            className="neu-inset-sm w-full rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none sm:text-sm"
          >
            <option value="all">All</option>
            {REGULATIONS.map((reg) => (
              <option key={reg} value={reg}>
                {reg}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold text-slate-500">
            Year
          </label>
          <select
            value={filters.year}
            onChange={(e) =>
              onChange({
                ...filters,
                year: e.target.value as FilterState['year'],
              })
            }
            className="neu-inset-sm w-full rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none sm:text-sm"
          >
            <option value="all">All</option>
            {STUDY_YEARS.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold text-slate-500">
            Branch
          </label>
          <select
            value={filters.branch}
            onChange={(e) =>
              onChange({
                ...filters,
                branch: e.target.value as FilterState['branch'],
              })
            }
            className="neu-inset-sm w-full rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none sm:text-sm"
          >
            <option value="all">All</option>
            {BRANCHES.map((br) => (
              <option key={br} value={br}>
                {br}
              </option>
            ))}
          </select>
        </div>

        {showExamType && (
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold text-slate-500">
              Exam
            </label>
            <select
              value={filters.examType}
              onChange={(e) =>
                onChange({
                  ...filters,
                  examType: e.target.value as FilterState['examType'],
                })
              }
              className="neu-inset-sm w-full rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none sm:text-sm"
            >
              <option value="all">All</option>
              {EXAM_TYPES.map((exam) => (
                <option key={exam} value={exam}>
                  {exam}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold text-slate-500">
            Session Year
          </label>
          <select
            value={filters.examYear}
            onChange={(e) =>
              onChange({
                ...filters,
                examYear: e.target.value === 'all' ? 'all' : Number(e.target.value),
              })
            }
            className="neu-inset-sm w-full rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none sm:text-sm"
          >
            <option value="all">All</option>
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
