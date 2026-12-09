import { useEffect, useMemo, useState } from 'react';
import { CollectionPage } from './components/CollectionPage';
import { PreviewModal } from './components/PreviewModal';
import { SearchPage } from './components/SearchPage';
import { Sidebar } from './components/Sidebar';
import { UploadPage } from './components/UploadPage';
import { INITIAL_RESOURCES } from './data/mockResources';
import type { AcademicResource, FilterState, PageId, UploaderRole } from './types';
import { searchResources } from './utils/smartSearch';

const DEFAULT_FILTERS: FilterState = {
  kind: 'all',
  regulation: 'all',
  year: 'all',
  branch: 'all',
  examType: 'all',
  examYear: 'all',
  onlyVerified: false,
  onlyBookmarked: false,
  sortBy: 'relevance',
};

const STORAGE_BOOKMARKS_KEY = 'getnote_bookmarks_v1';

export function App() {
  const [activePage, setActivePage] = useState<PageId>('search');
  const [resources, setResources] = useState<AcademicResource[]>(INITIAL_RESOURCES);
  const [searchQuery, setSearchQuery] = useState('');
  const [collectionQuery, setCollectionQuery] = useState('');
  const [collectionFilters, setCollectionFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [currentRole, setCurrentRole] = useState<UploaderRole>('Student');

  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_BOOKMARKS_KEY);
      if (saved) return new Set(JSON.parse(saved) as string[]);
    } catch {
      // Ignore storage errors
    }
    return new Set(['qp-it-automata-mid1-2025']);
  });

  const [previewResourceId, setPreviewResourceId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BOOKMARKS_KEY, JSON.stringify(Array.from(bookmarkedIds)));
    } catch {
      // Ignore storage errors
    }
  }, [bookmarkedIds]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const availableYears = useMemo(() => {
    const years = Array.from(new Set(resources.map((r) => r.examYear)));
    return years.sort((a, b) => b - a);
  }, [resources]);

  const papersCount = useMemo(
    () => resources.filter((r) => r.kind === 'question_paper').length,
    [resources],
  );
  const notesCount = useMemo(
    () => resources.filter((r) => r.kind === 'subject_notes').length,
    [resources],
  );

  const homeSearch = useMemo(
    () => searchResources(resources, searchQuery, DEFAULT_FILTERS, bookmarkedIds),
    [resources, searchQuery, bookmarkedIds],
  );

  const effectiveCollectionFilters = useMemo<FilterState>(() => {
    if (activePage === 'papers') {
      return { ...collectionFilters, kind: 'question_paper', onlyBookmarked: false };
    }
    if (activePage === 'notes') {
      return { ...collectionFilters, kind: 'subject_notes', examType: 'all', onlyBookmarked: false };
    }
    if (activePage === 'saved') {
      return { ...collectionFilters, kind: 'all', onlyBookmarked: true };
    }
    return collectionFilters;
  }, [activePage, collectionFilters]);

  const collectionSearch = useMemo(
    () => searchResources(resources, collectionQuery, effectiveCollectionFilters, bookmarkedIds),
    [resources, collectionQuery, effectiveCollectionFilters, bookmarkedIds],
  );

  const previewResource = useMemo(
    () => resources.find((r) => r.id === previewResourceId) ?? null,
    [resources, previewResourceId],
  );

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    setCollectionQuery('');
    setCollectionFilters(DEFAULT_FILTERS);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleBookmark = (id: string) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        setToastMessage('Removed from Saved');
      } else {
        next.add(id);
        setToastMessage('Saved');
      }
      return next;
    });
  };

  const handlePreview = (resource: AcademicResource) => {
    setResources((prev) =>
      prev.map((item) => (item.id === resource.id ? { ...item, views: item.views + 1 } : item)),
    );
    setPreviewResourceId(resource.id);
  };

  const handleDownload = (resource: AcademicResource) => {
    setResources((prev) =>
      prev.map((item) =>
        item.id === resource.id ? { ...item, downloads: item.downloads + 1 } : item,
      ),
    );

    if (resource.fileUrl) {
      const link = document.createElement('a');
      link.href = resource.fileUrl;
      link.download = resource.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const lines = [
        `${resource.title}`,
        `${resource.subject} (${resource.subjectCode})`,
        `${resource.regulation} | ${resource.year} ${resource.branch} | ${resource.examMonth}`,
        '',
        ...resource.previewContent.sections.flatMap((section) => [
          section.heading,
          ...section.items,
          '',
        ]),
      ];

      const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = resource.fileName.replace(/\.pdf$/i, '.txt');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }

    setToastMessage(`Downloading ${resource.fileName}`);
  };

  const handleUpload = (newResource: AcademicResource) => {
    setResources((prev) => [newResource, ...prev]);
    setToastMessage(`Uploaded ${newResource.title}`);
    setActivePage(newResource.kind === 'question_paper' ? 'papers' : 'notes');
    setCollectionQuery('');
    setCollectionFilters(DEFAULT_FILTERS);
  };

  return (
    <div className="neu-surface min-h-screen text-slate-800">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        savedCount={bookmarkedIds.size}
        papersCount={papersCount}
        notesCount={notesCount}
        currentRole={currentRole}
        onRoleChange={(role) => {
          setCurrentRole(role);
          setToastMessage(`${role} mode`);
        }}
      />

      <main className="min-h-screen pb-24 md:pb-10 md:pl-24">
        {activePage === 'search' && (
          <SearchPage
            query={searchQuery}
            onQueryChange={setSearchQuery}
            results={homeSearch.results}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onPreview={handlePreview}
            onDownload={handleDownload}
            onOpenUpload={() => handleNavigate('upload')}
          />
        )}

        {(activePage === 'papers' || activePage === 'notes' || activePage === 'saved') && (
          <CollectionPage
            page={activePage}
            query={collectionQuery}
            onQueryChange={setCollectionQuery}
            filters={collectionFilters}
            onFiltersChange={setCollectionFilters}
            onResetFilters={() => setCollectionFilters(DEFAULT_FILTERS)}
            results={collectionSearch.results}
            availableYears={availableYears}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onPreview={handlePreview}
            onDownload={handleDownload}
            onGoToSearch={() => handleNavigate('search')}
          />
        )}

        {activePage === 'upload' && (
          <UploadPage
            key={currentRole}
            defaultRole={currentRole}
            onUpload={handleUpload}
            onCancel={() => handleNavigate('search')}
          />
        )}
      </main>

      <PreviewModal
        resource={previewResource}
        isBookmarked={previewResource ? bookmarkedIds.has(previewResource.id) : false}
        onClose={() => setPreviewResourceId(null)}
        onToggleBookmark={handleToggleBookmark}
        onDownload={handleDownload}
      />

      {toastMessage && (
        <div className="neu-raised fixed right-5 bottom-20 z-50 rounded-2xl px-4 py-2.5 text-xs font-semibold text-slate-700 md:bottom-5">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default App;
