import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, ClipboardPaste, Sparkles, X, Check } from 'lucide-react';
import { storage } from '../storage/provider';

interface VoiceDockProps {
  date: string;
  saveAudioDefault: boolean;
  aiPolishEnabled: boolean;
  onAppendText: (text: string) => void;
  onAudioSaved: (rec: { filename: string; durationSec: number }) => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const VoiceDock: React.FC<VoiceDockProps> = ({
  date,
  saveAudioDefault,
  aiPolishEnabled,
  onAppendText,
  onAudioSaved,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [keepAudio, setKeepAudio] = useState(saveAudioDefault);
  const [interimText, setInterimText] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [lang, setLang] = useState('en-US');

  // Quick Paste / AI Import modal state
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [polishing, setPolishing] = useState(false);
  const [polishError, setPolishError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const shouldKeepRunningRef = useRef(false);

  useEffect(() => {
    setKeepAudio(saveAudioDefault);
  }, [saveAudioDefault]);

  useEffect(() => {
    return () => {
      shouldKeepRunningRef.current = false;
      recognitionRef.current?.stop();
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const getSpeechCtor = (): (new () => SpeechRecognitionLike) | null => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    return w.SpeechRecognition || w.webkitSpeechRecognition || null;
  };

  const startVoice = async () => {
    setStatusMessage(null);
    const SpeechCtor = getSpeechCtor();

    if (!SpeechCtor && !keepAudio) {
      setStatusMessage(
        'Live voice-to-text requires Chrome, Edge, or Safari. You can still use Quick Paste or macOS Dictation!'
      );
      return;
    }

    shouldKeepRunningRef.current = true;
    startTimeRef.current = Date.now();
    setElapsedSec(0);
    setIsRecording(true);
    timerRef.current = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 500);

    // 1. Optional original voice recording (MediaRecorder)
    if (keepAudio && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        audioChunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          if (blob.size > 500) {
            try {
              const durationSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
              const uploaded = await storage.uploadMedia(date, blob, `voice-${Date.now()}.webm`);
              onAudioSaved({ filename: uploaded.filename, durationSec });
            } catch (err) {
              setStatusMessage(`Audio save failed: ${String(err)}`);
            }
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
      } catch {
        setStatusMessage('Microphone permission denied for audio archive.');
      }
    }

    // 2. Live free Web Speech API streaming into page
    if (SpeechCtor) {
      const rec = new SpeechCtor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = lang;

      rec.onresult = (event) => {
        let interim = '';
        let finalChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalChunk += piece;
          } else {
            interim += piece;
          }
        }
        setInterimText(interim);
        if (finalChunk.trim()) {
          onAppendText(finalChunk.trim());
        }
      };

      rec.onerror = (ev) => {
        if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
          setStatusMessage(`Voice note: ${ev.error}`);
        }
      };

      rec.onend = () => {
        // Automatically restart on browser silence timeout while user is still recording
        if (shouldKeepRunningRef.current) {
          try {
            rec.start();
          } catch {
            // ignore
          }
        }
      };

      recognitionRef.current = rec;
      try {
        rec.start();
      } catch {
        // ignore
      }
    }
  };

  const stopVoice = () => {
    shouldKeepRunningRef.current = false;
    setIsRecording(false);
    setInterimText('');
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleAiPolish = async () => {
    if (!pasteText.trim()) return;
    setPolishing(true);
    setPolishError(null);
    try {
      const { polished } = await storage.polishText(pasteText);
      setPasteText(polished);
    } catch (err) {
      setPolishError(err instanceof Error ? err.message : String(err));
    } finally {
      setPolishing(false);
    }
  };

  const insertPasted = () => {
    if (!pasteText.trim()) return;
    onAppendText(pasteText.trim());
    setPasteText('');
    setPasteOpen(false);
  };

  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  return (
    <>
      <div className="w-full max-w-[1160px] mx-auto mt-4 flex flex-wrap items-center justify-between gap-3 bg-white/85 backdrop-blur-md border border-stone-200/90 rounded-2xl px-4 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          {!isRecording ? (
            <button
              type="button"
              onClick={startVoice}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[#ea9ab8] to-[#c7a8e8] hover:from-[#e089aa] hover:to-[#b895df] text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              Start Live Voice-to-Text
            </button>
          ) : (
            <button
              type="button"
              onClick={stopVoice}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop · {fmtTime(elapsedSec)}
            </button>
          )}

          <label className="inline-flex items-center gap-1.5 text-xs text-stone-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={keepAudio}
              disabled={isRecording}
              onChange={(e) => setKeepAudio(e.target.checked)}
              className="accent-pink-500 rounded"
            />
            <span>Save original voice audio</span>
          </label>

          <select
            value={lang}
            disabled={isRecording}
            onChange={(e) => setLang(e.target.value)}
            title="Dictation language"
            className="text-xs rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-stone-600 outline-none"
          >
            <option value="en-US">English (US)</option>
            <option value="en-AU">English (AU)</option>
            <option value="en-GB">English (UK)</option>
            <option value="vi-VN">Vietnamese</option>
            <option value="ko-KR">Korean</option>
            <option value="ja-JP">Japanese</option>
            <option value="zh-CN">Chinese</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPasteOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-stone-200 bg-stone-50 hover:bg-pink-50 hover:border-pink-300 hover:text-pink-700 text-xs font-medium text-stone-700 transition-colors cursor-pointer"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            Quick Paste / AI Text
          </button>
        </div>

        {/* Live interim preview */}
        {isRecording && (
          <div className="w-full text-xs text-stone-500 italic bg-pink-50/60 border border-pink-200/70 rounded-xl px-3 py-2">
            {interimText ? (
              <span>Listening: “{interimText}”</span>
            ) : (
              <span>Listening… speak naturally and your words will flow straight onto the page.</span>
            )}
          </div>
        )}

        {statusMessage && (
          <div className="w-full text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            {statusMessage}
          </div>
        )}
      </div>

      {/* Quick Paste / AI Agent Import Modal */}
      {pasteOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 max-w-lg w-full overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100">
              <div>
                <h3 className="font-semibold text-stone-800 text-base">Quick Paste or AI-Drafted Text</h3>
                <p className="text-xs text-stone-500">
                  Paste voice-to-text from anywhere (macOS Dictation, Whisper, or your AI agent).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPasteOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <textarea
                rows={7}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="Paste your journal text here..."
                className="w-full rounded-xl border border-stone-200 p-3 text-sm text-stone-800 outline-none focus:border-pink-400 resize-y"
              />

              {polishError && (
                <div className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {polishError}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleAiPolish}
                  disabled={!pasteText.trim() || polishing}
                  title={
                    aiPolishEnabled
                      ? 'Clean up punctuation & flow using your configured Gemini API key'
                      : 'Optional: configure Gemini API key in Settings to enable one-click polish'
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-medium disabled:opacity-45 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {polishing ? 'Polishing…' : 'Optional AI Polish'}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPasteOpen(false)}
                    className="px-3.5 py-2 rounded-xl text-xs font-medium text-stone-600 hover:bg-stone-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={insertPasted}
                    disabled={!pasteText.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Add to Diary Page
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
