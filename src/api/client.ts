import type { AppSettings, DiaryEntry, DiaryEntrySummary, LockStatus } from '../types/diary';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      ...(options?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options?.headers || {}),
    },
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(errBody.error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getLockStatus: () => request<LockStatus>('/api/lock/status'),
  unlock: (passcode: string) =>
    request<{ unlocked: boolean }>('/api/lock/unlock', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),
  lock: () => request<{ unlocked: boolean }>('/api/lock/lock', { method: 'POST' }),
  setupLock: (payload: { enabled: boolean; passcode?: string; encryptFiles?: boolean }) =>
    request<{ settings: AppSettings }>('/api/lock/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getSettings: () =>
    request<{ settings: AppSettings; suggestedGoogleDrivePaths: string[] }>('/api/settings'),
  updateSettings: (payload: Partial<AppSettings> & { geminiApiKey?: string }) =>
    request<{ settings: AppSettings }>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  syncMirrorNow: () =>
    request<{ copiedFiles: number; mirrorDir: string | null }>('/api/sync/mirror', {
      method: 'POST',
    }),

  listEntries: () => request<{ entries: DiaryEntrySummary[] }>('/api/entries'),
  getEntry: async (date: string): Promise<DiaryEntry | null> => {
    const res = await fetch(`/api/entries/${date}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('Failed to load diary entry');
    const data = (await res.json()) as { entry: DiaryEntry };
    return data.entry;
  },
  saveEntry: (date: string, entry: DiaryEntry) =>
    request<{ entry: DiaryEntry; mirrored: boolean; mirrorError?: string }>(`/api/entries/${date}`, {
      method: 'PUT',
      body: JSON.stringify(entry),
    }),
  deleteEntry: (date: string) =>
    request<{ deleted: boolean }>(`/api/entries/${date}`, { method: 'DELETE' }),

  uploadMedia: (date: string, file: File | Blob, filename?: string) => {
    const fd = new FormData();
    if (file instanceof File) {
      fd.append('file', file);
    } else {
      fd.append('file', file, filename || `voice-${Date.now()}.webm`);
    }
    return request<{ filename: string; url: string; size: number; mirrored: boolean }>(
      `/api/entries/${date}/media`,
      { method: 'POST', body: fd }
    );
  },

  exportPdf: (date: string, pdfBlob: Blob, customFilename?: string) => {
    const fd = new FormData();
    const fname = customFilename || `${date}.pdf`;
    fd.append('file', pdfBlob, fname);
    if (customFilename) fd.append('filename', fname);
    return request<{
      filename: string;
      primaryPath: string;
      mirrorPath: string | null;
      mirrored: boolean;
    }>(`/api/entries/${date}/export-pdf`, { method: 'POST', body: fd });
  },

  polishText: (text: string) =>
    request<{ polished: string }>('/api/ai/polish', {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
};
