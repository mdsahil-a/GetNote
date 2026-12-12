import { useCallback, useEffect, useState } from 'react';
import { Eye, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { adminApi, ApiClientError, usersApi } from '../services/api';
import type { AcademicResource, UserProfile } from '../types';

interface ProfilePageProps {
  user: UserProfile;
  savedCount: number;
  onUserUpdated: (user: UserProfile) => void;
  onLogout: () => void;
  onPreview: (resource: AcademicResource) => void;
  onDocumentsMutated: () => void;
  onNotify: (message: string) => void;
}

export function ProfilePage({
  user,
  savedCount,
  onUserUpdated,
  onLogout,
  onPreview,
  onDocumentsMutated,
  onNotify,
}: ProfilePageProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email || '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const [adminDocs, setAdminDocs] = useState<AcademicResource[]>([]);
  const [isLoadingAdmin, setIsLoadingAdmin] = useState(false);

  useEffect(() => {
    setFullName(user.fullName);
    setEmail(user.email || '');
  }, [user]);

  const loadAdminDocuments = useCallback(async () => {
    if (user.role !== 'admin') return;
    setIsLoadingAdmin(true);
    try {
      const res = await adminApi.getAll();
      setAdminDocs(res.data.documents);
    } catch (err) {
      if (err instanceof ApiClientError) {
        onNotify(err.message);
      }
    } finally {
      setIsLoadingAdmin(false);
    }
  }, [user.role, onNotify]);

  useEffect(() => {
    loadAdminDocuments();
  }, [loadAdminDocuments]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await usersApi.updateProfile({
        fullName: fullName.trim(),
        email: email.trim() || null,
      });
      onUserUpdated(res.data.user);
      onNotify('Profile updated');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Failed to update profile.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (docId: string) => {
    try {
      await adminApi.remove(docId);
      onNotify('Document deleted');
      await loadAdminDocuments();
      onDocumentsMutated();
    } catch (err) {
      onNotify(err instanceof ApiClientError ? err.message : 'Delete failed');
    }
  };

  const joinedDate = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '—';

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
          Student Profile
        </h1>
        <button
          type="button"
          onClick={onLogout}
          className="neu-btn inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold text-rose-600"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      <div className="neu-raised space-y-6 rounded-3xl p-6 sm:p-8">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="neu-inset-sm rounded-2xl p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">Registration No</p>
            <p className="mt-1 font-mono text-sm font-bold text-slate-800">
              {user.registerNumber}
            </p>
          </div>
          <div className="neu-inset-sm rounded-2xl p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">Branch</p>
            <p className="mt-1 text-sm font-bold text-slate-800">{user.branch}</p>
          </div>
          <div className="neu-inset-sm rounded-2xl p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">Saved Files</p>
            <p className="mt-1 text-sm font-bold text-purple-700">{savedCount}</p>
          </div>
          <div className="neu-inset-sm rounded-2xl p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">Joined</p>
            <p className="mt-1 text-sm font-bold text-slate-800">{joinedDate}</p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-fullname"
                className="mb-2 block text-xs font-semibold text-slate-500"
              >
                Full Name
              </label>
              <input
                id="profile-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="neu-inset-sm w-full rounded-2xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="mb-2 block text-xs font-semibold text-slate-500"
              >
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@college.edu"
                className="neu-inset-sm w-full rounded-2xl px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          </div>

          {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

          <div className="flex items-center justify-between pt-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              Role: <strong className="uppercase text-slate-700">{user.role}</strong>
            </span>
            <button
              type="submit"
              disabled={isSaving}
              className="neu-btn-primary rounded-2xl px-6 py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      {user.role === 'admin' && (
        <section className="neu-raised mt-8 rounded-3xl p-6 sm:p-8">
          <div className="mb-5 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-purple-700" />
            <h2 className="font-display text-lg font-bold text-slate-800">
              Manage Documents
            </h2>
          </div>

          {isLoadingAdmin ? (
            <p className="py-6 text-center text-xs font-medium text-slate-500">
              Loading documents...
            </p>
          ) : adminDocs.length === 0 ? (
            <p className="py-6 text-center text-xs font-medium text-slate-500">
              No documents found.
            </p>
          ) : (
            <div className="space-y-3">
              {adminDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="neu-inset-sm flex flex-col justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700">
                        {doc.resourceType === 'paper' ? 'Paper' : 'Notes'}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {doc.branch} · {doc.year} · {doc.regulation}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-slate-800">
                      {doc.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      Uploaded by {doc.uploaderName} ({doc.fileSize})
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onPreview(doc)}
                      className="neu-btn inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(doc.id)}
                      aria-label="Delete document"
                      className="neu-btn inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
