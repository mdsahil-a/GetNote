import { useEffect, useState } from 'react';
import { Bookmark, Download, X } from 'lucide-react';
import { ApiClientError, documentsApi } from '../services/api';
import type { AcademicResource } from '../types';

interface PreviewModalProps {
  resource: AcademicResource | null;
  isBookmarked: boolean;
  onClose: () => void;
  onToggleBookmark: (id: string) => void;
  onDownload: (resource: AcademicResource) => void;
}

export function PreviewModal({
  resource,
  isBookmarked,
  onClose,
  onToggleBookmark,
  onDownload,
}: PreviewModalProps) {
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    if (!resource) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [resource, onClose]);

  useEffect(() => {
    if (!resource) {
      setPdfBlobUrl(null);
      setPdfError(null);
      setIsLoadingPdf(false);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;

    setIsLoadingPdf(true);
    setPdfError(null);
    setPdfBlobUrl(null);

    documentsApi
      .fetchPreviewBlobUrl(resource.id)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setPdfBlobUrl(url);
      })
      .catch((err) => {
        if (cancelled) return;
        setPdfError(
          err instanceof ApiClientError
            ? err.message
            : 'Unable to load PDF preview from cloud storage.',
        );
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingPdf(false);
        }
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [resource]);

  if (!resource) return null;

  const isQuestionPaper = resource.kind === 'question_paper';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={resource.title}
    >
      <div
        className="neu-raised-lg flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full border border-purple-100 bg-purple-50 px-3 py-1 text-purple-700">
                {isQuestionPaper ? resource.examType : resource.noteCategory || 'Subject PDF'}
              </span>
              <span className="neu-raised-sm rounded-full px-3 py-1 font-mono text-slate-700">
                {resource.regulation}
              </span>
              <span className="neu-raised-sm rounded-full px-3 py-1 text-slate-600">
                {resource.year} · {resource.branch}
              </span>
            </div>

            <h2 className="mt-3 font-display text-lg font-bold text-slate-800 sm:text-xl">
              {resource.title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {resource.subject} ({resource.subjectCode}) · {resource.fileName}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="neu-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-slate-500 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mx-6 h-px bg-slate-300/60" />

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="neu-inset rounded-3xl p-4 sm:p-6">
            {isLoadingPdf ? (
              <div className="flex h-[48vh] items-center justify-center rounded-2xl bg-white/80">
                <p className="text-sm font-semibold text-slate-600">Loading PDF preview...</p>
              </div>
            ) : pdfBlobUrl ? (
              <div className="overflow-hidden rounded-2xl bg-white">
                <iframe
                  src={pdfBlobUrl}
                  title={resource.title}
                  className="h-[58vh] w-full"
                />
              </div>
            ) : (
              <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
                <div className="border-b border-slate-200 pb-4 text-center">
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    {resource.subject} ({resource.subjectCode})
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-medium text-slate-600">
                    <span>{resource.regulation}</span>
                    <span>·</span>
                    <span>
                      {resource.year} {resource.branch}
                    </span>
                    <span>·</span>
                    <span>{resource.examMonth}</span>
                    {resource.examType && (
                      <>
                        <span>·</span>
                        <span className="font-semibold text-purple-700">{resource.examType}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-6 space-y-3 text-center">
                  <p className="text-sm leading-relaxed text-slate-700">{resource.description}</p>
                  {pdfError && (
                    <p className="rounded-xl bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800">
                      {pdfError}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="text-xs text-slate-500">
            Uploaded by <span className="font-semibold text-slate-700">{resource.uploaderName}</span> ·{' '}
            {resource.uploadedAt}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onToggleBookmark(resource.id)}
              className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-semibold transition-all ${
                isBookmarked ? 'neu-inset-sm text-amber-700' : 'neu-btn text-slate-700'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-amber-500' : ''}`} />
              {isBookmarked ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => onDownload(resource)}
              className="neu-btn-primary inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-semibold"
            >
              <Download className="h-4 w-4" />
              Download PDF ({resource.fileSize})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
