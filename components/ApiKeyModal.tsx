import React, { useState } from 'react';
import { getStoredApiKey, setStoredApiKey, removeStoredApiKey } from '../services/geminiService';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onKeyChanged?: (hasKey: boolean) => void;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ isOpen, onClose, onKeyChanged }) => {
  const [apiKey, setApiKey] = useState(() => getStoredApiKey());
  const [showKey, setShowKey] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [currentKeySet, setCurrentKeySet] = useState(() => Boolean(getStoredApiKey()));

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = apiKey.trim();
    if (cleanKey) {
      setStoredApiKey(cleanKey);
      setCurrentKeySet(true);
      setSavedSuccess(true);
      onKeyChanged?.(true);
      setTimeout(() => {
        setSavedSuccess(false);
      }, 2500);
    } else {
      handleRemove();
    }
  };

  const handleRemove = () => {
    removeStoredApiKey();
    setApiKey('');
    setCurrentKeySet(false);
    setSavedSuccess(false);
    onKeyChanged?.(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-md animate-in fade-in">
      <div className="bg-zinc-900 border border-zinc-800 w-full max-w-lg rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-zinc-800/80 flex justify-between items-center bg-zinc-900">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700/60 flex items-center justify-center text-zinc-200">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
            </div>
            <div>
              <h2 className="text-base md:text-lg font-display font-medium text-zinc-100 tracking-wide">
                Gemini API Key (BYOK)
              </h2>
              <p className="text-[11px] text-zinc-400">Bring Your Own Key</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-full transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 bg-zinc-950 overflow-y-auto max-h-[75vh] custom-scrollbar">
          {/* Current Status Badge */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-900/90 border border-zinc-800">
            <div className="flex items-center gap-2.5">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  currentKeySet ? 'bg-emerald-400 ring-4 ring-emerald-400/20' : 'bg-amber-400 ring-4 ring-amber-400/20'
                }`}
              />
              <span className="text-xs font-semibold text-zinc-200">
                {currentKeySet ? 'API Key Kustom Aktif' : 'Memakai API Key Server (Shared)'}
              </span>
            </div>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-zinc-800 text-zinc-400">
              {currentKeySet ? 'Pribadi' : 'Default'}
            </span>
          </div>

          <p className="text-xs text-zinc-400 leading-relaxed font-light">
            Dengan memasukkan API Key Gemini milik Anda sendiri, proses generate lagu tidak akan terkena batas kuota bersama (rate limit) dan kuota Anda terpisah dari pengguna lain.
          </p>

          {/* Tutorial step box */}
          <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Cara Mendapatkan API Key Gratis:
              </h4>
            </div>
            <ol className="text-xs text-zinc-400 space-y-1.5 list-decimal list-inside leading-relaxed font-light">
              <li>
                Buka Google AI Studio:{' '}
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-zinc-200 hover:text-white underline font-medium inline-flex items-center gap-1"
                >
                  aistudio.google.com/app/apikey
                  <svg className="w-3 h-3 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              </li>
              <li>Masuk dengan akun Google Anda.</li>
              <li>Klik tombol <strong>"Create API key"</strong>.</li>
              <li>Salin (*copy*) kunci lalu tempelkan pada kolom di bawah.</li>
            </ol>
          </div>

          {/* Form */}
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider flex justify-between items-center">
                <span>Google Gemini API Key</span>
                {currentKeySet && (
                  <span className="text-[10px] text-emerald-400 font-mono">Tersimpan di browser</span>
                )}
              </label>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Contoh: AIzaSyB..."
                  className="w-full bg-zinc-900/80 border border-zinc-800 rounded-lg pl-4 pr-11 py-3 text-xs md:text-sm font-mono text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-400 focus:border-zinc-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 p-1 transition-colors"
                  title={showKey ? 'Sembunyikan' : 'Perlihatkan'}
                >
                  {showKey ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {savedSuccess && (
              <div className="p-3 bg-emerald-950/40 border border-emerald-800/60 rounded-lg text-emerald-300 text-xs flex items-center gap-2">
                <svg className="w-4 h-4 shrink-0 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>API Key berhasil disimpan! Aplikasi sekarang menggunakan kuota Anda sendiri.</span>
              </div>
            )}

            <div className="text-[11px] text-zinc-500 flex items-start gap-1.5 leading-relaxed">
              <svg className="w-3.5 h-3.5 shrink-0 mt-0.5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <span>
                Kunci Anda hanya disimpan secara lokal di browser Anda (LocalStorage) dan tidak akan disebarkan atau disimpan di database.
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2">
              <button
                type="submit"
                className="w-full sm:flex-1 py-2.5 px-4 bg-zinc-100 hover:bg-white text-zinc-950 font-bold text-xs uppercase tracking-wider rounded-lg transition-all shadow-sm flex items-center justify-center gap-2"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Simpan API Key
              </button>

              {currentKeySet && (
                <button
                  type="button"
                  onClick={handleRemove}
                  className="w-full sm:w-auto py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 text-red-400 hover:text-red-300 font-medium text-xs rounded-lg border border-zinc-800 transition-colors"
                >
                  Hapus Kunci
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs rounded-lg border border-zinc-800 transition-colors"
              >
                Tutup
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
