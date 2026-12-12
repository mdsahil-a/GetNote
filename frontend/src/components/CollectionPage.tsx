import { Search, X } from 'lucide-react';
import type { AcademicResource, FilterState, PageId } from '../types';
import type { SearchResultItem } from '../utils/smartSearch';
import { FilterBar } from './FilterBar';
import { ResourceCard } from './ResourceCard';

interface CollectionPageProps {
  page: Exclude<PageId, 'search' | 'upload' | 'profile'>;
  query: string;
  onQueryChange: (value: string) => void;
  filters: FilterState;
  onFiltersChange: (next: FilterState) => void;
  onResetFilters: () => void;
  results: SearchResultItem[];
  availableYears: number[];
  bookmarkedIds: Set<string>;
  onToggleBookmark: (id: string) => void;
  onPreview: (resource: AcademicResource) => void;
  onDownload: (resource: AcademicResource) => void;
  onGoToSearch: () => void;
  isLoading?: boolean;
  errorMessage?: string | null;
}

const PAGE_TITLES: Record<Exclude<PageId, 'search' | 'upload' | 'profile'>, string> = {
  papers: 'Question Papers',
  notes: 'Subject PDFs',
  saved: 'Saved',
};

export function CollectionPage({
  page,
  query,
  onQueryChange,
  filters,
  onFiltersChange,
  onResetFilters,
  results,
  availableYears,
  bookmarkedIds,
  onToggleBookmark,
  onPreview,
  onDownload,
  onGoToSearch,
  isLoading = false,
  errorMessage = null,
}: CollectionPageProps) {
  const title = PAGE_TITLES[page];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
          {title}
        </h1>

        <div className="neu-inset flex w-full items-center rounded-2xl px-3.5 py-2 sm:w-72">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Filter by keyword..."
            className="w-full bg-transparent px-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none sm:text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Clear filter"
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <FilterBar
        filters={filters}
        onChange={onFiltersChange}
        onReset={onResetFilters}
        resultCount={results.length}
        availableYears={availableYears}
        showExamType={page !== 'notes'}
      />

      {isLoading ? (
        <div className="neu-raised mx-auto mt-8 max-w-md rounded-3xl p-8 text-center">
          <p className="text-sm font-semibold text-slate-600">Loading files...</p>
        </div>
      ) : errorMessage ? (
        <div className="neu-raised mx-auto mt-8 max-w-md rounded-3xl p-8 text-center">
          <p className="text-sm font-semibold text-rose-600">{errorMessage}</p>
        </div>
      ) : results.length > 0 ? (
        <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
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
        <div className="neu-raised mx-auto mt-8 max-w-md rounded-3xl p-8 text-center">
          <p className="text-sm font-semibold text-slate-700">
            {page === 'saved' ? 'No saved files yet' : 'No matching files'}
          </p>
          <div className="mt-5">
            {page === 'saved' ? (
              <button
                type="button"
                onClick={onGoToSearch}
                className="neu-btn-primary rounded-xl px-5 py-2 text-xs font-semibold"
              >
                Search Files
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onQueryChange('');
                  onResetFilters();
                }}
                className="neu-btn rounded-xl px-5 py-2 text-xs font-semibold text-slate-700"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
