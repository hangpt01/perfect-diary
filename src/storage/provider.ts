import type {
  AppSettings,
  DiaryEntry,
  DiaryEntrySummary,
  LockStatus,
} from '../types/diary';
import { api as localApi } from '../api/client';
import { googleDriveStorage } from './googleDrive';

export type StorageMode = 'local' | 'gdrive';

let currentMode: StorageMode = 'local';

export function getStorageMode(): StorageMode {
  return currentMode;
}

export function setStorageMode(mode: StorageMode) {
  currentMode = mode;
}

/**
 * Automatically detects whether the local Node storage server (`npm run dev`) is running.
 * - On Mac with `npm run dev`: uses 'local' mode (still lets you switch to Google Drive Cloud mode anytime).
 * - On GitHub Pages / Vercel / iPad / iPhone: automatically boots into 'gdrive' Cloud Mode!
 */
export async function detectInitialMode(): Promise<StorageMode> {
  const isLocalHost =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (!isLocalHost) {
    currentMode = 'gdrive';
    return 'gdrive';
  }
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1200);
    const res = await fetch('/api/lock/status', { signal: controller.signal });
    window.clearTimeout(timer);
    if (res.ok) {
      currentMode = 'local';
      return 'local';
    }
  } catch {
    // Local server not reachable -> fall back to Google Drive Cloud Mode
  }
  currentMode = 'gdrive';
  return 'gdrive';
}

export const storage = {
  isCloudSignedIn: () => googleDriveStorage.isSignedIn(),
  tryRestoreCloudSession: () => googleDriveStorage.tryRestoreSession(),
  getCloudEmail: () => googleDriveStorage.getUserEmail(),
  signInCloud: (clientId?: string, opts?: { switchAccount?: boolean }) =>
    googleDriveStorage.signIn(clientId, opts),
  signOutCloud: (forgetAccount = false) => googleDriveStorage.signOut(forgetAccount),
  clearCloudCaches: () => googleDriveStorage.clearDataCaches(),
  prefetchEntries: async (dates: string[]) => {
    if (currentMode === 'gdrive') {
      await googleDriveStorage.prefetchDates(dates);
    }
  },

  getLockStatus: async (): Promise<LockStatus> =>
    currentMode === 'gdrive' ? googleDriveStorage.getLockStatus() : localApi.getLockStatus(),

  unlock: async (passcode: string) =>
    currentMode === 'gdrive' ? googleDriveStorage.unlock(passcode) : localApi.unlock(passcode),

  lock: async () => (currentMode === 'gdrive' ? googleDriveStorage.lock() : localApi.lock()),

  setupLock: async (payload: { enabled: boolean; passcode?: string; encryptFiles?: boolean }) =>
    currentMode === 'gdrive'
      ? googleDriveStorage.setupLock(payload)
      : localApi.setupLock(payload),

  getSettings: async () =>
    currentMode === 'gdrive' ? googleDriveStorage.getSettings() : localApi.getSettings(),

  updateSettings: async (payload: Partial<AppSettings> & { geminiApiKey?: string }) =>
    currentMode === 'gdrive'
      ? googleDriveStorage.updateSettings(payload)
      : localApi.updateSettings(payload),

  syncMirrorNow: async () =>
    currentMode === 'gdrive'
      ? { copiedFiles: 0, mirrorDir: 'Google Drive (Direct Cloud Sync)' }
      : localApi.syncMirrorNow(),

  listEntries: async (forceRefresh = false): Promise<{ entries: DiaryEntrySummary[] }> =>
    currentMode === 'gdrive'
      ? googleDriveStorage.listEntries(forceRefresh)
      : localApi.listEntries(),

  getEntry: async (date: string, forceRefresh = false): Promise<DiaryEntry | null> =>
    currentMode === 'gdrive'
      ? googleDriveStorage.getEntry(date, forceRefresh)
      : localApi.getEntry(date),

  saveEntry: async (date: string, entry: DiaryEntry) =>
    currentMode === 'gdrive'
      ? googleDriveStorage.saveEntry(date, entry)
      : localApi.saveEntry(date, entry),

  uploadMedia: async (date: string, file: File | Blob, filename?: string) =>
    currentMode === 'gdrive'
      ? googleDriveStorage.uploadMedia(date, file, filename)
      : localApi.uploadMedia(date, file, filename),

  resolveMediaUrl: async (date: string, filename: string): Promise<string | null> => {
    if (currentMode === 'gdrive') {
      return googleDriveStorage.resolveMediaUrl(date, filename);
    }
    return `/media/${date}/${encodeURIComponent(filename)}`;
  },

  exportPdf: async (date: string, pdfBlob: Blob, customFilename?: string) =>
    currentMode === 'gdrive'
      ? googleDriveStorage.exportPdf(date, pdfBlob, customFilename)
      : localApi.exportPdf(date, pdfBlob, customFilename),

  polishText: async (text: string) =>
    currentMode === 'gdrive' ? googleDriveStorage.polishText(text) : localApi.polishText(text),
};
