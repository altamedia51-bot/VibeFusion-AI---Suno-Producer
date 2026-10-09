
import React, { useState, useEffect } from 'react';
import { AppStatus, GenerationResult } from './types';
import { processMusicFusion, getYoutubeMetadata, MusicGenerationError, hasCustomApiKey } from './services/geminiService';
import { MusicDashboard } from './components/MusicDashboard';
import { ResultSection } from './components/ResultSection';
import { SavedPromptsModal } from './components/SavedPromptsModal';
import { ApiKeyModal } from './components/ApiKeyModal';
import { auth, loginWithGoogle, logout } from './services/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';

const FUSION_PRESETS = [
  'DJ Thailand x Kendang', 'Jedag Jedug (JJ)', 'Funkot (Funky Kota)', 'Breakbeat TikTok',
  'Alternative Rock', 'Pop Rock', 'Pop Melayu', 'Slow Rock', 'Indo Pop', 'Rock Kapak', 'Dangdut Koplo', 
  'Cyberpunk Phonk', 'Lofi Jazz', 'Orchestral Epic', 'Campursari Modern', 
  'Retrowave Synth', 'Reggaeton', 'Math Rock', 'J-Pop', 'K-Pop Style', 
  'Industrial Techno', 'Indie Folk', 'Bossa Nova', 'Trap Metal', 
  'Classical Fusion', 'Ska Punk', 'Afrobeats', 'Dark Techno', 'Dream Pop', 
  'Future Bass', 'Javanese Gamelan', 'Gothic Metal', 'Alternative Metal', 
  'Symphonic Metal', 'Symphonic Rock', 'Nu Metal', 'Baroque Pop', 'Industrial Folk', 
  'Martial Drum & Bass', 'Y2K Emo Rap', 'Post-Punk Revival', 'Vaporwave', 
  'Witch House', 'Glitchcore', 'City Pop', 'Kawaii Future Bass', 
  'Celtic Punk', 'Space Disco', 'Reggaeton Breakbeat',
  'Djent', 'Shoegaze', 'Psychedelic Rock', 'Synthwave'
];

const LANGUAGES = [
  'Indonesian', 'English', 'Javanese', 'Sundanese', 'Japanese', 'Korean', 'Malay', 'Spanish', 'French', 'German', 'Thai', 'Vietnamese', 'Arabic', 'Hindi'
];

const PRODUCTION_TEXTURES = [
  'Modern Studio (Hi-Fi)',
  'Warm Analog (Anti-Metallic)',
  'Live Recording (Natural Acoustics)',
  'Lo-fi Organic (Raw & Dusty)'
];

const VOCAL_TYPES = ['Auto (Match Original)', 'Male', 'Female', 'Duet (Male & Female)', 'Raspy Male', 'Soft Female', 'Choir / Group', 'No Vocals (Instrumental)'];
const TEMPO_MODIFIERS = ['Normal', 'Sped Up (Nightcore)', 'Slowed + Reverb', 'Double Time', 'Half Time'];
const SONG_STRUCTURES = ['Standard (Verse-Chorus)', 'Short & Punchy (TikTok)', 'Epic / Long (Progressive)', 'Direct to Chorus'];

const AUTO_LYRIC_STYLE_ID = 'Auto (Match Original Artist & Song DNA)';

const LYRIC_STYLES = [
  {
    id: 'Casual Pop (Conversational & Direct)',
    label: 'Pop Kasual & To The Point',
    badge: 'Santai & Lugas',
    shortDesc: 'Bahasa santai percakapan sehari-hari, lugas, jujur, tanpa kiasan sastra rumit.',
    example: '"I just wanna get away with you... Take me somewhere far from here"'
  },
  {
    id: 'Poetic & Cinematic (Visual & Metaphorical)',
    label: 'Puitis & Sinematik',
    badge: 'Artistik / Sastra',
    shortDesc: 'Diksi sastra, metafora visual mendalam, puitis, dan perumpamaan artistik.',
    example: '"Walking through the silver haze... Make this fragile heart forever thine"'
  },
  {
    id: 'Raw & Emotional (Vulnerable Confession)',
    label: 'Curahan Hati (Raw Emotion)',
    badge: 'Mendalam & Intim',
    shortDesc: 'Jujur apa adanya, rapuh, curahan hati personal yang menyentuh.',
    example: '"I\'m breaking down inside this room... I\'ve never been this scared before"'
  },
  {
    id: 'Punchy & Anthemic (Catchy Rhymes)',
    label: 'Punchy & Berenergi',
    badge: 'Viral Singalong',
    shortDesc: 'Rima lincah, berenergi, kata-kata tajam, dan chant seru untuk dinyanyikan.',
    example: '"Hands up, turn it loud, never look back, we run this town tonight"'
  }
];

function getYouTubeVideoId(url: string) {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

interface ToggleItemProps {
  label: string;
  description: string;
  active: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
}

const ToggleItem: React.FC<ToggleItemProps> = ({ label, description, active, onToggle, icon }) => {
  // Using generic zinc colors assuming the user wants to keep a minimal theme
  return (
    <div 
      onClick={onToggle}
      className={`flex items-center justify-between p-4 rounded-xl border transition-all duration-200 mb-3 cursor-pointer group ${active ? 'bg-zinc-800/80 border-zinc-700 shadow-sm' : 'bg-transparent border-zinc-800/50 hover:border-zinc-700 hover:bg-zinc-900/50'}`}
    >
      <div className="flex items-center gap-4">
        <div className={`${active ? 'text-zinc-100' : 'text-zinc-500'} transition-colors duration-200`}>
          {icon}
        </div>
        <div>
          <h4 className={`text-sm font-semibold transition-colors duration-200 ${active ? 'text-zinc-100' : 'text-zinc-400 group-hover:text-zinc-300'}`}>{label}</h4>
          <p className="text-[10px] text-zinc-500 uppercase tracking-widest">{description}</p>
        </div>
      </div>
      <div className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-300 ${active ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
        <div className={`w-4 h-4 bg-zinc-950 rounded-full transition-transform duration-300 shadow-sm ${active ? 'translate-x-5' : 'translate-x-0'}`} />
      </div>
    </div>
  );
};

export default function App() {
  const [url, setUrl] = useState('');
  const [refArrangement, setRefArrangement] = useState('');
  const [refInstruments, setRefInstruments] = useState('');
  const [refVibe, setRefVibe] = useState('');
  const [customLyrics, setCustomLyrics] = useState('');
  const [lyricStyle, setLyricStyle] = useState(AUTO_LYRIC_STYLE_ID);
  const [fusionStyles, setFusionStyles] = useState<string[]>([]);
  const [referenceLanguage, setReferenceLanguage] = useState('English');
  const [targetLanguage, setTargetLanguage] = useState('Indonesian');
  const [texture, setTexture] = useState(PRODUCTION_TEXTURES[0]);
  const [creativity, setCreativity] = useState(70);
  
  const [vocalType, setVocalType] = useState(VOCAL_TYPES[0]);
  const [tempoModifier, setTempoModifier] = useState(TEMPO_MODIFIERS[0]);
  const [songStructure, setSongStructure] = useState(SONG_STRUCTURES[0]);

  const [earworm, setEarworm] = useState(true);
  const [humanize, setHumanize] = useState(true);
  const [melodyGuide, setMelodyGuide] = useState(false);
  const [guitarSolo, setGuitarSolo] = useState(false);
  const [goldenRatio, setGoldenRatio] = useState(false);
  const [lockOriginalInstruments, setLockOriginalInstruments] = useState(true);

  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);

  const [user, setUser] = useState<User | null>(null);
  const [showSavedModal, setShowSavedModal] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [hasUserKey, setHasUserKey] = useState(() => hasCustomApiKey());
  
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (retryCountdown <= 0) return;
    const interval = setInterval(() => {
      setRetryCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [retryCountdown]);

  const toggleFusion = (preset: string) => {
    if (lockOriginalInstruments) {
      setLockOriginalInstruments(false);
    }
    setFusionStyles(prev => {
      if (prev.includes(preset)) {
        return prev.filter(p => p !== preset);
      }
      if (prev.length < 3) {
        return [...prev, preset];
      }
      return [prev[0], prev[1], preset];
    });
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    if (!url || retryCountdown > 0) return;
    
    setError(null);
    setResult(null);
    setStatus(AppStatus.EXTRACTING);

    try {
      const meta = await getYoutubeMetadata(url);
      setStatus(AppStatus.ANALYZING);
      
      const effectiveStyles = lockOriginalInstruments ? [] : fusionStyles;

      const data = await processMusicFusion(
        meta.title, 
        effectiveStyles, 
        referenceLanguage,
        targetLanguage,
        creativity,
        texture,
        { earworm, humanize, melodyGuide, guitarSolo, goldenRatio },
        customLyrics,
        refArrangement,
        refInstruments,
        refVibe,
        vocalType,
        tempoModifier,
        songStructure,
        undefined,
        lockOriginalInstruments,
        lyricStyle
      );
      
      setResult({
        ...data,
        sourceTitle: meta.title,
        thumbnail: meta.thumbnail
      });
      setStatus(AppStatus.COMPLETED);
    } catch (err: unknown) {
      console.error(err);
      if (err instanceof MusicGenerationError) {
        setError(err.message);
        if (err.retryAfter && err.retryAfter > 0) {
          setRetryCountdown(err.retryAfter);
        }
      } else if (err instanceof Error) {
        setError(err.message || "An unexpected error occurred during processing.");
      } else {
        setError("An unexpected error occurred during processing.");
      }
      setStatus(AppStatus.ERROR);
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8 lg:p-12 flex flex-col items-center max-w-7xl mx-auto selection:bg-zinc-800 selection:text-zinc-100">
      {showSavedModal && <SavedPromptsModal onClose={() => setShowSavedModal(false)} />}
      {showApiKeyModal && (
        <ApiKeyModal
          isOpen={showApiKeyModal}
          onClose={() => setShowApiKeyModal(false)}
          onKeyChanged={(hasKey) => setHasUserKey(hasKey)}
        />
      )}
      <div className="w-full flex justify-end items-center mb-8 gap-3 flex-wrap">
        {/* BYOK API Key Button */}
        <button
          type="button"
          onClick={() => setShowApiKeyModal(true)}
          className="flex items-center gap-2 bg-zinc-900/90 hover:bg-zinc-850 px-3.5 py-2 rounded-full border border-zinc-800 text-xs transition-all backdrop-blur-md cursor-pointer hover:border-zinc-700 shadow-sm"
          title="Pengaturan Google Gemini API Key"
        >
          <svg className="w-3.5 h-3.5 text-zinc-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
          </svg>
          <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-300">
            API Key:
          </span>
          <span className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider ${hasUserKey ? 'text-emerald-400' : 'text-zinc-400'}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${hasUserKey ? 'bg-emerald-400 ring-2 ring-emerald-400/30' : 'bg-zinc-500'}`}></span>
            {hasUserKey ? 'Custom (BYOK)' : 'Shared'}
          </span>
        </button>

        {user ? (
          <div className="flex items-center gap-4 bg-zinc-900/80 px-4 py-2 rounded-full border border-zinc-800 backdrop-blur-md">
            <span className="text-xs text-zinc-400 font-medium">{user.email}</span>
            <button onClick={() => setShowSavedModal(true)} className="text-[10px] font-bold text-zinc-300 hover:text-zinc-100 uppercase tracking-widest flex items-center gap-1.5 transition-colors">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
              Saved
            </button>
            <div className="w-px h-3 bg-zinc-800"></div>
            <button onClick={logout} className="text-[10px] font-bold text-zinc-500 hover:text-zinc-300 uppercase tracking-widest transition-colors">Logout</button>
          </div>
        ) : (
          <button onClick={loginWithGoogle} className="bg-zinc-100 hover:bg-white text-zinc-950 px-5 py-2.5 rounded-full font-bold text-[10px] uppercase tracking-widest shadow-sm transition-all flex items-center gap-2">
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/><path d="M1 1h22v22H1z" fill="none"/></svg>
            Sign in with Google
          </button>
        )}
      </div>
      <header className="w-full text-center mb-16 flex flex-col items-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 text-[10px] font-medium uppercase tracking-widest mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-zinc-500"></span>
          AI Music Fusion & Optimizer
        </div>
        <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-medium tracking-tight text-zinc-100 mb-6 drop-shadow-sm">
          VibeFusion AI
        </h1>
        <p className="text-zinc-500 max-w-xl mx-auto text-sm md:text-base leading-relaxed mb-6 font-light">
          Extract DNA from YouTube. Combine with custom styles to produce professional generative audio prompts.
        </p>
        <p className="text-[11px] text-zinc-400 bg-zinc-900/50 py-2 px-4 rounded border border-zinc-800/50 flex items-center justify-center gap-2 backdrop-blur-sm mx-auto">
          <svg className="w-3.5 h-3.5 text-zinc-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          Suno AI generates original melodies based on tags. It does not create exact covers.
        </p>
      </header>

      <main className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10">
        <section className="lg:col-span-5 space-y-6">
          <form onSubmit={handleGenerate} className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 md:p-8 space-y-8 relative">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-2">
              <h2 className="font-display text-lg font-medium text-zinc-100">Configuration</h2>
              {lockOriginalInstruments ? (
                <span className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/20 border border-amber-500/40 rounded-md text-[10px] font-bold text-amber-300 uppercase tracking-widest shadow-sm">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  Faithful 100% (Locked)
                </span>
              ) : fusionStyles.length === 0 ? (
                <span className="flex items-center gap-2 px-2.5 py-1 bg-zinc-900 border border-zinc-800 rounded-md text-[10px] font-medium text-zinc-400 uppercase tracking-widest">
                  Faithful Mode
                </span>
              ) : (
                <span className="flex items-center gap-2 px-2.5 py-1 bg-zinc-100 text-zinc-950 rounded-md text-[10px] font-bold uppercase tracking-widest shadow-sm">
                  Fusion Mode ({fusionStyles.length}/3)
                </span>
              )}
            </div>

            <div className="space-y-2.5">
              <label className="text-[11px] font-semibold text-zinc-500 uppercase tracking-widest">YouTube URL</label>
              <input 
                type="url"
                required
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg px-4 py-3 text-sm text-zinc-100 focus:ring-1 focus:ring-zinc-400 focus:border-zinc-500 transition-all placeholder:text-zinc-600 outline-none"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>

            {/* Dedicated Switch: Kunci Instrumen Asli (Faithful 100%) */}
            <div className={`p-4 rounded-xl border transition-all ${
              lockOriginalInstruments 
                ? 'bg-amber-950/20 border-amber-500/40 ring-1 ring-amber-500/20' 
                : 'bg-zinc-900/40 border-zinc-800/80 hover:border-zinc-700/80'
            }`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg mt-0.5 shrink-0 ${
                    lockOriginalInstruments ? 'bg-amber-500/20 text-amber-300' : 'bg-zinc-800 text-zinc-400'
                  }`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-zinc-200">
                        Kunci Instrumen Asli (Faithful 100%)
                      </span>
                      {lockOriginalInstruments ? (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-300 uppercase tracking-wider">
                          Aktif
                        </span>
                      ) : (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 uppercase tracking-wider">
                          Mati
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
                      {lockOriginalInstruments 
                        ? 'Menjaga 100% instrumen, tempo & genre asli referensi YouTube. Tidak akan tercampur genre luar.' 
                        : 'Klik untuk mengunci total instrumen & tempo asli YouTube tanpa tercampur genre luar.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLockOriginalInstruments(!lockOriginalInstruments)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    lockOriginalInstruments ? 'bg-amber-500' : 'bg-zinc-800'
                  }`}
                  role="switch"
                  aria-checked={lockOriginalInstruments}
                  title="Tombol Sakelar Kunci Instrumen Asli"
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      lockOriginalInstruments ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold text-zinc-500 uppercase tracking-widest">Reference Directives</h3>
                <span className="text-[10px] text-zinc-600 font-medium">Optional</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] text-zinc-400">Arrangement</label>
                  <input 
                    type="text"
                    placeholder="Slow intro..."
                    className="w-full bg-zinc-900/30 border border-zinc-800/80 rounded-md px-3 py-2 text-xs text-zinc-200 focus:ring-1 focus:ring-zinc-500 outline-none transition-all placeholder:text-zinc-600"
                    value={refArrangement}
                    onChange={(e) => setRefArrangement(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] text-zinc-400">Instruments</label>
                  <input 
                    type="text"
                    placeholder="Heavy bass..."
                    className="w-full bg-zinc-900/30 border border-zinc-800/80 rounded-md px-3 py-2 text-xs text-zinc-200 focus:ring-1 focus:ring-zinc-500 outline-none transition-all placeholder:text-zinc-600"
                    value={refInstruments}
                    onChange={(e) => setRefInstruments(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] text-zinc-400">Vibe</label>
                  <input 
                    type="text"
                    placeholder="Energetic..."
                    className="w-full bg-zinc-900/30 border border-zinc-800/80 rounded-md px-3 py-2 text-xs text-zinc-200 focus:ring-1 focus:ring-zinc-500 outline-none transition-all placeholder:text-zinc-600"
                    value={refVibe}
                    onChange={(e) => setRefVibe(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-zinc-800/50">
              <label className="text-[11px] font-semibold text-zinc-500 uppercase tracking-widest flex items-center justify-between">
                Custom Lyrics
                <span className="text-[10px] text-zinc-600 font-medium normal-case tracking-normal">Optional</span>
              </label>
              <textarea 
                placeholder="Paste overriding lyrics. Audio source will be used purely for instrumental/vibe reference."
                className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg px-4 py-3 text-sm text-zinc-200 focus:ring-1 focus:ring-zinc-400 outline-none transition-all placeholder:text-zinc-600 min-h-[90px] resize-y font-mono"
                value={customLyrics}
                onChange={(e) => setCustomLyrics(e.target.value)}
              />
            </div>

            {/* Lyric Tone & Style Controller */}
            <div className="space-y-3 pt-3 border-t border-zinc-800/50">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  Gaya Bahasa Lirik (Lyric Tone)
                </label>
                {lyricStyle === AUTO_LYRIC_STYLE_ID ? (
                  <span className="text-[10px] font-bold text-sky-400 bg-sky-950/70 border border-sky-800/50 px-2 py-0.5 rounded-full flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse"></span>
                    Otomatis (Ikuti DNA Asli)
                  </span>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/70 border border-emerald-800/50 px-2 py-0.5 rounded-full">
                      {lyricStyle.includes('Casual') ? 'Pop Kasual (To The Point)' : lyricStyle.includes('Poetic') ? 'Puitis & Sastra' : lyricStyle.includes('Raw') ? 'Curahan Hati' : 'Punchy & Berenergi'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setLyricStyle(AUTO_LYRIC_STYLE_ID)}
                      className="text-[10px] text-zinc-400 hover:text-sky-400 transition-colors cursor-pointer"
                      title="Kembalikan ke mode otomatis mengikuti lagu asli"
                    >
                      (Reset Otomatis)
                    </button>
                  </div>
                )}
              </div>

              {/* Auto Option Banner */}
              <button
                type="button"
                onClick={() => setLyricStyle(AUTO_LYRIC_STYLE_ID)}
                className={`w-full text-left p-3 rounded-xl border transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                  lyricStyle === AUTO_LYRIC_STYLE_ID
                    ? 'bg-zinc-850 border-sky-500/60 text-zinc-100 shadow-md ring-1 ring-sky-500/30'
                    : 'bg-zinc-900/40 border-zinc-800/80 text-zinc-400 hover:bg-zinc-850/50 hover:border-zinc-700/80 hover:text-zinc-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${lyricStyle === AUTO_LYRIC_STYLE_ID ? 'bg-sky-400 ring-2 ring-sky-400/30' : 'bg-zinc-600'}`} />
                    <span className={`text-xs font-semibold tracking-tight ${lyricStyle === AUTO_LYRIC_STYLE_ID ? 'text-white font-bold' : 'text-zinc-300'}`}>
                      Otomatis — Ikuti Karakter Asli Artis & Genre
                    </span>
                  </div>
                  <span
                    className={`text-[9px] px-2 py-0.5 rounded font-bold tracking-wider uppercase whitespace-nowrap ${
                      lyricStyle === AUTO_LYRIC_STYLE_ID
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                        : 'bg-zinc-800/60 text-zinc-500'
                    }`}
                  >
                    Default Rekomendasi
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-zinc-400">
                  Mendeteksi identitas musik asli secara cerdas (misal: Alan Walker = Melodic EDM Anthem, Rock = Gritty Rock, dsb.) dan menyesuaikan lirik secara alami tanpa memaksakan genre pop biasa.
                </p>
                <div className={`mt-2 pt-1.5 border-t text-[10px] italic font-mono truncate ${
                  lyricStyle === AUTO_LYRIC_STYLE_ID ? 'border-zinc-700/80 text-sky-300/80' : 'border-zinc-800/60 text-zinc-500'
                }`}>
                  "Mempertahankan genre, instrumen khas, vokal, dan tema emosional asli artis"
                </div>
              </button>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] font-medium text-zinc-500">
                  Atau pilih gaya lirik khusus di bawah (opsional - klik lagi untuk batalkan):
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {LYRIC_STYLES.map((style) => {
                  const isSelected = lyricStyle === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setLyricStyle(isSelected ? AUTO_LYRIC_STYLE_ID : style.id)}
                      className={`text-left p-3 rounded-xl border transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'bg-zinc-850 border-emerald-500/60 text-zinc-100 shadow-md ring-1 ring-emerald-500/30'
                          : 'bg-zinc-900/40 border-zinc-800/80 text-zinc-400 hover:bg-zinc-850/50 hover:border-zinc-700/80 hover:text-zinc-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-emerald-400 ring-2 ring-emerald-400/30' : 'bg-zinc-600'}`} />
                          <span className={`text-xs font-semibold tracking-tight ${isSelected ? 'text-white' : 'text-zinc-300'}`}>
                            {style.label}
                          </span>
                        </div>
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded font-bold tracking-wider uppercase whitespace-nowrap ${
                            isSelected
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-zinc-800/60 text-zinc-500'
                          }`}
                        >
                          {style.badge}
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-zinc-400 line-clamp-2">
                        {style.shortDesc}
                      </p>
                      <div className={`mt-2 pt-1.5 border-t text-[10px] italic font-mono truncate ${
                        isSelected ? 'border-zinc-700/80 text-zinc-300' : 'border-zinc-800/60 text-zinc-500'
                      }`}>
                        {style.example}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">Target Lang</label>
                <select className="w-full bg-zinc-900/80 border border-zinc-800 rounded-md px-3 py-2 text-xs font-medium text-zinc-200 appearance-none focus:ring-1 focus:ring-zinc-500 outline-none cursor-pointer" value={targetLanguage} onChange={(e) => setTargetLanguage(e.target.value)}>
                  {LANGUAGES.map(lang => <option key={lang} value={lang}>{lang}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">Source Lang</label>
                <select className="w-full bg-zinc-900/80 border border-zinc-800 rounded-md px-3 py-2 text-xs font-medium text-zinc-200 appearance-none focus:ring-1 focus:ring-zinc-500 outline-none cursor-pointer" value={referenceLanguage} onChange={(e) => setReferenceLanguage(e.target.value)}>
                  {LANGUAGES.map(lang => <option key={lang} value={lang}>{lang}</option>)}
                </select>
              </div>
            </div>

            <div className="space-y-3 pt-6 border-t border-zinc-800/50">
              <label className="text-[11px] font-semibold text-zinc-500 uppercase tracking-widest">AI Directives</label>
              <div className="grid grid-cols-1 gap-2">
                <ToggleItem 
                  label="Earworm Mode"
                  description="Catchy hooks & repetition"
                  active={earworm}
                  onToggle={() => setEarworm(!earworm)}
                  icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.382-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>}
                />
                <ToggleItem 
                  label="Humanize Vocals"
                  description="Breaths & organic ad-libs"
                  active={humanize}
                  onToggle={() => setHumanize(!humanize)}
                  icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>}
                />
                <ToggleItem 
                  label="Melody Guide"
                  description="Melodic contour instructions"
                  active={melodyGuide}
                  onToggle={() => setMelodyGuide(!melodyGuide)}
                  icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>}
                />
                <ToggleItem 
                  label="Add Guitar Solo"
                  description="Generate a fitting guitar solo"
                  active={guitarSolo}
                  onToggle={() => setGuitarSolo(!guitarSolo)}
                  icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m11.5 19.5-3-3"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m17 14-2.5-2.5"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.5 11.5 14 6l-4.5 4.5 5.5 5.5z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m22 9-3-3"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m8.5 15.5-5 5a1.99 1.99 0 0 1-2.81-2.81l5-5"/></svg>}
                />
                <ToggleItem 
                  label="Golden Ratio Climax"
                  description="Peak dynamics & drop at 61.8% (Phi)"
                  active={goldenRatio}
                  onToggle={() => setGoldenRatio(!goldenRatio)}
                  icon={
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  }
                />
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-zinc-800/50">
              <label className="text-[11px] font-semibold text-zinc-500 uppercase tracking-widest">Active Fusion Slots</label>
              <div className="flex gap-2 h-10">
                {lockOriginalInstruments ? (
                  <div className="flex-1 rounded-md bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-[10px] font-bold text-amber-300 uppercase tracking-widest gap-2">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    Original Instruments Locked (100% Faithful)
                  </div>
                ) : fusionStyles.length === 0 ? (
                  <div className="flex-1 rounded-md bg-zinc-900 border border-zinc-800 flex items-center justify-center text-[10px] font-medium text-zinc-500 uppercase tracking-widest">
                    Original Sound
                  </div>
                ) : (
                  [0, 1, 2].map(i => (
                    <div key={i} className={`flex-1 rounded-md border flex items-center justify-center text-[9px] font-semibold uppercase tracking-wider transition-all overflow-hidden px-1 text-center leading-tight ${fusionStyles[i] ? 'bg-zinc-100 border-transparent text-zinc-900' : 'bg-zinc-900/50 border-zinc-800 text-zinc-600 border-dashed'}`}>
                      {fusionStyles[i] || 'Empty'}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="flex items-center gap-2 text-[11px] font-semibold text-zinc-500 uppercase tracking-widest">
                Production Texture
              </label>
              <select className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-sm text-zinc-200 font-medium appearance-none cursor-pointer focus:ring-1 focus:ring-zinc-400 outline-none" value={texture} onChange={(e) => setTexture(e.target.value)}>
                {PRODUCTION_TEXTURES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            <div className="space-y-4 pt-4">
              <h3 className="text-[11px] font-semibold text-zinc-500 uppercase tracking-widest">Advanced Modifiers</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] text-zinc-400 font-medium">Vocal Type</label>
                  <select className="w-full bg-zinc-900/80 border border-zinc-800 rounded-md px-3 py-2 text-xs text-zinc-200 focus:ring-1 focus:ring-zinc-500 appearance-none cursor-pointer outline-none" value={vocalType} onChange={(e) => setVocalType(e.target.value)}>
                    {VOCAL_TYPES.map(v => <option key={v} value={v}>{v}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] text-zinc-400 font-medium">Tempo</label>
                  <select className="w-full bg-zinc-900/80 border border-zinc-800 rounded-md px-3 py-2 text-xs text-zinc-200 focus:ring-1 focus:ring-zinc-500 appearance-none cursor-pointer outline-none" value={tempoModifier} onChange={(e) => setTempoModifier(e.target.value)}>
                    {TEMPO_MODIFIERS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] text-zinc-400 font-medium">Structure</label>
                  <select className="w-full bg-zinc-900/80 border border-zinc-800 rounded-md px-3 py-2 text-xs text-zinc-200 focus:ring-1 focus:ring-zinc-500 appearance-none cursor-pointer outline-none" value={songStructure} onChange={(e) => setSongStructure(e.target.value)}>
                    {SONG_STRUCTURES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-4">
              <div className="flex justify-between items-center mb-2">
                <label className="text-[11px] font-semibold text-zinc-500 uppercase tracking-widest">Available Fusion Styles</label>
                {fusionStyles.length > 0 && !lockOriginalInstruments && (
                  <button type="button" onClick={() => setFusionStyles([])} className="text-[10px] font-bold text-zinc-400 uppercase hover:text-zinc-100 transition-colors">Clear</button>
                )}
              </div>
              {lockOriginalInstruments && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-300 text-xs flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2 text-[11px]">
                    <svg className="w-4 h-4 shrink-0 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    <span>Instrumen asli terkunci 100%. Pilihan genre di bawah dinonaktifkan.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLockOriginalInstruments(false)}
                    className="text-[10px] font-bold text-zinc-100 bg-amber-500/20 hover:bg-amber-500/30 px-2.5 py-1 rounded border border-amber-500/40 uppercase tracking-wider whitespace-nowrap cursor-pointer transition-colors"
                  >
                    Buka Kunci
                  </button>
                </div>
              )}
              <div className={`flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-2 custom-scrollbar transition-opacity ${lockOriginalInstruments ? 'opacity-40 pointer-events-none' : ''}`}>
                {FUSION_PRESETS.map(preset => {
                  const selectionIndex = fusionStyles.indexOf(preset);
                  const isActive = selectionIndex !== -1;
                  return (
                    <button key={preset} type="button" onClick={() => toggleFusion(preset)} className={`relative text-[10px] font-medium px-2.5 py-1.5 rounded-md transition-all border ${isActive ? 'bg-zinc-100 border-zinc-100 text-zinc-950 font-bold' : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}`}>
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-zinc-800/50">
              <div className="flex justify-between items-center">
                <label className="text-[11px] font-semibold text-zinc-500 uppercase tracking-widest">Creativity Level</label>
                <span className="text-zinc-300 font-mono text-sm font-semibold">{creativity}%</span>
              </div>
              <input type="range" min="0" max="100" className="w-full h-1 bg-zinc-800 rounded-full appearance-none cursor-pointer accent-zinc-300" value={creativity} onChange={(e) => setCreativity(parseInt(e.target.value))} />
            </div>

            <button 
              disabled={
                (status !== AppStatus.IDLE && status !== AppStatus.COMPLETED && status !== AppStatus.ERROR) ||
                retryCountdown > 0
              } 
              className="w-full mt-8 py-4 bg-zinc-100 hover:bg-white disabled:bg-zinc-800 disabled:text-zinc-500 rounded-xl text-zinc-950 font-display font-medium text-sm tracking-widest shadow-sm transition-all flex items-center justify-center uppercase"
            >
              {retryCountdown > 0
                ? `Rate Limited (Wait ${retryCountdown}s)`
                : status === AppStatus.IDLE || status === AppStatus.COMPLETED || status === AppStatus.ERROR 
                ? 'Generate Configuration' 
                : 'Processing...'}
            </button>
          </form>
          {error && (
            <div className="p-4 bg-red-950/30 border border-red-900/50 rounded-xl text-red-400 text-sm space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="flex-1">{error}</span>
                {retryCountdown > 0 ? (
                  <button
                    type="button"
                    disabled
                    className="px-3 py-1 bg-red-950/60 text-red-400/50 text-xs font-semibold rounded-md border border-red-900/40 cursor-not-allowed whitespace-nowrap uppercase tracking-wider"
                  >
                    Wait {retryCountdown}s
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleGenerate()}
                    className="px-3 py-1 bg-red-900/40 hover:bg-red-900/70 text-red-200 text-xs font-semibold rounded-md border border-red-800/60 transition-colors whitespace-nowrap cursor-pointer uppercase tracking-wider"
                  >
                    Retry Now
                  </button>
                )}
              </div>
              <div className="pt-2 border-t border-red-900/40 flex items-center justify-between text-xs text-red-300/80">
                <span>Ingin bebas dari batasan kuota bersama?</span>
                <button
                  type="button"
                  onClick={() => setShowApiKeyModal(true)}
                  className="text-zinc-200 hover:text-white underline font-semibold text-xs ml-2 cursor-pointer flex items-center gap-1"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                  </svg>
                  Gunakan API Key Sendiri
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="lg:col-span-7 space-y-6">
          {(status === AppStatus.EXTRACTING || status === AppStatus.ANALYZING || status === AppStatus.FUSING) && (
            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-12 flex flex-col items-center justify-center space-y-6 min-h-[400px] relative overflow-hidden">
               <div className="absolute top-0 left-0 w-full h-0.5 bg-zinc-900">
                  <div className="h-full bg-zinc-400 animate-loading-bar"></div>
               </div>
              <div className="relative w-16 h-16">
                <div className="absolute inset-0 border-2 border-zinc-800 rounded-full"></div>
                <div className="absolute inset-0 border-2 border-zinc-100 rounded-full border-t-transparent animate-spin"></div>
              </div>
              <div className="text-center">
                <h3 className="font-display text-xl font-medium text-zinc-100 mb-2">
                  {status === AppStatus.EXTRACTING ? 'Fetching YouTube Data...' : 
                   status === AppStatus.ANALYZING ? 'Deconstructing Song DNA...' : 'Generating Fusion Prompt...'}
                </h3>
                <p className="text-zinc-500 text-[10px] uppercase tracking-widest font-semibold">Please wait</p>
              </div>
            </div>
          )}
          {result && status === AppStatus.COMPLETED && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-700">
              {getYouTubeVideoId(url) && (
                <div className="w-full aspect-video rounded-2xl overflow-hidden border border-zinc-800 shadow-xl bg-zinc-950">
                  <iframe 
                    width="100%" 
                    height="100%" 
                    src={`https://www.youtube.com/embed/${getYouTubeVideoId(url)}`} 
                    title="YouTube Reference" 
                    frameBorder="0" 
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                    allowFullScreen
                  ></iframe>
                </div>
              )}
              <MusicDashboard analysis={result.analysis} sourceTitle={result.sourceTitle} thumbnail={result.thumbnail} />
              <ResultSection output={result.fusion} sourceTitle={result.sourceTitle} />
            </div>
          )}
          {status === AppStatus.IDLE && (
            <div className="bg-zinc-950 border border-zinc-800 border-dashed rounded-2xl p-12 flex flex-col items-center justify-center space-y-4 min-h-[400px] text-zinc-500 group">
              <div className="w-16 h-16 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform duration-500">
                <svg className="w-6 h-6 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" /></svg>
              </div>
              <p className="font-display text-lg font-medium text-zinc-300">Ready for Analysis</p>
              <p className="text-xs text-center max-w-xs text-zinc-500 leading-relaxed">
                Input a YouTube link to begin. Leave "Fusion Styles" empty if you want to stay faithful to the original sound.
              </p>
            </div>
          )}
        </section>
      </main>
      <footer className="w-full mt-24 py-8 border-t border-zinc-900 text-center text-zinc-600 text-[10px] uppercase tracking-widest font-semibold">
        &copy; {new Date().getFullYear()} VibeFusion AI • Minimal UI
      </footer>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #27272a; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #3f3f46; }
        @keyframes loading-bar { 0% { width: 0%; left: 0; } 50% { width: 30%; left: 70%; } 100% { width: 0%; left: 0; } }
        .animate-loading-bar { animation: loading-bar 2s ease-in-out infinite; }
      `}</style>
    </div>
  );
}
