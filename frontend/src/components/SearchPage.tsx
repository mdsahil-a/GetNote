import { useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import type { AcademicResource } from '../types';
import type { SearchResultItem } from '../utils/smartSearch';
import { ResourceCard } from './ResourceCard';

interface SearchPageProps {
  query: string;
  onQueryChange: (value: string) => void;
  results: SearchResultItem[];
  bookmarkedIds: Set<string>;
  onToggleBookmark: (id: string) => void;
  onPreview: (resource: AcademicResource) => void;
  onDownload: (resource: AcademicResource) => void;
  onOpenUpload: () => void;
  isLoading?: boolean;
  errorMessage?: string | null;
}

const QUICK_TERMS = [
  '3rd year it mid 1 automata',
  'r22 cse operating systems',
  '2nd year dbms notes',
  'supplementary 2024',
];

export function SearchPage({
  query,
  onQueryChange,
  results,
  bookmarkedIds,
  onToggleBookmark,
  onPreview,
  onDownload,
  onOpenUpload,
  isLoading = false,
  errorMessage = null,
}: SearchPageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const hasSearched = query.trim().length > 0;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div
      className={`mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 ${
        hasSearched
          ? 'py-8'
          : 'flex min-h-[calc(100vh-5rem)] flex-col items-center justify-center py-12'
      }`}
    >
      <div className={`w-full ${hasSearched ? 'mx-auto max-w-3xl' : 'max-w-2xl'}`}>
        <div className="text-center">
          {!hasSearched && (
            <div className="neu-raised mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl p-2.5">
              <img
                src="/logo.png"
                alt="GetNote"
                className="h-full w-full object-contain"
              />
            </div>
          )}
          <h1
            className={`font-display font-bold tracking-tight text-slate-800 ${
              hasSearched ? 'text-2xl' : 'text-3xl sm:text-4xl'
            }`}
          >
            GetNote
          </h1>
          {!hasSearched && (
            <p className="mt-2 text-sm text-slate-500">
              Question papers and subject PDFs
            </p>
          )}
        </div>

        <div className="mt-6">
          <div className="neu-raised rounded-3xl p-2">
            <div className="neu-inset flex items-center rounded-2xl px-4 py-2.5 sm:px-5 sm:py-3">
              <Search className="h-5 w-5 shrink-0 text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="3rd year it mid 1 automata"
                aria-label="Search question papers and notes"
                className="w-full bg-transparent px-3.5 py-1 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none sm:text-base"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => onQueryChange('')}
                  aria-label="Clear search"
                  className="neu-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:text-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {!hasSearched && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {QUICK_TERMS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => onQueryChange(term)}
                  className="neu-btn rounded-full px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:text-purple-700"
                >
                  {term}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {hasSearched && (
        <section className="mt-8">
          <div className="mb-5 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-500">
              {results.length} {results.length === 1 ? 'result' : 'results'}
            </span>
            <button
              type="button"
              onClick={() => onQueryChange('')}
              className="neu-btn rounded-xl px-3.5 py-1.5 text-xs font-medium text-slate-600"
            >
              Clear
            </button>
          </div>

          {isLoading ? (
            <div className="neu-raised mx-auto mt-6 max-w-md rounded-3xl p-8 text-center">
              <p className="text-sm font-semibold text-slate-600">Searching files...</p>
            </div>
          ) : errorMessage ? (
            <div className="neu-raised mx-auto mt-6 max-w-md rounded-3xl p-8 text-center">
              <p className="text-sm font-semibold text-rose-600">{errorMessage}</p>
            </div>
          ) : results.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {results.map(({ resource }) => (
                <ResourceCard
                  key={resource.id}
                  resource={resource}
                  isBookmarked={bookmarkedIds.has(resource.id)}
                  onToggleBookmark={onToggleBookmark}
                  onPreview={onPreview}
                  onDownload={onDownload}
                />
              ))}
            </div>
          ) : (
            <div className="neu-raised mx-auto mt-6 max-w-md rounded-3xl p-8 text-center">
              <p className="text-sm font-semibold text-slate-700">No matching files found</p>
              <p className="mt-1 text-xs text-slate-500">
                Try different keywords or upload the missing file.
              </p>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onQueryChange('')}
                  className="neu-btn rounded-xl px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={onOpenUpload}
                  className="neu-btn-primary rounded-xl px-4 py-2 text-xs font-medium"
                >
                  Upload
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
