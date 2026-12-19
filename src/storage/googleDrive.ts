import type {
  AppSettings,
  DiaryEntry,
  DiaryEntrySummary,
  LockStatus,
} from '../types/diary';
import { DEFAULT_FAVORITE_PRESETS } from '../data/themes';
import {
  webDecryptString,
  webDeriveAesKey,
  webEncryptString,
  webHashPasscode,
  webVerifyPasscode,
} from '../utils/webCrypto';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const CLIENT_ID_STORAGE_KEY = 'perfect_diary_google_client_id';
const SESSION_STORAGE_KEY = 'perfect_diary_gdrive_session';
const SAVED_EMAIL_KEY = 'perfect_diary_gdrive_email';
const ROOT_FOLDER_NAME = 'Perfect Diary';

interface CloudStoredSettings extends AppSettings {
  passcodeSalt?: string;
  passcodeHash?: string;
  geminiApiKey?: string;
}

interface StoredSession {
  accessToken: string;
  tokenExpiresAt: number;
  userEmail: string | null;
}

interface GoogleTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (opts?: { prompt?: string; hint?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            hint?: string;
            callback: (resp: GoogleTokenResponse) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => GoogleTokenClient;
          revoke?: (token: string, cb?: () => void) => void;
        };
      };
    };
  }
}

function defaultCloudSettings(): CloudStoredSettings {
  return {
    primaryDir: 'Google Drive / Perfect Diary',
    mirrorDir: '',
    transitionMode: 'page-turn',
    defaultPresetId: 'botanical',
    defaultFontId: 'dancing',
    favoritePresets: [...DEFAULT_FAVORITE_PRESETS],
    coverPresetId: 'pastel-pink',
    coverTitle: 'Perfect Diary',
    coverSubtitle: 'Little moments & memories',
    saveVoiceAudioByDefault: false,
    lockEnabled: false,
    encryptFiles: false,
    autoLockMinutes: 15,
    aiProvider: 'none',
    geminiApiKeyConfigured: false,
    whisperUrl: '',
  };
}

let gisScriptPromise: Promise<void> | null = null;
function loadGisScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!gisScriptPromise) {
    gisScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Could not load Google Sign-In script'));
      document.head.appendChild(script);
    });
  }
  return gisScriptPromise;
}

export function getConfiguredGoogleClientId(): string {
  const fromEnv = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim();
  if (fromEnv) return fromEnv;
  return localStorage.getItem(CLIENT_ID_STORAGE_KEY)?.trim() || '';
}

export function setStoredGoogleClientId(clientId: string) {
  const trimmed = clientId.trim();
  if (trimmed) localStorage.setItem(CLIENT_ID_STORAGE_KEY, trimmed);
  else localStorage.removeItem(CLIENT_ID_STORAGE_KEY);
}

export function getRememberedGoogleEmail(): string | null {
  return localStorage.getItem(SAVED_EMAIL_KEY)?.trim() || null;
}

class GoogleDriveStorage {
  private accessToken: string | null = null;
  private tokenExpiresAt = 0;
  private userEmail: string | null = null;
  private sessionInitialized = false;

  private rootFolderId: string | null = null;
  private entriesFolderId: string | null = null;
  private pdfsFolderId: string | null = null;
  private dayFolderCache = new Map<string, { dayId: string; mediaId: string }>();
  private mediaUrlCache = new Map<string, string>(); // key: "date/filename" -> blob URL

  // Fast in-memory caches so flipping back and forth between days is 0ms instant!
  private entryCache = new Map<string, DiaryEntry | null>();
  private summariesCache: DiaryEntrySummary[] | null = null;

  private settings: CloudStoredSettings = defaultCloudSettings();
  private unlocked = true;
  private aesKey: CryptoKey | null = null;

  private persistSession() {
    if (this.accessToken && this.tokenExpiresAt > Date.now()) {
      const payload: StoredSession = {
        accessToken: this.accessToken,
        tokenExpiresAt: this.tokenExpiresAt,
        userEmail: this.userEmail,
      };
      try {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
        if (this.userEmail) {
          localStorage.setItem(SAVED_EMAIL_KEY, this.userEmail);
        }
      } catch {
        // ignore storage quota
      }
    }
  }

  private clearPersistedToken() {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  isSignedIn(): boolean {
    return Boolean(this.accessToken && Date.now() < this.tokenExpiresAt - 60_000);
  }

  getUserEmail(): string | null {
    return this.userEmail || getRememberedGoogleEmail();
  }

  /**
   * Restores a still-valid saved Google Drive session on page reload so users
   * don't have to pick their Google account again on every refresh!
   */
  async tryRestoreSession(): Promise<boolean> {
    if (this.isSignedIn() && this.sessionInitialized) return true;
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return false;
      const saved = JSON.parse(raw) as StoredSession;
      if (!saved.accessToken || Date.now() >= saved.tokenExpiresAt - 60_000) {
        this.clearPersistedToken();
        return false;
      }
      this.accessToken = saved.accessToken;
      this.tokenExpiresAt = saved.tokenExpiresAt;
      this.userEmail = saved.userEmail;

      await this.ensureBaseFolders();
      await this.loadCloudSettings();
      this.sessionInitialized = true;
      return true;
    } catch {
      this.accessToken = null;
      this.tokenExpiresAt = 0;
      this.clearPersistedToken();
      return false;
    }
  }

  async signIn(
    clientIdOverride?: string,
    opts?: { switchAccount?: boolean }
  ): Promise<{ email: string | null }> {
    const clientId = (clientIdOverride || getConfiguredGoogleClientId()).trim();
    if (!clientId) {
      throw new Error('Please enter a Google OAuth Client ID first (free setup takes ~2 minutes).');
    }
    if (clientIdOverride) setStoredGoogleClientId(clientId);

    await loadGisScript();
    if (!window.google?.accounts?.oauth2) {
      throw new Error('Google Sign-In failed to initialize.');
    }

    const rememberedEmail = opts?.switchAccount ? undefined : getRememberedGoogleEmail() || undefined;

    const token = await new Promise<GoogleTokenResponse>((resolve, reject) => {
      const client = window.google!.accounts!.oauth2!.initTokenClient({
        client_id: clientId,
        scope: DRIVE_SCOPE,
        ...(rememberedEmail ? { hint: rememberedEmail } : {}),
        callback: (resp) => {
          if (resp.error) reject(new Error(resp.error_description || resp.error));
          else resolve(resp);
        },
        error_callback: (err) => {
          reject(new Error(err.message || err.type || 'Sign-in cancelled'));
        },
      });
      // When we remember the user's email, pass prompt: '' + hint so Google skips
      // the full account chooser & consent dialog whenever possible!
      client.requestAccessToken({
        prompt: opts?.switchAccount ? 'select_account' : '',
        ...(rememberedEmail ? { hint: rememberedEmail } : {}),
      });
    });

    if (!token.access_token) throw new Error('No access token returned from Google');
    this.accessToken = token.access_token;
    this.tokenExpiresAt = Date.now() + (token.expires_in || 3500) * 1000;

    try {
      const about = await this.driveJson<{ user?: { emailAddress?: string } }>(
        `${DRIVE_API}/about?fields=user(emailAddress,displayName)`
      );
      this.userEmail = about.user?.emailAddress || rememberedEmail || null;
    } catch {
      this.userEmail = rememberedEmail || null;
    }

    this.persistSession();
    this.clearDataCaches();
    await this.ensureBaseFolders();
    await this.loadCloudSettings();
    this.sessionInitialized = true;
    return { email: this.userEmail };
  }

  clearDataCaches() {
    this.entryCache.clear();
    this.summariesCache = null;
  }

  signOut(forgetAccount = false) {
    if (this.accessToken && window.google?.accounts?.oauth2?.revoke) {
      try {
        window.google.accounts.oauth2.revoke(this.accessToken);
      } catch {
        // ignore
      }
    }
    this.accessToken = null;
    this.tokenExpiresAt = 0;
    this.sessionInitialized = false;
    this.clearPersistedToken();
    if (forgetAccount) {
      this.userEmail = null;
      try {
        localStorage.removeItem(SAVED_EMAIL_KEY);
      } catch {
        // ignore
      }
    }
    this.rootFolderId = null;
    this.entriesFolderId = null;
    this.pdfsFolderId = null;
    this.dayFolderCache.clear();
    this.clearDataCaches();
    this.mediaUrlCache.forEach((url) => URL.revokeObjectURL(url));
    this.mediaUrlCache.clear();
    this.aesKey = null;
    this.unlocked = true;
  }

  private async authFetch(url: string, init?: RequestInit): Promise<Response> {
    if (!this.accessToken) throw new Error('Please sign in with Google Drive first.');
    const res = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        ...(init?.headers || {}),
      },
    });
    if (res.status === 401) {
      this.accessToken = null;
      this.clearPersistedToken();
      throw new Error('Google Drive session expired — please tap Sign in again.');
    }
    if (!res.ok) {
      const txt = await res.text().catch(() => res.statusText);
      throw new Error(`Google Drive error (${res.status}): ${txt.slice(0, 180)}`);
    }
    return res;
  }

  private async driveJson<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await this.authFetch(url, init);
    return res.json() as Promise<T>;
  }

  private async findFile(name: string, parentId?: string, mimeType?: string): Promise<string | null> {
    const clauses = [`name = '${name.replace(/'/g, "\\'")}'`, 'trashed = false'];
    if (parentId) clauses.push(`'${parentId}' in parents`);
    if (mimeType) clauses.push(`mimeType = '${mimeType}'`);
    const q = encodeURIComponent(clauses.join(' and '));
    const data = await this.driveJson<{ files: Array<{ id: string }> }>(
      `${DRIVE_API}/files?q=${q}&fields=files(id)&pageSize=1`
    );
    return data.files[0]?.id || null;
  }

  private async ensureFolder(name: string, parentId?: string): Promise<string> {
    const existing = await this.findFile(name, parentId, FOLDER_MIME);
    if (existing) return existing;
    const created = await this.driveJson<{ id: string }>(`${DRIVE_API}/files`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        mimeType: FOLDER_MIME,
        ...(parentId ? { parents: [parentId] } : {}),
      }),
    });
    return created.id;
  }

  private async ensureBaseFolders() {
    if (!this.rootFolderId) {
      this.rootFolderId = await this.ensureFolder(ROOT_FOLDER_NAME);
    }
    if (!this.entriesFolderId || !this.pdfsFolderId) {
      const [entriesId, pdfsId] = await Promise.all([
        this.entriesFolderId ? Promise.resolve(this.entriesFolderId) : this.ensureFolder('entries', this.rootFolderId),
        this.pdfsFolderId ? Promise.resolve(this.pdfsFolderId) : this.ensureFolder('PDFs', this.rootFolderId),
      ]);
      this.entriesFolderId = entriesId;
      this.pdfsFolderId = pdfsId;
    }
  }

  private async ensureDayFolders(date: string): Promise<{ dayId: string; mediaId: string }> {
    const cached = this.dayFolderCache.get(date);
    if (cached) return cached;
    await this.ensureBaseFolders();
    const dayId = await this.ensureFolder(date, this.entriesFolderId!);
    const mediaId = await this.ensureFolder('media', dayId);
    const pair = { dayId, mediaId };
    this.dayFolderCache.set(date, pair);
    return pair;
  }

  private async upsertFile(
    parentId: string,
    filename: string,
    content: Blob | string,
    mimeType: string
  ): Promise<string> {
    const existingId = await this.findFile(filename, parentId);
    const blob = typeof content === 'string' ? new Blob([content], { type: mimeType }) : content;

    if (existingId) {
      await this.authFetch(`${DRIVE_UPLOAD}/files/${existingId}?uploadType=media`, {
        method: 'PATCH',
        headers: { 'Content-Type': mimeType },
        body: blob,
      });
      return existingId;
    }

    const boundary = `perfect_diary_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    const metadata = JSON.stringify({ name: filename, parents: [parentId], mimeType });
    const body = new Blob(
      [
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`,
        `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
        blob,
        `\r\n--${boundary}--`,
      ],
      { type: `multipart/related; boundary=${boundary}` }
    );
    const created = await this.driveJson<{ id: string }>(
      `${DRIVE_UPLOAD}/files?uploadType=multipart&fields=id`,
      { method: 'POST', body }
    );
    return created.id;
  }

  private async deleteFileIfExists(parentId: string, filename: string) {
    const id = await this.findFile(filename, parentId);
    if (id) {
      await this.authFetch(`${DRIVE_API}/files/${id}`, { method: 'DELETE' }).catch(() => {});
    }
  }

  private async downloadText(fileId: string): Promise<string> {
    const res = await this.authFetch(`${DRIVE_API}/files/${fileId}?alt=media`);
    return res.text();
  }

  // --- Settings & Lock ---
  private async loadCloudSettings() {
    await this.ensureBaseFolders();
    const id = await this.findFile('settings.json', this.rootFolderId!);
    if (id) {
      try {
        const raw = await this.downloadText(id);
        this.settings = { ...defaultCloudSettings(), ...JSON.parse(raw) };
      } catch {
        this.settings = defaultCloudSettings();
      }
    } else {
      this.settings = defaultCloudSettings();
    }
    this.unlocked = !this.settings.lockEnabled;
    if (this.unlocked) this.aesKey = null;
  }

  private async saveCloudSettings() {
    await this.ensureBaseFolders();
    await this.upsertFile(
      this.rootFolderId!,
      'settings.json',
      JSON.stringify(this.settings, null, 2),
      'application/json'
    );
  }

  private toPublicSettings(): AppSettings {
    const { passcodeSalt: _s, passcodeHash: _h, geminiApiKey, ...rest } = this.settings;
    return {
      ...rest,
      primaryDir: this.userEmail
        ? `Google Drive (${this.userEmail}) / Perfect Diary`
        : 'Google Drive / Perfect Diary',
      geminiApiKeyConfigured: Boolean(geminiApiKey),
    };
  }

  getLockStatus(): LockStatus {
    return {
      lockEnabled: this.settings.lockEnabled,
      encryptFiles: this.settings.encryptFiles,
      unlocked: !this.settings.lockEnabled || this.unlocked,
    };
  }

  async unlock(passcode: string): Promise<{ unlocked: boolean }> {
    if (!this.settings.lockEnabled) {
      this.unlocked = true;
      return { unlocked: true };
    }
    if (!this.settings.passcodeSalt || !this.settings.passcodeHash) {
      throw new Error('Passcode not configured');
    }
    const ok = await webVerifyPasscode(passcode, this.settings.passcodeSalt, this.settings.passcodeHash);
    if (!ok) throw new Error('Incorrect passcode');
    this.unlocked = true;
    this.aesKey = await webDeriveAesKey(passcode, this.settings.passcodeSalt);
    return { unlocked: true };
  }

  lock(): { unlocked: boolean } {
    if (this.settings.lockEnabled) {
      this.unlocked = false;
      this.aesKey = null;
    }
    return { unlocked: !this.settings.lockEnabled };
  }

  async setupLock(payload: {
    enabled: boolean;
    passcode?: string;
    encryptFiles?: boolean;
  }): Promise<{ settings: AppSettings }> {
    if (!payload.enabled) {
      this.settings.lockEnabled = false;
      this.settings.encryptFiles = false;
      delete this.settings.passcodeSalt;
      delete this.settings.passcodeHash;
      this.unlocked = true;
      this.aesKey = null;
      await this.saveCloudSettings();
      return { settings: this.toPublicSettings() };
    }

    if (payload.passcode && payload.passcode.length >= 4) {
      const { salt, hash } = await webHashPasscode(payload.passcode);
      this.settings.passcodeSalt = salt;
      this.settings.passcodeHash = hash;
      this.aesKey = await webDeriveAesKey(payload.passcode, salt);
    } else if (!this.settings.passcodeHash) {
      throw new Error('Please enter a passcode of at least 4 characters.');
    }

    this.settings.lockEnabled = true;
    this.settings.encryptFiles = Boolean(payload.encryptFiles);
    this.unlocked = true;
    await this.saveCloudSettings();
    return { settings: this.toPublicSettings() };
  }

  async getSettings(): Promise<{ settings: AppSettings; suggestedGoogleDrivePaths: string[] }> {
    return {
      settings: this.toPublicSettings(),
      suggestedGoogleDrivePaths: [],
    };
  }

  async updateSettings(
    payload: Partial<AppSettings> & { geminiApiKey?: string }
  ): Promise<{ settings: AppSettings }> {
    const { geminiApiKey, ...rest } = payload;
    this.settings = {
      ...this.settings,
      ...rest,
      ...(typeof geminiApiKey === 'string' && geminiApiKey.trim()
        ? { geminiApiKey: geminiApiKey.trim() }
        : {}),
    };
    await this.saveCloudSettings();
    return { settings: this.toPublicSettings() };
  }

  // --- Fast Single-Query Entry Reader ---
  private async readEntryFromFolder(dayId: string): Promise<DiaryEntry | null> {
    const q = encodeURIComponent(
      `'${dayId}' in parents and (name = 'entry.json' or name = 'entry.enc') and trashed = false`
    );
    const data = await this.driveJson<{ files: Array<{ id: string; name: string }> }>(
      `${DRIVE_API}/files?q=${q}&fields=files(id,name)&pageSize=2`
    );
    const encFile = data.files.find((f) => f.name === 'entry.enc');
    if (encFile) {
      if (!this.aesKey) throw new Error('Diary is locked');
      const raw = await this.downloadText(encFile.id);
      return JSON.parse(await webDecryptString(raw, this.aesKey)) as DiaryEntry;
    }
    const jsonFile = data.files.find((f) => f.name === 'entry.json');
    if (jsonFile) {
      const raw = await this.downloadText(jsonFile.id);
      return JSON.parse(raw) as DiaryEntry;
    }
    return null;
  }

  async listEntries(forceRefresh = false): Promise<{ entries: DiaryEntrySummary[] }> {
    if (!forceRefresh && this.summariesCache) {
      return { entries: this.summariesCache };
    }
    await this.ensureBaseFolders();
    const indexId = await this.findFile('index.json', this.rootFolderId!);
    if (indexId) {
      try {
        const raw = await this.downloadText(indexId);
        const parsed = JSON.parse(raw) as DiaryEntrySummary[];
        if (Array.isArray(parsed)) {
          const sorted = parsed.sort((a, b) => a.date.localeCompare(b.date));
          this.summariesCache = sorted;
          return { entries: sorted };
        }
      } catch {
        // fallback to scanning folders
      }
    }

    const q = encodeURIComponent(
      `'${this.entriesFolderId}' in parents and mimeType = '${FOLDER_MIME}' and trashed = false`
    );
    const folders = await this.driveJson<{ files: Array<{ id: string; name: string }> }>(
      `${DRIVE_API}/files?q=${q}&fields=files(id,name)&pageSize=200`
    );
    const summaries: DiaryEntrySummary[] = [];
    for (const f of folders.files) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(f.name)) continue;
      try {
        const entry = await this.readEntryFromFolder(f.id);
        if (!entry) continue;
        this.entryCache.set(entry.date, entry);
        const photoCount = entry.pages?.length
          ? entry.pages.reduce(
              (sum, p) => sum + p.blocks.filter((b) => b.type === 'photo').length,
              0
            )
          : entry.blocks.filter((b) => b.type === 'photo').length;
        summaries.push({
          date: entry.date,
          title: entry.title,
          mood: entry.mood,
          updatedAt: entry.updatedAt,
          photoCount,
          pageCount: entry.pages?.length || 1,
          recordingCount: entry.recordings?.length || 0,
          presetId: entry.style?.presetId || 'botanical',
        });
      } catch {
        // skip unreadable
      }
    }
    summaries.sort((a, b) => a.date.localeCompare(b.date));
    this.summariesCache = summaries;
    await this.upsertFile(
      this.rootFolderId!,
      'index.json',
      JSON.stringify(summaries, null, 2),
      'application/json'
    ).catch(() => {});
    return { entries: summaries };
  }

  private async updateIndexSummary(entry: DiaryEntry) {
    try {
      const { entries } = await this.listEntries(false);
      const photoCount = entry.pages?.length
        ? entry.pages.reduce(
            (sum, p) => sum + p.blocks.filter((b) => b.type === 'photo').length,
            0
          )
        : entry.blocks.filter((b) => b.type === 'photo').length;
      const summary: DiaryEntrySummary = {
        date: entry.date,
        title: entry.title,
        mood: entry.mood,
        updatedAt: entry.updatedAt,
        photoCount,
        pageCount: entry.pages?.length || 1,
        recordingCount: entry.recordings?.length || 0,
        presetId: entry.style?.presetId || 'botanical',
      };
      const next = [...entries.filter((e) => e.date !== entry.date), summary].sort((a, b) =>
        a.date.localeCompare(b.date)
      );
      this.summariesCache = next;
      await this.upsertFile(
        this.rootFolderId!,
        'index.json',
        JSON.stringify(next, null, 2),
        'application/json'
      );
    } catch {
      // non-critical
    }
  }

  /**
   * Silently prefetches the most recent journaled days into memory right after sign-in
   * (e.g. while viewing the Diary Cover) so flipping to yesterday or recent pages is 0ms instant!
   */
  async prefetchDates(dates: string[]): Promise<void> {
    const toFetch = dates.filter((d) => !this.entryCache.has(d)).slice(-5);
    if (toFetch.length === 0) return;
    await this.ensureBaseFolders();
    await Promise.all(
      toFetch.map((date) => this.getEntry(date, false).catch(() => null))
    );
  }

  async getEntry(date: string, forceRefresh = false): Promise<DiaryEntry | null> {
    if (!forceRefresh && this.entryCache.has(date)) {
      return this.entryCache.get(date) ?? null;
    }

    await this.ensureBaseFolders();

    // Fast skip: if summariesCache is loaded and doesn't include `date`, and not forceRefreshing, return null instantly!
    if (!forceRefresh && this.summariesCache && !this.summariesCache.some((s) => s.date === date)) {
      this.entryCache.set(date, null);
      return null;
    }

    const existingDayId =
      this.dayFolderCache.get(date)?.dayId ||
      (await this.findFile(date, this.entriesFolderId!, FOLDER_MIME));
    if (!existingDayId) {
      this.entryCache.set(date, null);
      return null;
    }
    const entry = await this.readEntryFromFolder(existingDayId);
    this.entryCache.set(date, entry);
    return entry;
  }

  async saveEntry(
    date: string,
    entry: DiaryEntry
  ): Promise<{ entry: DiaryEntry; mirrored: boolean }> {
    entry.date = date;
    entry.updatedAt = new Date().toISOString();
    if (!entry.createdAt) entry.createdAt = entry.updatedAt;

    // Immediately cache in memory so flipping away and back is 0ms instant!
    this.entryCache.set(date, entry);

    const { dayId } = await this.ensureDayFolders(date);

    if (this.settings.lockEnabled && this.settings.encryptFiles && this.aesKey) {
      const encrypted = await webEncryptString(JSON.stringify(entry, null, 2), this.aesKey);
      await this.upsertFile(dayId, 'entry.enc', encrypted, 'application/json');
      await this.deleteFileIfExists(dayId, 'entry.json');
    } else {
      await this.upsertFile(dayId, 'entry.json', JSON.stringify(entry, null, 2), 'application/json');
      await this.deleteFileIfExists(dayId, 'entry.enc');
    }

    await this.updateIndexSummary(entry);
    return { entry, mirrored: true };
  }

  async uploadMedia(
    date: string,
    file: File | Blob,
    filename?: string
  ): Promise<{ filename: string; url: string; size: number; mirrored: boolean }> {
    const { mediaId } = await this.ensureDayFolders(date);
    const rawName = file instanceof File ? file.name : filename || `media-${Date.now()}.bin`;
    const dotIdx = rawName.lastIndexOf('.');
    const ext = dotIdx !== -1 ? rawName.slice(dotIdx).toLowerCase() : '.bin';
    const base = (dotIdx !== -1 ? rawName.slice(0, dotIdx) : rawName)
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 32);
    const finalName = `${base || 'media'}-${Date.now()}${ext}`;

    await this.upsertFile(mediaId, finalName, file, file.type || 'application/octet-stream');

    const objectUrl = URL.createObjectURL(file);
    this.mediaUrlCache.set(`${date}/${finalName}`, objectUrl);

    return {
      filename: finalName,
      url: objectUrl,
      size: file.size,
      mirrored: true,
    };
  }

  async resolveMediaUrl(date: string, filename: string): Promise<string | null> {
    const key = `${date}/${filename}`;
    const cached = this.mediaUrlCache.get(key);
    if (cached) return cached;

    try {
      const { mediaId } = await this.ensureDayFolders(date);
      const fileId = await this.findFile(filename, mediaId);
      if (!fileId) return null;
      const res = await this.authFetch(`${DRIVE_API}/files/${fileId}?alt=media`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      this.mediaUrlCache.set(key, url);
      return url;
    } catch {
      return null;
    }
  }

  async exportPdf(
    date: string,
    pdfBlob: Blob,
    customFilename?: string
  ): Promise<{
    filename: string;
    primaryPath: string;
    mirrorPath: string | null;
    mirrored: boolean;
  }> {
    await this.ensureBaseFolders();
    const rawName = (customFilename || `${date}.pdf`).replace(/[^a-zA-Z0-9._ -]/g, '_');
    const filename = rawName.endsWith('.pdf') ? rawName : `${rawName}.pdf`;
    await this.upsertFile(this.pdfsFolderId!, filename, pdfBlob, 'application/pdf');
    return {
      filename,
      primaryPath: `Google Drive / Perfect Diary / PDFs / ${filename}`,
      mirrorPath: `Google Drive / Perfect Diary / PDFs / ${filename}`,
      mirrored: true,
    };
  }

  async polishText(text: string): Promise<{ polished: string }> {
    if (this.settings.aiProvider !== 'gemini' || !this.settings.geminiApiKey) {
      throw new Error(
        'Optional Gemini AI polish is not configured. Add your key in Settings, or keep using free live dictation!'
      );
    }
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      this.settings.geminiApiKey
    )}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text:
                  'Clean up punctuation, capitalization, and light flow in this voice-dictated personal diary entry while preserving the writer’s exact voice, warmth, and meaning. Return ONLY the polished diary text:\n\n' +
                  text,
              },
            ],
          },
        ],
      }),
    });
    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      error?: { message?: string };
    };
    if (!response.ok) throw new Error(data.error?.message || 'AI polish failed');
    return { polished: data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || text };
  }
}

export const googleDriveStorage = new GoogleDriveStorage();
