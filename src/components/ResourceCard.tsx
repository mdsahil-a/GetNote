import { Bookmark, Download, Eye } from 'lucide-react';
import type { AcademicResource } from '../types';

interface ResourceCardProps {
  resource: AcademicResource;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  onPreview: (resource: AcademicResource) => void;
  onDownload: (resource: AcademicResource) => void;
}

export function ResourceCard({
  resource,
  isBookmarked,
  onToggleBookmark,
  onPreview,
  onDownload,
}: ResourceCardProps) {
  const isQuestionPaper = resource.kind === 'question_paper';
  const kindLabel = isQuestionPaper
    ? resource.examType || 'Paper'
    : resource.noteCategory || 'Notes';

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06),0_1px_3px_0_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-200/90 hover:shadow-[0_12px_24px_-6px_rgba(15,23,42,0.08),0_4px_8px_-4px_rgba(15,23,42,0.04)] sm:p-6">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-purple-100 bg-purple-50 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-purple-700">
              {kindLabel}
            </span>
            <span className="inline-flex items-center rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
              {resource.regulation}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onToggleBookmark(resource.id)}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
              isBookmarked
                ? 'border-amber-200 bg-amber-50 text-amber-600'
                : 'border-slate-200/80 bg-white text-slate-400 hover:border-purple-200 hover:bg-purple-50/50 hover:text-purple-600'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-amber-500' : ''}`} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onPreview(resource)}
          className="mt-4 block w-full text-left"
        >
          <h3 className="font-display text-[16px] font-semibold leading-snug tracking-tight text-slate-900 transition-colors group-hover:text-purple-700">
            {resource.title}
          </h3>
        </button>

        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
          <span>{resource.year}</span>
          <span className="text-slate-300">·</span>
          <span>{resource.branch}</span>
          <span className="text-slate-300">·</span>
          <span className="font-mono text-[11px] text-slate-500">{resource.subjectCode}</span>
          <span className="text-slate-300">·</span>
          <span>{resource.examMonth}</span>
        </div>

        <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-slate-600">
          {resource.description}
        </p>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="truncate font-medium text-slate-700">{resource.uploaderName}</span>
          <span className="shrink-0 font-mono text-[11px] text-slate-400">
            {resource.pages}p · {resource.fileSize}
          </span>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-400">
            {resource.downloads.toLocaleString()} downloads
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPreview(resource)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
            >
              <Eye className="h-3.5 w-3.5 text-slate-500" />
              View
            </button>
            <button
              type="button"
              onClick={() => onDownload(resource)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs shadow-purple-600/20 transition-all hover:bg-purple-700 active:bg-purple-800"
            >
              <Download className="h-3.5 w-3.5" />
              PDF
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
