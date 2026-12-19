import React, { useState } from 'react';
import { Cloud, ShieldCheck, Smartphone, KeyRound, ChevronDown, ChevronUp } from 'lucide-react';
import {
  getConfiguredGoogleClientId,
  getRememberedGoogleEmail,
  setStoredGoogleClientId,
} from '../storage/googleDrive';
import { storage } from '../storage/provider';

interface CloudSignInProps {
  onSignedIn: () => void;
  canSwitchToLocal?: boolean;
  onSwitchToLocal?: () => void;
}

export const CloudSignIn: React.FC<CloudSignInProps> = ({
  onSignedIn,
  canSwitchToLocal,
  onSwitchToLocal,
}) => {
  const existingClientId = getConfiguredGoogleClientId();
  const rememberedEmail = getRememberedGoogleEmail();
  const [clientId, setClientId] = useState(existingClientId);
  const [showSetup, setShowSetup] = useState(!existingClientId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async (switchAccount = false) => {
    setLoading(true);
    setError(null);
    try {
      if (clientId.trim()) {
        setStoredGoogleClientId(clientId.trim());
      }
      await storage.signInCloud(clientId.trim() || undefined, { switchAccount });
      onSignedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-5 relative overflow-hidden"
      style={{
        background:
          'linear-gradient(145deg, #FCEBF2 0%, #EDF4FF 48%, #FEF7E8 100%)',
      }}
    >
      <div className="pointer-events-none absolute inset-0 pattern-clouds opacity-80" />

      <div className="relative z-10 w-full max-w-md bg-white/88 backdrop-blur-xl rounded-3xl border border-white shadow-2xl p-7 sm:p-9 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-[#f3b6ce] via-[#d8b8f5] to-[#b8dcfa] shadow-md flex items-center justify-center text-stone-800 font-serif font-bold text-2xl">
            P
          </div>
          <h1
            className="text-4xl text-stone-800"
            style={{ fontFamily: "'Dancing Script', cursive" }}
          >
            Perfect Diary
          </h1>
          <p className="text-xs text-stone-500 leading-relaxed">
            Your aesthetic voice &amp; film-photo journal across Mac, iPad, and iPhone—saved directly into your own Google Drive.
          </p>
        </div>

        {/* Highlights */}
        <div className="grid grid-cols-2 gap-2.5 text-[11px] text-stone-600">
          <div className="p-2.5 rounded-2xl bg-stone-50/90 border border-stone-200/70 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>100% private—only accesses its own Perfect Diary folder</span>
          </div>
          <div className="p-2.5 rounded-2xl bg-stone-50/90 border border-stone-200/70 flex items-start gap-2">
            <Smartphone className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>Full-res photos &amp; PDFs synced across all your devices</span>
          </div>
        </div>

        {/* Main Google Sign-In Button */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => handleSignIn(false)}
            disabled={loading}
            className="w-full py-3.5 px-5 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold shadow-md transition-all flex items-center justify-center gap-2.5 disabled:opacity-50 cursor-pointer"
          >
            <Cloud className="w-4 h-4 text-rose-200 shrink-0" />
            <span className="truncate">
              {loading
                ? 'Connecting to Google Drive…'
                : rememberedEmail
                ? `Continue as ${rememberedEmail}`
                : 'Sign in with Google Drive'}
            </span>
          </button>

          {rememberedEmail && !loading && (
            <button
              type="button"
              onClick={() => handleSignIn(true)}
              className="w-full py-1.5 text-xs text-stone-500 hover:text-stone-800 transition-colors cursor-pointer"
            >
              Use a different Google account
            </button>
          )}
        </div>

        {error && (
          <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
            {error}
          </div>
        )}

        {/* Collapsible Google Client ID field (needed only if not pre-configured via VITE_GOOGLE_CLIENT_ID) */}
        <div className="border-t border-stone-200/80 pt-3">
          <button
            type="button"
            onClick={() => setShowSetup((s) => !s)}
            className="w-full flex items-center justify-between text-[11px] font-medium text-stone-500 hover:text-stone-700 cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              {existingClientId ? 'Google Client ID configured' : 'First-time Google Client ID setup (Free)'}
            </span>
            {showSetup ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showSetup && (
            <div className="mt-2.5 space-y-2 text-[11px] text-stone-500">
              <input
                type="text"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                placeholder="1234567890-xxxx.apps.googleusercontent.com"
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 font-mono text-[11px] text-stone-700 outline-none focus:border-rose-300"
              />
              <p className="leading-relaxed">
                Free one-time setup: create a Web OAuth Client ID in Google Cloud Console (no credit card required). When you deploy on GitHub Pages with <code>VITE_GOOGLE_CLIENT_ID</code>, your friends won&apos;t even need to paste this!
              </p>
            </div>
          )}
        </div>

        {canSwitchToLocal && onSwitchToLocal && (
          <div className="text-center">
            <button
              type="button"
              onClick={onSwitchToLocal}
              className="text-xs text-stone-500 hover:text-stone-800 underline cursor-pointer"
            >
              Back to Local Mac Mode
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
