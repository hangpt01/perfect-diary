import React, { useEffect, useState } from 'react';
import { X, FolderSync, Lock, Sparkles, Check, RefreshCw, ShieldCheck, Cloud, LogOut } from 'lucide-react';
import type { AppSettings, ThemePresetId } from '../types/diary';
import { getStorageMode, storage } from '../storage/provider';
import { FONT_OPTIONS, THEME_PRESETS } from '../data/themes';

interface SettingsModalProps {
  settings: AppSettings;
  onSettingsUpdated: (next: AppSettings) => void;
  onSignOutCloud?: () => void;
  onSwitchToCloud?: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onSettingsUpdated,
  onSignOutCloud,
  onSwitchToCloud,
  onClose,
}) => {
  const isCloudMode = getStorageMode() === 'gdrive';
  const [primaryDir, setPrimaryDir] = useState(settings.primaryDir);
  const [mirrorDir, setMirrorDir] = useState(settings.mirrorDir);
  const [suggestedDrives, setSuggestedDrives] = useState<string[]>([]);
  const [transitionMode, setTransitionMode] = useState(settings.transitionMode);
  const [defaultPresetId, setDefaultPresetId] = useState<ThemePresetId>(settings.defaultPresetId);
  const [defaultFontId, setDefaultFontId] = useState<string>(settings.defaultFontId || 'dancing');
  const [saveVoiceAudioByDefault, setSaveVoiceAudioByDefault] = useState(
    settings.saveVoiceAudioByDefault
  );

  // Privacy Lock
  const [lockEnabled, setLockEnabled] = useState(settings.lockEnabled);
  const [encryptFiles, setEncryptFiles] = useState(settings.encryptFiles);
  const [newPasscode, setNewPasscode] = useState('');

  // Optional AI Polish
  const [aiProvider, setAiProvider] = useState(settings.aiProvider);
  const [geminiApiKey, setGeminiApiKey] = useState('');

  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    storage
      .getSettings()
      .then((res) => setSuggestedDrives(res.suggestedGoogleDrivePaths || []))
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const updated = await storage.updateSettings({
        primaryDir,
        mirrorDir,
        transitionMode,
        defaultPresetId,
        defaultFontId,
        saveVoiceAudioByDefault,
        aiProvider,
        ...(geminiApiKey.trim() ? { geminiApiKey: geminiApiKey.trim() } : {}),
      });

      let latestSettings = updated.settings;

      // Apply lock/encryption changes if toggled or passcode provided
      if (
        lockEnabled !== settings.lockEnabled ||
        encryptFiles !== settings.encryptFiles ||
        newPasscode.trim().length > 0
      ) {
        const lockRes = await storage.setupLock({
          enabled: lockEnabled,
          passcode: newPasscode.trim() || undefined,
          encryptFiles,
        });
        latestSettings = lockRes.settings;
      }

      onSettingsUpdated(latestSettings);
      setNewPasscode('');
      setGeminiApiKey('');
      setMessage('Settings saved cleanly!');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleMirrorSync = async () => {
    setSyncing(true);
    setError(null);
    setMessage(null);
    try {
      const res = await storage.syncMirrorNow();
      if (!res.mirrorDir) {
        setError('Set a Google Drive / Secondary Mirror folder first and click Save.');
      } else {
        setMessage(`Mirrored cleanly to ${res.mirrorDir} (${res.copiedFiles} updated files).`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/45 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl border border-stone-200 max-w-xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100">
          <div>
            <h2 className="text-lg font-semibold text-stone-800">Diary Settings &amp; Sync</h2>
            <p className="text-xs text-stone-500">
              Dual storage (Local + Google Drive), privacy lock, and voice preferences.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto text-xs">
          {/* 1. Storage & Google Drive Sync */}
          {isCloudMode ? (
            <section className="space-y-3">
              <div className="flex items-center gap-2 font-semibold text-stone-800 text-sm">
                <Cloud className="w-4 h-4 text-emerald-600" />
                Google Drive Cloud Sync (Multi-Device)
              </div>
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-emerald-900">Connected directly to Google Drive</div>
                  <div className="text-[11px] text-emerald-800/80 mt-0.5">
                    {storage.getCloudEmail()
                      ? `Signed in as ${storage.getCloudEmail()} · My Drive / Perfect Diary`
                      : 'Saving directly to My Drive / Perfect Diary'}
                  </div>
                </div>
                {onSignOutCloud && (
                  <button
                    type="button"
                    onClick={onSignOutCloud}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-stone-700 hover:text-rose-600 font-medium cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                )}
              </div>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                Every entry, full-res photo, voice clip, and PDF syncs directly to your Google Drive across Mac, iPad, and iPhone.
              </p>
            </section>
          ) : (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-stone-800 text-sm">
                  <FolderSync className="w-4 h-4 text-pink-600" />
                  Dual Storage (Local + Google Drive)
                </div>
                {onSwitchToCloud && (
                  <button
                    type="button"
                    onClick={onSwitchToCloud}
                    className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 cursor-pointer"
                  >
                    <Cloud className="w-3 h-3" />
                    Test Cloud Sign-In
                  </button>
                )}
              </div>
              <p className="text-stone-500 leading-relaxed">
                Every diary page, full-resolution photo, and voice clip saves immediately to your{' '}
                <strong>Primary Local Folder</strong> and automatically mirrors to your{' '}
                <strong>Google Drive Sync Folder</strong> so your memories live safely in two places.
              </p>

              <div>
                <label className="block font-medium text-stone-700 mb-1">Primary Local Folder</label>
                <input
                  type="text"
                  value={primaryDir}
                  onChange={(e) => setPrimaryDir(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 font-mono text-stone-700 outline-none focus:border-pink-400"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">
                  Google Drive Sync Folder (Optional Mirror)
                </label>
                <input
                  type="text"
                  value={mirrorDir}
                  onChange={(e) => setMirrorDir(e.target.value)}
                  placeholder="~/Library/CloudStorage/GoogleDrive-.../My Drive/Perfect Diary"
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 font-mono text-stone-700 outline-none focus:border-pink-400"
                />
                {suggestedDrives.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5 items-center">
                    <span className="text-[11px] text-stone-500">Detected Google Drive:</span>
                    {suggestedDrives.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setMirrorDir(p)}
                        className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 cursor-pointer"
                      >
                        Use {p.split('/').slice(-3).join('/')}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleMirrorSync}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 font-medium cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                {syncing ? 'Mirroring…' : 'Sync All Files to Google Drive Folder Now'}
              </button>
            </section>
          )}

          <hr className="border-stone-100" />

          {/* 2. Privacy & File Lock */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 font-semibold text-stone-800 text-sm">
              <Lock className="w-4 h-4 text-purple-600" />
              Privacy &amp; File Lock
            </div>

            <label className="flex items-center justify-between p-3 rounded-2xl border border-stone-200 bg-stone-50/70 cursor-pointer">
              <div>
                <div className="font-medium text-stone-800">Require Passcode to Open Diary</div>
                <div className="text-[11px] text-stone-500">
                  Locks the diary interface whenever you start the app or click Lock.
                </div>
              </div>
              <input
                type="checkbox"
                checked={lockEnabled}
                onChange={(e) => setLockEnabled(e.target.checked)}
                className="accent-pink-500 w-4 h-4"
              />
            </label>

            {lockEnabled && (
              <div className="space-y-3 pl-2">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">
                    {settings.lockEnabled ? 'Change Passcode (leave blank to keep current)' : 'Set Passcode (min 4 chars)'}
                  </label>
                  <input
                    type="password"
                    value={newPasscode}
                    onChange={(e) => setNewPasscode(e.target.value)}
                    placeholder="Enter a memorable passcode..."
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 text-stone-800 outline-none focus:border-pink-400"
                  />
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-2xl border border-purple-200/80 bg-purple-50/40 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={encryptFiles}
                    onChange={(e) => setEncryptFiles(e.target.checked)}
                    className="accent-purple-600 w-4 h-4 mt-0.5"
                  />
                  <div>
                    <div className="font-medium text-purple-900 inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Encrypt Diary Text Files on Disk &amp; Google Drive (AES-256-GCM)
                    </div>
                    <div className="text-[11px] text-purple-800/75 mt-0.5">
                      Saves entries as encrypted <code>entry.enc</code> files instead of plain JSON.
                      (Leave unchecked if you want AI agents to directly read/edit your local entry files.)
                    </div>
                  </div>
                </label>
              </div>
            )}
          </section>

          <hr className="border-stone-100" />

          {/* 3. Notebook & Voice Defaults */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 font-semibold text-stone-800 text-sm">
              <Sparkles className="w-4 h-4 text-amber-500" />
              Notebook, Voice &amp; Optional AI Polish
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-stone-700 mb-1">Page Navigation Transition</label>
                <select
                  value={transitionMode}
                  onChange={(e) => setTransitionMode(e.target.value as AppSettings['transitionMode'])}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 bg-white text-stone-700 outline-none"
                >
                  <option value="page-turn">Physical Notebook Page Turn</option>
                  <option value="scrl-slide">Seamless SCRL Horizontal Slide</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">Default Theme for New Days</label>
                <select
                  value={defaultPresetId}
                  onChange={(e) => setDefaultPresetId(e.target.value as ThemePresetId)}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 bg-white text-stone-700 outline-none"
                >
                  {THEME_PRESETS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-medium text-stone-700 mb-1">
                  Default Font for Every Page &amp; Text Box
                </label>
                <select
                  value={defaultFontId}
                  onChange={(e) => setDefaultFontId(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 bg-white text-stone-700 outline-none"
                >
                  <optgroup label="Calligraphy &amp; Cursive">
                    {FONT_OPTIONS.filter((f) => f.group === 'calligraphy').map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} — {f.vibe}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Handwriting">
                    {FONT_OPTIONS.filter((f) => f.group === 'handwriting').map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} — {f.vibe}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Editorial &amp; Clean">
                    {FONT_OPTIONS.filter((f) => f.group === 'editorial').map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} — {f.vibe}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={saveVoiceAudioByDefault}
                onChange={(e) => setSaveVoiceAudioByDefault(e.target.checked)}
                className="accent-pink-500 w-4 h-4"
              />
              <span>Keep original voice audio recordings by default</span>
            </label>

            <div className="p-3 rounded-2xl border border-stone-200 bg-stone-50/70 space-y-2">
              <label className="block font-medium text-stone-700">
                Optional AI Punctuation Polish (Completely Optional)
              </label>
              <select
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value as AppSettings['aiProvider'])}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 bg-white text-stone-700 outline-none"
              >
                <option value="none">None — Use Free Built-In Voice &amp; Quick Paste</option>
                <option value="gemini">Optional Gemini API Key (Bring Your Own Key)</option>
              </select>
              {aiProvider === 'gemini' && (
                <input
                  type="password"
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                  placeholder={
                    settings.geminiApiKeyConfigured
                      ? 'API key already saved (enter new key to replace)'
                      : 'Paste optional Gemini API key...'
                  }
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-stone-800 outline-none focus:border-pink-400"
                />
              )}
            </div>
          </section>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium">
              {error}
            </div>
          )}
          {message && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-medium">
              {message}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-stone-100 flex items-center justify-end gap-2 bg-stone-50/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-stone-600 hover:bg-stone-200/70 cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <Check className="w-3.5 h-3.5" />
            {saving ? 'Saving…' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
};
