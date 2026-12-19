import React, { useState } from 'react';
import { Lock, Unlock } from 'lucide-react';
import { storage } from '../storage/provider';

interface LockScreenProps {
  encryptFiles: boolean;
  onUnlocked: () => void;
}

export const LockScreen: React.FC<LockScreenProps> = ({ encryptFiles, onUnlocked }) => {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode) return;
    setSubmitting(true);
    setError(null);
    try {
      await storage.unlock(passcode);
      onUnlocked();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Incorrect passcode');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-6"
      style={{
        background:
          'linear-gradient(135deg, #FDF2F8 0%, #F3E8FF 48%, #FEF7E4 100%)',
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-white/85 backdrop-blur-xl rounded-3xl border border-white/80 shadow-2xl p-8 text-center space-y-5"
      >
        <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 text-white flex items-center justify-center shadow-lg">
          <Lock className="w-6 h-6" />
        </div>

        <div>
          <h1
            className="text-2xl font-semibold text-stone-800"
            style={{ fontFamily: "'Playfair Display', serif" }}
          >
            Perfect Diary
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            {encryptFiles
              ? 'Your diary files are encrypted with AES-256. Enter your passcode to unlock.'
              : 'Enter your personal passcode to open your diary.'}
          </p>
        </div>

        <input
          type="password"
          autoFocus
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          placeholder="Enter passcode..."
          className="w-full text-center tracking-widest rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800 outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
        />

        {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

        <button
          type="submit"
          disabled={submitting || !passcode}
          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-45 cursor-pointer"
        >
          <Unlock className="w-4 h-4" />
          {submitting ? 'Unlocking…' : 'Unlock Diary'}
        </button>
      </form>
    </div>
  );
};
