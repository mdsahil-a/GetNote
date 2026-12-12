import type { AcademicResource, Branch, DocumentCounts, UserProfile } from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(
  /\/+$/,
  '',
);

const TOKEN_STORAGE_KEY = 'getnote_auth_token_v1';

export class ApiClientError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.details = details;
  }
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string) {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAuthToken() {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

interface RequestOptions extends RequestInit {
  skipAuthCheck?: boolean;
}

async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { skipAuthCheck = false, headers: customHeaders, body, ...rest } = options;
  const token = getAuthToken();

  const headers = new Headers(customHeaders);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (body && !(body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers,
      body,
    });
  } catch {
    throw new ApiClientError(0, 'Unable to connect to GetNote backend server.');
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    if (response.status === 401 && !skipAuthCheck) {
      clearAuthToken();
      unauthorizedHandler?.();
    }
    const message = payload?.message || `Request failed with status ${response.status}`;
    throw new ApiClientError(response.status, message, payload?.details);
  }

  return payload as T;
}

function buildQueryString(params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '' && value !== 'all') {
      search.set(key, String(value));
    }
  }
  const str = search.toString();
  return str ? `?${str}` : '';
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: UserProfile;
    token: string;
  };
}

export interface DocumentListResponse {
  success: boolean;
  data: {
    documents: AcademicResource[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    counts: DocumentCounts;
  };
}

export const authApi = {
  login(payload: { registerNumber: string; dateOfBirth: string; branch: Branch }) {
    return apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuthCheck: true,
    });
  },

  register(payload: {
    fullName: string;
    registerNumber: string;
    dateOfBirth: string;
    branch: Branch;
    email?: string;
  }) {
    return apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuthCheck: true,
    });
  },

  me() {
    return apiRequest<{ success: boolean; data: { user: UserProfile } }>('/auth/me');
  },

  logout() {
    return apiRequest<{ success: boolean; message: string }>('/auth/logout', {
      method: 'POST',
    });
  },
};

export interface DocumentQueryParams {
  q?: string;
  branch?: string;
  year?: string;
  regulation?: string;
  examYear?: string | number;
  examType?: string;
  sortBy?: string;
  page?: number;
  limit?: number;
}

export const documentsApi = {
  search(params: DocumentQueryParams) {
    return apiRequest<DocumentListResponse>(
      `/documents/search${buildQueryString({
        q: params.q,
        branch: params.branch,
        year: params.year,
        regulation: params.regulation,
        academicYear: params.examYear,
        documentType: params.examType,
        sortBy: params.sortBy,
        page: params.page,
        limit: params.limit ?? 50,
      })}`,
    );
  },

  list(params: DocumentQueryParams = {}) {
    return apiRequest<DocumentListResponse>(
      `/documents${buildQueryString({
        q: params.q,
        branch: params.branch,
        year: params.year,
        regulation: params.regulation,
        academicYear: params.examYear,
        documentType: params.examType,
        sortBy: params.sortBy,
        page: params.page,
        limit: params.limit ?? 50,
      })}`,
    );
  },

  papers(params: DocumentQueryParams = {}) {
    return apiRequest<DocumentListResponse>(
      `/documents/papers${buildQueryString({
        q: params.q,
        branch: params.branch,
        year: params.year,
        regulation: params.regulation,
        academicYear: params.examYear,
        documentType: params.examType,
        sortBy: params.sortBy,
        page: params.page,
        limit: params.limit ?? 50,
      })}`,
    );
  },

  notes(params: DocumentQueryParams = {}) {
    return apiRequest<DocumentListResponse>(
      `/documents/notes${buildQueryString({
        q: params.q,
        branch: params.branch,
        year: params.year,
        regulation: params.regulation,
        academicYear: params.examYear,
        sortBy: params.sortBy,
        page: params.page,
        limit: params.limit ?? 50,
      })}`,
    );
  },

  async fetchPreviewBlobUrl(documentId: string): Promise<string> {
    const token = getAuthToken();
    const response = await fetch(`${API_BASE_URL}/documents/${documentId}/preview`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    if (!response.ok) {
      if (response.status === 401) {
        clearAuthToken();
        unauthorizedHandler?.();
      }
      const errData = await response.json().catch(() => null);
      throw new ApiClientError(
        response.status,
        errData?.message || 'Unable to load PDF preview.',
      );
    }

    const blob = await response.blob();
    return URL.createObjectURL(blob);
  },

  async downloadPdf(documentId: string, fileName: string): Promise<void> {
    const token = getAuthToken();
    const response = await fetch(`${API_BASE_URL}/documents/${documentId}/download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    if (!response.ok) {
      if (response.status === 401) {
        clearAuthToken();
        unauthorizedHandler?.();
      }
      const errData = await response.json().catch(() => null);
      throw new ApiClientError(
        response.status,
        errData?.message || 'Unable to download PDF file.',
      );
    }

    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName || 'document.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  },
};

export const savedApi = {
  list() {
    return apiRequest<{
      success: boolean;
      data: { documents: AcademicResource[]; savedDocumentIds: string[] };
    }>('/saved');
  },

  save(documentId: string) {
    return apiRequest<{
      success: boolean;
      message: string;
      data: { savedDocumentIds: string[] };
    }>(`/saved/${documentId}`, { method: 'POST' });
  },

  remove(documentId: string) {
    return apiRequest<{
      success: boolean;
      message: string;
      data: { savedDocumentIds: string[] };
    }>(`/saved/${documentId}`, { method: 'DELETE' });
  },
};

export const uploadApi = {
  upload(formData: FormData) {
    return apiRequest<{
      success: boolean;
      message: string;
      data: { document: AcademicResource };
    }>('/upload', {
      method: 'POST',
      body: formData,
    });
  },

  myUploads() {
    return apiRequest<{
      success: boolean;
      data: { documents: AcademicResource[] };
    }>('/upload/my-uploads');
  },
};

export const usersApi = {
  getProfile() {
    return apiRequest<{ success: boolean; data: { user: UserProfile } }>('/users/profile');
  },

  updateProfile(payload: { fullName?: string; email?: string | null }) {
    return apiRequest<{
      success: boolean;
      message: string;
      data: { user: UserProfile };
    }>('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
};

export const adminApi = {
  getAll(status?: string) {
    return apiRequest<{
      success: boolean;
      data: { documents: AcademicResource[] };
    }>(`/admin/documents${buildQueryString({ status })}`);
  },

  remove(documentId: string) {
    return apiRequest<{
      success: boolean;
      message: string;
      data: { deletedId: string };
    }>(`/admin/documents/${documentId}`, { method: 'DELETE' });
  },
};

