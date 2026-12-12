import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthPage } from './components/AuthPage';
import { CollectionPage } from './components/CollectionPage';
import { PreviewModal } from './components/PreviewModal';
import { ProfilePage } from './components/ProfilePage';
import { SearchPage } from './components/SearchPage';
import { Sidebar } from './components/Sidebar';
import { UploadPage } from './components/UploadPage';
import {
  ApiClientError,
  authApi,
  clearAuthToken,
  documentsApi,
  getAuthToken,
  savedApi,
  setUnauthorizedHandler,
} from './services/api';
import type {
  AcademicResource,
  DocumentCounts,
  FilterState,
  PageId,
  UserProfile,
} from './types';
import { searchResources, type SearchResultItem } from './utils/smartSearch';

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

function toSearchResultItems(docs: AcademicResource[]): SearchResultItem[] {
  return docs.map((resource) => ({
    resource,
    score: 100,
    isExactMatch: true,
    matchedFields: [],
  }));
}

export function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState<boolean>(() => Boolean(getAuthToken()));

  const [activePage, setActivePage] = useState<PageId>('search');
  const [counts, setCounts] = useState<DocumentCounts>({ papers: 0, notes: 0, total: 0 });
  const [availableYears, setAvailableYears] = useState<number[]>([2025, 2024, 2023]);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<AcademicResource[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [collectionQuery, setCollectionQuery] = useState('');
  const [collectionFilters, setCollectionFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [collectionDocs, setCollectionDocs] = useState<AcademicResource[]>([]);
  const [isLoadingCollection, setIsLoadingCollection] = useState(false);
  const [collectionError, setCollectionError] = useState<string | null>(null);

  const [savedDocs, setSavedDocs] = useState<AcademicResource[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());

  const [previewResource, setPreviewResource] = useState<AcademicResource | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const resetSessionState = useCallback(() => {
    setCurrentUser(null);
    setSearchQuery('');
    setSearchResults([]);
    setCollectionDocs([]);
    setSavedDocs([]);
    setBookmarkedIds(new Set());
    setCounts({ papers: 0, notes: 0, total: 0 });
    setPreviewResource(null);
    setActivePage('search');
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      resetSessionState();
      setToastMessage('Session expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [resetSessionState]);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setIsCheckingSession(false);
      return;
    }

    authApi
      .me()
      .then((res) => {
        setCurrentUser(res.data.user);
      })
      .catch(() => {
        clearAuthToken();
        setCurrentUser(null);
      })
      .finally(() => {
        setIsCheckingSession(false);
      });
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const refreshMetadataAndSaved = useCallback(async () => {
    if (!currentUser) return;
    try {
      const [docsRes, savedRes] = await Promise.all([
        documentsApi.list({ limit: 50 }),
        savedApi.list(),
      ]);

      setCounts(docsRes.data.counts);
      const years = Array.from(
        new Set(docsRes.data.documents.map((d) => d.examYear).filter((y) => Number.isFinite(y))),
      ).sort((a, b) => b - a);
      if (years.length > 0) {
        setAvailableYears(years);
      }

      setSavedDocs(savedRes.data.documents);
      setBookmarkedIds(new Set(savedRes.data.savedDocumentIds));
    } catch (err) {
      if (err instanceof ApiClientError && err.status !== 401) {
        setToastMessage(err.message);
      }
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      refreshMetadataAndSaved();
    }
  }, [currentUser, refreshMetadataAndSaved]);

  // Backend search on SearchPage
  useEffect(() => {
    if (!currentUser || activePage !== 'search') return;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    setSearchError(null);

    const timer = window.setTimeout(async () => {
      try {
        const res = await documentsApi.search({ q: trimmed });
        if (cancelled) return;
        setSearchResults(res.data.documents);
        setCounts(res.data.counts);
      } catch (err) {
        if (cancelled) return;
        setSearchError(
          err instanceof ApiClientError ? err.message : 'Failed to search documents.',
        );
      } finally {
        if (!cancelled) {
          setIsSearching(false);
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [currentUser, activePage, searchQuery]);

  // Backend fetch for Papers / Notes / Saved pages
  const loadCollection = useCallback(async () => {
    if (!currentUser) return;
    if (activePage !== 'papers' && activePage !== 'notes' && activePage !== 'saved') return;

    setIsLoadingCollection(true);
    setCollectionError(null);

    try {
      if (activePage === 'saved') {
        const savedRes = await savedApi.list();
        setSavedDocs(savedRes.data.documents);
        setBookmarkedIds(new Set(savedRes.data.savedDocumentIds));
      } else {
        const params = {
          q: collectionQuery.trim() || undefined,
          branch: collectionFilters.branch,
          year: collectionFilters.year,
          regulation: collectionFilters.regulation,
          examYear: collectionFilters.examYear,
          examType: activePage === 'papers' ? collectionFilters.examType : undefined,
          sortBy: collectionFilters.sortBy,
        };
        const res =
          activePage === 'papers'
            ? await documentsApi.papers(params)
            : await documentsApi.notes(params);

        setCollectionDocs(res.data.documents);
        setCounts(res.data.counts);
      }
    } catch (err) {
      setCollectionError(
        err instanceof ApiClientError ? err.message : 'Unable to load files from server.',
      );
    } finally {
      setIsLoadingCollection(false);
    }
  }, [currentUser, activePage, collectionQuery, collectionFilters]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadCollection();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadCollection]);

  const savedFilteredResults = useMemo(() => {
    if (activePage !== 'saved') return [];
    const effectiveFilters: FilterState = {
      ...collectionFilters,
      kind: 'all',
      onlyBookmarked: true,
    };
    return searchResources(savedDocs, collectionQuery, effectiveFilters, bookmarkedIds).results;
  }, [activePage, savedDocs, collectionQuery, collectionFilters, bookmarkedIds]);

  const activeCollectionResults = useMemo(() => {
    if (activePage === 'saved') return savedFilteredResults;
    return toSearchResultItems(collectionDocs);
  }, [activePage, savedFilteredResults, collectionDocs]);

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    setCollectionQuery('');
    setCollectionFilters(DEFAULT_FILTERS);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleBookmark = async (id: string) => {
    const wasBookmarked = bookmarkedIds.has(id);
    try {
      const res = wasBookmarked ? await savedApi.remove(id) : await savedApi.save(id);
      setBookmarkedIds(new Set(res.data.savedDocumentIds));
      setToastMessage(wasBookmarked ? 'Removed from Saved' : 'Saved');
      const savedListRes = await savedApi.list();
      setSavedDocs(savedListRes.data.documents);
    } catch (err) {
      setToastMessage(err instanceof ApiClientError ? err.message : 'Unable to update Saved.');
    }
  };

  const handlePreview = (resource: AcademicResource) => {
    setPreviewResource(resource);
  };

  const handleDownload = async (resource: AcademicResource) => {
    try {
      setToastMessage(`Downloading ${resource.fileName}`);
      await documentsApi.downloadPdf(resource.id, resource.fileName);

      const bump = (list: AcademicResource[]) =>
        list.map((item) =>
          item.id === resource.id ? { ...item, downloads: item.downloads + 1 } : item,
        );
      setSearchResults(bump);
      setCollectionDocs(bump);
      setSavedDocs(bump);
    } catch (err) {
      setToastMessage(err instanceof ApiClientError ? err.message : 'Download failed.');
    }
  };

  const handleUploaded = (newResource: AcademicResource) => {
    setToastMessage(`Uploaded "${newResource.title}"`);
    void refreshMetadataAndSaved();
  };

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session regardless of network failure
    }
    clearAuthToken();
    resetSessionState();
    setToastMessage('Signed out');
  };

  if (isCheckingSession) {
    return (
      <div className="neu-surface flex min-h-screen items-center justify-center text-slate-600">
        <div className="neu-raised rounded-3xl px-8 py-6 text-sm font-semibold">
          Loading GetNote...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <AuthPage
        onAuthenticated={(user) => {
          setCurrentUser(user);
          setActivePage('search');
          setToastMessage(`Welcome, ${user.fullName}`);
        }}
      />
    );
  }

  return (
    <div className="neu-surface min-h-screen text-slate-800">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        savedCount={bookmarkedIds.size}
        papersCount={counts.papers}
        notesCount={counts.notes}
        userName={currentUser.fullName}
      />

      <main className="min-h-screen pb-24 md:pb-10 md:pl-24">
        {activePage === 'search' && (
          <SearchPage
            query={searchQuery}
            onQueryChange={setSearchQuery}
            results={toSearchResultItems(searchResults)}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onPreview={handlePreview}
            onDownload={handleDownload}
            onOpenUpload={() => handleNavigate('upload')}
            isLoading={isSearching}
            errorMessage={searchError}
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
            results={activeCollectionResults}
            availableYears={availableYears}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onPreview={handlePreview}
            onDownload={handleDownload}
            onGoToSearch={() => handleNavigate('search')}
            isLoading={isLoadingCollection}
            errorMessage={collectionError}
          />
        )}

        {activePage === 'upload' && (
          <UploadPage
            defaultBranch={currentUser.branch}
            onUploaded={handleUploaded}
            onCancel={() => handleNavigate('search')}
          />
        )}

        {activePage === 'profile' && (
          <ProfilePage
            user={currentUser}
            savedCount={bookmarkedIds.size}
            onUserUpdated={setCurrentUser}
            onLogout={handleLogout}
            onPreview={handlePreview}
            onDocumentsMutated={refreshMetadataAndSaved}
            onNotify={setToastMessage}
          />
        )}
      </main>

      <PreviewModal
        resource={previewResource}
        isBookmarked={previewResource ? bookmarkedIds.has(previewResource.id) : false}
        onClose={() => setPreviewResource(null)}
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
