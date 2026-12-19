import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import {
  decryptString,
  deriveEncryptionKey,
  encryptString,
  hashPasscode,
  verifyPasscode,
} from './crypto.js';
import type {
  AppSettings,
  CoverPresetId,
  DiaryEntry,
  DiaryEntrySummary,
  SavedTextDefaults,
  ThemePresetId,
} from '../src/types/diary.js';

const PORT = Number(process.env.PORT || 3001);
const PROJECT_ROOT = process.cwd();
const CONFIG_FILE = path.join(PROJECT_ROOT, '.perfect-diary-config.json');
const DEFAULT_PRIMARY_DIR = path.join(PROJECT_ROOT, 'diary-data');

interface StoredConfig {
  primaryDir: string;
  mirrorDir: string;
  transitionMode: 'page-turn' | 'scrl-slide';
  defaultPresetId: ThemePresetId;
  defaultFontId: string;
  favoritePresets: ThemePresetId[];
  coverPresetId: CoverPresetId;
  coverTitle: string;
  coverSubtitle: string;
  lastTextStyle?: SavedTextDefaults;
  saveVoiceAudioByDefault: boolean;
  lockEnabled: boolean;
  encryptFiles: boolean;
  autoLockMinutes: number;
  passcodeSalt?: string;
  passcodeHash?: string;
  aiProvider: 'none' | 'gemini' | 'whisper-local';
  geminiApiKey?: string;
  whisperUrl: string;
}

function expandHome(inputPath: string): string {
  if (!inputPath) return '';
  if (inputPath.startsWith('~/')) {
    return path.join(os.homedir(), inputPath.slice(2));
  }
  return path.resolve(inputPath);
}

function loadConfig(): StoredConfig {
  const defaults: StoredConfig = {
    primaryDir: DEFAULT_PRIMARY_DIR,
    mirrorDir: '',
    transitionMode: 'page-turn',
    defaultPresetId: 'botanical',
    defaultFontId: 'dancing',
    favoritePresets: [
      'botanical',
      'sky-clouds',
      'sunset',
      'pastel-pink',
      'pastel-blue',
      'lavender',
      'blackpink',
      'buttercream',
    ],
    coverPresetId: 'pastel-pink',
    coverTitle: 'Perfect Diary',
    coverSubtitle: 'Little moments & memories',
    saveVoiceAudioByDefault: true,
    lockEnabled: false,
    encryptFiles: false,
    autoLockMinutes: 15,
    aiProvider: 'none',
    whisperUrl: 'http://localhost:9000/asr',
  };
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const raw = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
      return { ...defaults, ...raw };
    }
  } catch (err) {
    console.error('Failed to load config, using defaults:', err);
  }
  return defaults;
}

function saveConfig(cfg: StoredConfig) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf8');
}

function toPublicSettings(cfg: StoredConfig): AppSettings {
  return {
    primaryDir: cfg.primaryDir,
    mirrorDir: cfg.mirrorDir,
    transitionMode: cfg.transitionMode,
    defaultPresetId: cfg.defaultPresetId,
    defaultFontId: cfg.defaultFontId || 'dancing',
    favoritePresets: cfg.favoritePresets,
    coverPresetId: cfg.coverPresetId,
    coverTitle: cfg.coverTitle,
    coverSubtitle: cfg.coverSubtitle,
    lastTextStyle: cfg.lastTextStyle,
    saveVoiceAudioByDefault: cfg.saveVoiceAudioByDefault,
    lockEnabled: cfg.lockEnabled,
    encryptFiles: cfg.encryptFiles,
    autoLockMinutes: cfg.autoLockMinutes,
    aiProvider: cfg.aiProvider,
    geminiApiKeyConfigured: Boolean(cfg.geminiApiKey),
    whisperUrl: cfg.whisperUrl,
  };
}

let config = loadConfig();
let sessionUnlocked = !config.lockEnabled;
let sessionEncryptionKey: Buffer | null = null;

function ensureDir(dir: string) {
  if (dir && !fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function getPrimaryDir(): string {
  const dir = expandHome(config.primaryDir || DEFAULT_PRIMARY_DIR);
  ensureDir(path.join(dir, 'entries'));
  return dir;
}

function getMirrorDir(): string | null {
  const trimmed = (config.mirrorDir || '').trim();
  if (!trimmed) return null;
  const dir = expandHome(trimmed);
  try {
    ensureDir(path.join(dir, 'entries'));
    return dir;
  } catch (err) {
    console.warn('Mirror dir unavailable right now:', dir, err);
    return null;
  }
}

function isValidDateSlug(date: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date);
}

function safeFilename(name: string): string {
  return path.basename(name).replace(/[^a-zA-Z0-9._-]/g, '_');
}

function entryDirFor(rootDir: string, date: string): string {
  return path.join(rootDir, 'entries', date);
}

function readEntryFromDisk(date: string): DiaryEntry | null {
  const dir = entryDirFor(getPrimaryDir(), date);
  const encPath = path.join(dir, 'entry.enc');
  const jsonPath = path.join(dir, 'entry.json');

  if (fs.existsSync(encPath)) {
    if (!sessionEncryptionKey) {
      throw new Error('LOCKED_ENCRYPTED');
    }
    const raw = fs.readFileSync(encPath, 'utf8');
    return JSON.parse(decryptString(raw, sessionEncryptionKey)) as DiaryEntry;
  }
  if (fs.existsSync(jsonPath)) {
    const raw = fs.readFileSync(jsonPath, 'utf8');
    return JSON.parse(raw) as DiaryEntry;
  }
  return null;
}

function writeEntryToRoot(rootDir: string, entry: DiaryEntry) {
  const dir = entryDirFor(rootDir, entry.date);
  ensureDir(path.join(dir, 'media'));
  const jsonPath = path.join(dir, 'entry.json');
  const encPath = path.join(dir, 'entry.enc');

  if (config.lockEnabled && config.encryptFiles && sessionEncryptionKey) {
    const encrypted = encryptString(JSON.stringify(entry, null, 2), sessionEncryptionKey);
    fs.writeFileSync(encPath, encrypted, 'utf8');
    if (fs.existsSync(jsonPath)) fs.unlinkSync(jsonPath);
  } else {
    fs.writeFileSync(jsonPath, JSON.stringify(entry, null, 2), 'utf8');
    if (fs.existsSync(encPath)) fs.unlinkSync(encPath);
  }
}

function writeEntryDual(entry: DiaryEntry): { mirrored: boolean; mirrorError?: string } {
  writeEntryToRoot(getPrimaryDir(), entry);
  const mirror = getMirrorDir();
  if (!mirror) return { mirrored: false };
  try {
    writeEntryToRoot(mirror, entry);
    return { mirrored: true };
  } catch (err) {
    return { mirrored: false, mirrorError: String(err) };
  }
}

function copyFileToMirror(date: string, filename: string, sourcePath: string): boolean {
  const mirror = getMirrorDir();
  if (!mirror) return false;
  try {
    const targetMedia = path.join(entryDirFor(mirror, date), 'media');
    ensureDir(targetMedia);
    fs.copyFileSync(sourcePath, path.join(targetMedia, filename));
    return true;
  } catch (err) {
    console.warn('Failed to mirror media file:', err);
    return false;
  }
}

function syncAllToMirror(): { copiedFiles: number; mirrorDir: string | null } {
  const mirror = getMirrorDir();
  if (!mirror) return { copiedFiles: 0, mirrorDir: null };

  const primaryEntries = path.join(getPrimaryDir(), 'entries');
  ensureDir(primaryEntries);
  let copiedFiles = 0;

  function copyRecursive(src: string, dest: string) {
    ensureDir(dest);
    for (const item of fs.readdirSync(src, { withFileTypes: true })) {
      const srcPath = path.join(src, item.name);
      const destPath = path.join(dest, item.name);
      if (item.isDirectory()) {
        copyRecursive(srcPath, destPath);
      } else if (item.isFile()) {
        const needsCopy =
          !fs.existsSync(destPath) ||
          fs.statSync(srcPath).mtimeMs > fs.statSync(destPath).mtimeMs ||
          fs.statSync(srcPath).size !== fs.statSync(destPath).size;
        if (needsCopy) {
          fs.copyFileSync(srcPath, destPath);
          copiedFiles++;
        }
      }
    }
  }

  copyRecursive(primaryEntries, path.join(mirror, 'entries'));
  const primaryPdfs = path.join(getPrimaryDir(), 'PDFs');
  if (fs.existsSync(primaryPdfs)) {
    copyRecursive(primaryPdfs, path.join(mirror, 'PDFs'));
  }
  return { copiedFiles, mirrorDir: mirror };
}

function reEncryptOrDecryptAllEntries() {
  const primaryEntries = path.join(getPrimaryDir(), 'entries');
  if (!fs.existsSync(primaryEntries)) return;
  for (const dirEntry of fs.readdirSync(primaryEntries, { withFileTypes: true })) {
    if (!dirEntry.isDirectory() || !isValidDateSlug(dirEntry.name)) continue;
    try {
      const entry = readEntryFromDisk(dirEntry.name);
      if (entry) writeEntryDual(entry);
    } catch (err) {
      console.warn('Skipped entry during encryption toggle:', dirEntry.name, err);
    }
  }
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' }));

// Guard middleware for locked diary
function requireUnlocked(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  if (config.lockEnabled && !sessionUnlocked) {
    res.status(423).json({ error: 'Diary is locked' });
    return;
  }
  next();
}

// --- Lock & Security Endpoints ---
app.get('/api/lock/status', (_req, res) => {
  res.json({
    lockEnabled: config.lockEnabled,
    encryptFiles: config.encryptFiles,
    unlocked: !config.lockEnabled || sessionUnlocked,
  });
});

app.post('/api/lock/unlock', (req, res) => {
  const { passcode } = req.body as { passcode?: string };
  if (!config.lockEnabled) {
    sessionUnlocked = true;
    res.json({ unlocked: true });
    return;
  }
  if (!passcode || !config.passcodeSalt || !config.passcodeHash) {
    res.status(400).json({ error: 'Passcode required' });
    return;
  }
  const ok = verifyPasscode(passcode, config.passcodeSalt, config.passcodeHash);
  if (!ok) {
    res.status(401).json({ error: 'Incorrect passcode' });
    return;
  }
  sessionUnlocked = true;
  sessionEncryptionKey = deriveEncryptionKey(passcode, config.passcodeSalt);
  res.json({ unlocked: true });
});

app.post('/api/lock/lock', (_req, res) => {
  if (config.lockEnabled) {
    sessionUnlocked = false;
    sessionEncryptionKey = null;
  }
  res.json({ unlocked: !config.lockEnabled });
});

app.post('/api/lock/setup', requireUnlocked, (req, res) => {
  const { enabled, passcode, encryptFiles } = req.body as {
    enabled: boolean;
    passcode?: string;
    encryptFiles?: boolean;
  };

  if (!enabled) {
    // Decrypt existing entries back to plain JSON before disabling lock
    const wasEncrypted = config.encryptFiles;
    config.lockEnabled = false;
    config.encryptFiles = false;
    delete config.passcodeSalt;
    delete config.passcodeHash;
    if (wasEncrypted) {
      reEncryptOrDecryptAllEntries();
    }
    sessionUnlocked = true;
    sessionEncryptionKey = null;
    saveConfig(config);
    res.json({ settings: toPublicSettings(config) });
    return;
  }

  if (passcode && passcode.length >= 4) {
    const { salt, hash } = hashPasscode(passcode);
    config.passcodeSalt = salt;
    config.passcodeHash = hash;
    sessionEncryptionKey = deriveEncryptionKey(passcode, salt);
  } else if (!config.passcodeHash) {
    res.status(400).json({ error: 'Please enter a passcode of at least 4 characters.' });
    return;
  }

  config.lockEnabled = true;
  config.encryptFiles = Boolean(encryptFiles);
  sessionUnlocked = true;
  saveConfig(config);
  reEncryptOrDecryptAllEntries();
  res.json({ settings: toPublicSettings(config) });
});

// --- Settings & Dual Sync Endpoints ---
app.get('/api/settings', requireUnlocked, (_req, res) => {
  res.json({
    settings: toPublicSettings(config),
    suggestedGoogleDrivePaths: detectGoogleDrivePaths(),
  });
});

app.put('/api/settings', requireUnlocked, (req, res) => {
  const body = req.body as Partial<AppSettings> & { geminiApiKey?: string };
  if (typeof body.primaryDir === 'string' && body.primaryDir.trim()) {
    config.primaryDir = body.primaryDir.trim();
  }
  if (typeof body.mirrorDir === 'string') {
    config.mirrorDir = body.mirrorDir.trim();
  }
  if (body.transitionMode === 'page-turn' || body.transitionMode === 'scrl-slide') {
    config.transitionMode = body.transitionMode;
  }
  if (body.defaultPresetId) {
    config.defaultPresetId = body.defaultPresetId;
  }
  if (typeof body.defaultFontId === 'string' && body.defaultFontId.trim()) {
    config.defaultFontId = body.defaultFontId.trim();
  }
  if (Array.isArray(body.favoritePresets) && body.favoritePresets.length > 0) {
    config.favoritePresets = body.favoritePresets.slice(0, 8);
  }
  if (body.coverPresetId) {
    config.coverPresetId = body.coverPresetId;
  }
  if (typeof body.coverTitle === 'string') {
    config.coverTitle = body.coverTitle;
  }
  if (typeof body.coverSubtitle === 'string') {
    config.coverSubtitle = body.coverSubtitle;
  }
  if (body.lastTextStyle) {
    config.lastTextStyle = body.lastTextStyle;
  }
  if (typeof body.saveVoiceAudioByDefault === 'boolean') {
    config.saveVoiceAudioByDefault = body.saveVoiceAudioByDefault;
  }
  if (typeof body.autoLockMinutes === 'number') {
    config.autoLockMinutes = body.autoLockMinutes;
  }
  if (body.aiProvider === 'none' || body.aiProvider === 'gemini' || body.aiProvider === 'whisper-local') {
    config.aiProvider = body.aiProvider;
  }
  if (typeof body.geminiApiKey === 'string') {
    config.geminiApiKey = body.geminiApiKey.trim();
  }
  if (typeof body.whisperUrl === 'string') {
    config.whisperUrl = body.whisperUrl.trim();
  }

  saveConfig(config);
  // Ensure primary folder exists
  getPrimaryDir();
  res.json({ settings: toPublicSettings(config) });
});

app.post('/api/sync/mirror', requireUnlocked, (_req, res) => {
  const result = syncAllToMirror();
  res.json(result);
});

function detectGoogleDrivePaths(): string[] {
  const candidates: string[] = [];
  const cloudStorage = path.join(os.homedir(), 'Library', 'CloudStorage');
  try {
    if (fs.existsSync(cloudStorage)) {
      for (const name of fs.readdirSync(cloudStorage)) {
        if (name.toLowerCase().includes('googledrive')) {
          const myDrive = path.join(cloudStorage, name, 'My Drive');
          if (fs.existsSync(myDrive)) {
            candidates.push(path.join(myDrive, 'Perfect Diary'));
          }
        }
      }
    }
  } catch {
    // Ignore permission errors in CloudStorage
  }
  const legacyDrive = path.join(os.homedir(), 'Google Drive', 'My Drive');
  if (fs.existsSync(legacyDrive)) {
    candidates.push(path.join(legacyDrive, 'Perfect Diary'));
  }
  return candidates;
}

// --- Entries CRUD ---
app.get('/api/entries', requireUnlocked, (_req, res) => {
  const entriesRoot = path.join(getPrimaryDir(), 'entries');
  ensureDir(entriesRoot);
  const summaries: DiaryEntrySummary[] = [];

  for (const item of fs.readdirSync(entriesRoot, { withFileTypes: true })) {
    if (!item.isDirectory() || !isValidDateSlug(item.name)) continue;
    try {
      const entry = readEntryFromDisk(item.name);
      if (!entry) continue;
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
        presetId: entry.style?.presetId || 'buttercream',
      });
    } catch (err) {
      console.warn('Could not read entry summary:', item.name, err);
    }
  }

  summaries.sort((a, b) => a.date.localeCompare(b.date));
  res.json({ entries: summaries });
});

app.get('/api/entries/:date', requireUnlocked, (req, res) => {
  const date = String(req.params.date);
  if (!isValidDateSlug(date)) {
    res.status(400).json({ error: 'Invalid date format (expected YYYY-MM-DD)' });
    return;
  }
  try {
    const entry = readEntryFromDisk(date);
    if (!entry) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.json({ entry });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.put('/api/entries/:date', requireUnlocked, (req, res) => {
  const date = String(req.params.date);
  if (!isValidDateSlug(date)) {
    res.status(400).json({ error: 'Invalid date format (expected YYYY-MM-DD)' });
    return;
  }
  const entry = req.body as DiaryEntry;
  entry.date = date;
  entry.updatedAt = new Date().toISOString();
  if (!entry.createdAt) entry.createdAt = entry.updatedAt;

  const syncStatus = writeEntryDual(entry);
  res.json({ entry, ...syncStatus });
});

app.delete('/api/entries/:date', requireUnlocked, (req, res) => {
  const date = String(req.params.date);
  if (!isValidDateSlug(date)) {
    res.status(400).json({ error: 'Invalid date format' });
    return;
  }
  const dir = entryDirFor(getPrimaryDir(), date);
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  res.json({ deleted: true });
});

// --- Full-Resolution Photo & Voice Audio Upload ---
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, _file, cb) => {
      const date = String(req.params.date);
      if (!isValidDateSlug(date)) {
        cb(new Error('Invalid date'), '');
        return;
      }
      const mediaDir = path.join(entryDirFor(getPrimaryDir(), date), 'media');
      ensureDir(mediaDir);
      cb(null, mediaDir);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname) || '.bin';
      const base = safeFilename(path.basename(file.originalname, ext)).slice(0, 32) || 'media';
      cb(null, `${base}-${Date.now()}${ext.toLowerCase()}`);
    },
  }),
  limits: {
    fileSize: 150 * 1024 * 1024, // Up to 150 MB per original full-res photo or long audio clip
  },
});

app.post('/api/entries/:date/media', requireUnlocked, upload.single('file'), (req, res) => {
  const date = String(req.params.date);
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }
  const mirrored = copyFileToMirror(date, req.file.filename, req.file.path);
  res.json({
    filename: req.file.filename,
    url: `/media/${date}/${encodeURIComponent(req.file.filename)}`,
    size: req.file.size,
    mirrored,
  });
});

// Serve media files (full-resolution photos & audio clips)
app.get('/media/:date/:filename', requireUnlocked, (req, res) => {
  const date = String(req.params.date);
  const filename = path.basename(String(req.params.filename));
  if (!isValidDateSlug(date)) {
    res.status(400).end();
    return;
  }
  const filePath = path.join(entryDirFor(getPrimaryDir(), date), 'media', filename);
  if (!fs.existsSync(filePath)) {
    res.status(404).end();
    return;
  }
  res.sendFile(filePath);
});

// --- Optional AI Text Polish / Cleanup (Bring Your Own Key) ---
app.post('/api/ai/polish', requireUnlocked, async (req, res) => {
  const { text } = req.body as { text?: string };
  if (!text?.trim()) {
    res.status(400).json({ error: 'No text provided' });
    return;
  }
  if (config.aiProvider !== 'gemini' || !config.geminiApiKey) {
    res.status(400).json({
      error: 'Optional Gemini AI polish is not configured. Add your key in Settings, or keep using free live dictation / paste!',
    });
    return;
  }
  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      config.geminiApiKey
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
    if (!response.ok) {
      res.status(502).json({ error: data.error?.message || 'AI polish failed' });
      return;
    }
    const polished = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || text;
    res.json({ polished });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// --- Save Exported Page PDF (Dual-Saved into PDFs/<date>.pdf for easy iPhone/iPad viewing in Google Drive!) ---
const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
});

app.post('/api/entries/:date/export-pdf', requireUnlocked, pdfUpload.single('file'), (req, res) => {
  const date = String(req.params.date);
  if (!isValidDateSlug(date)) {
    res.status(400).json({ error: 'Invalid date format' });
    return;
  }
  if (!req.file) {
    res.status(400).json({ error: 'No PDF uploaded' });
    return;
  }

  const filename = safeFilename(
    (req.body?.filename as string) || `${date}.pdf`
  );
  const safeName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  const primaryPdfDir = path.join(getPrimaryDir(), 'PDFs');
  ensureDir(primaryPdfDir);
  const primaryPdfPath = path.join(primaryPdfDir, safeName);
  fs.writeFileSync(primaryPdfPath, req.file.buffer);

  let mirrored = false;
  let mirrorPdfPath: string | null = null;
  const mirror = getMirrorDir();
  if (mirror) {
    try {
      const mirrorPdfDir = path.join(mirror, 'PDFs');
      ensureDir(mirrorPdfDir);
      mirrorPdfPath = path.join(mirrorPdfDir, safeName);
      fs.writeFileSync(mirrorPdfPath, req.file.buffer);
      mirrored = true;
    } catch (err) {
      console.warn('Failed to mirror PDF to Google Drive folder:', err);
    }
  }

  res.json({
    filename: safeName,
    primaryPath: primaryPdfPath,
    mirrorPath: mirrorPdfPath,
    mirrored,
  });
});

// Serve built frontend in production (`npm run build && npm start`)
const distDir = path.join(PROJECT_ROOT, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Perfect Diary local server listening on http://localhost:${PORT}`);
  console.log(`Primary folder: ${getPrimaryDir()}`);
  if (config.mirrorDir) {
    console.log(`Mirror folder:  ${expandHome(config.mirrorDir)}`);
  }
});
