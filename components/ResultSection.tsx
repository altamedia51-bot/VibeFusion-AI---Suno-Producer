
import React, { useState } from 'react';
import { SunoOutput } from '../types';
import { savePrompt } from '../services/firebase';
import { getAuth } from 'firebase/auth';

interface Props {
  output: SunoOutput;
  sourceTitle: string;
}

export const ResultSection: React.FC<Props> = ({ output, sourceTitle }) => {
  const [activeTab, setActiveTab] = useState<'remix' | 'original'>('remix');
  const [copiedTitle, setCopiedTitle] = useState(false);
  const [copiedStyle, setCopiedStyle] = useState(false);
  const [copiedLyrics, setCopiedLyrics] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  const currentLyrics = activeTab === 'remix' ? output.lyrics : output.original_lyrics;

  const auth = getAuth();
  const user = auth.currentUser;

  const handleSaveOnline = async () => {
    if (!user) {
      setSaveStatus('Please log in to save');
      setTimeout(() => setSaveStatus(null), 3000);
      return;
    }
    
    setIsSaving(true);
    try {
      await savePrompt(sourceTitle, output.title, output.suno_style_prompt, output.lyrics);
      setSaveStatus('Saved Successfully!');
    } catch (err) {
      console.error(err);
      setSaveStatus('Failed to save');
    } finally {
      setIsSaving(false);
      setTimeout(() => setSaveStatus(null), 3000);
    }
  };

  const handleSaveToTxt = () => {
    const textBlob = `=== VIBEFUSION AI RESULT ===\n\n` +
      `TITLE: \n${output.title}\n\n` +
      `SUNO STYLE PROMPT: \n${output.suno_style_prompt}\n\n` +
      `LYRICS: \n${output.lyrics}\n`;
    
    const blob = new Blob([textBlob], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${output.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_suno_prompt.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = async (text: string, type: 'title' | 'style' | 'lyrics') => {
    await navigator.clipboard.writeText(text);
    if (type === 'title') {
      setCopiedTitle(true);
      setTimeout(() => setCopiedTitle(false), 2000);
    } else if (type === 'style') {
      setCopiedStyle(true);
      setTimeout(() => setCopiedStyle(false), 2000);
    } else {
      setCopiedLyrics(true);
      setTimeout(() => setCopiedLyrics(false), 2000);
    }
  };

  const renderHighlightedLyrics = (text: string) => {
    if (!text) return null;
    const parts = text.split(/(\[.*?\])/g);
    return parts.map((part, i) => {
      if (part.startsWith('[') && part.endsWith(']')) {
        const isSection = /intro|verse|chorus|bridge|hook|outro|break|solo/i.test(part);
        const isEnhancement = /breath|sigh|chuckle|whisper|rising|falling|staccato|belt|throat|laugh|shouted|fades/i.test(part);
        
        return (
          <span 
            key={i} 
            className={`font-mono font-bold rounded px-2 py-0.5 border inline-block my-1 transition-all shadow-sm ${
              isSection 
                ? 'text-white bg-indigo-600 border-indigo-400 block w-fit mb-2 mt-4' 
                : isEnhancement
                ? 'text-amber-400 bg-amber-500/10 border-amber-500/20 italic text-xs'
                : 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20 text-xs'
            }`}
          >
            {part}
          </span>
        );
      }
      return <span key={i} className="font-mono leading-relaxed">{part}</span>;
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 bg-zinc-900 border border-zinc-800 p-5 rounded-xl shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center border border-zinc-700/50">
            <svg className="w-5 h-5 text-zinc-100" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          </div>
          <div>
            <h2 className="font-display text-lg font-medium text-zinc-100 uppercase tracking-widest">Ready for Suno AI</h2>
            <p className="text-[11px] text-zinc-500 font-medium">Your generated configuration is compiled.</p>
          </div>
        </div>
        <div className="flex gap-2 items-center">
          {saveStatus && <span className="text-[11px] font-semibold text-emerald-400 mr-2">{saveStatus}</span>}
          <button 
            onClick={handleSaveOnline}
            disabled={isSaving}
            className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-zinc-100 px-4 py-2 rounded-md font-medium text-[10px] uppercase tracking-widest shadow-sm transition-all flex items-center gap-2"
          >
            <svg className="w-4 h-4 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" /></svg>
            {isSaving ? 'Saving...' : 'Save Online'}
          </button>
          <button 
            onClick={handleSaveToTxt}
            className="bg-zinc-100 hover:bg-white text-zinc-950 px-4 py-2 rounded-md font-bold text-[10px] uppercase tracking-widest shadow-sm transition-all flex items-center gap-2 border border-zinc-200"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            Export .txt
          </button>
        </div>
      </div>

      <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 md:p-8 space-y-6">
        <div>
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-[11px] font-semibold text-zinc-500 uppercase tracking-widest">Generated Title</h3>
            <button
              onClick={() => copyToClipboard(output.title, 'title')}
              className="text-[10px] font-bold text-zinc-400 hover:text-zinc-100 uppercase transition-colors"
            >
              {copiedTitle ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="bg-zinc-900/50 p-4 rounded-lg border border-zinc-800/80 font-display font-medium text-xl text-zinc-100">
            {output.title}
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-[11px] font-semibold text-zinc-500 uppercase tracking-widest">Style Prompt</h3>
            <button
              onClick={() => copyToClipboard(output.suno_style_prompt, 'style')}
              className="text-[10px] font-bold text-zinc-400 hover:text-zinc-100 uppercase transition-colors"
            >
              {copiedStyle ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="bg-zinc-900/50 p-4 rounded-lg border border-zinc-800/80 font-mono text-zinc-300 text-[13px] leading-relaxed break-words">
            {output.suno_style_prompt}
          </div>
        </div>
      </div>

      <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 border-b border-zinc-800/80 pb-4">
          <div className="flex items-center gap-6">
            <h3 className="text-[11px] font-semibold text-zinc-500 uppercase tracking-widest">Lyrics Workspace</h3>
            <div className="flex gap-2">
              <button 
                onClick={() => setActiveTab('remix')}
                className={`text-[10px] font-bold uppercase tracking-widest transition-all pb-1 border-b-2 ${activeTab === 'remix' ? 'text-zinc-100 border-zinc-100' : 'text-zinc-500 border-transparent hover:text-zinc-300'}`}
              >
                Fusion Output
              </button>
              <button 
                onClick={() => setActiveTab('original')}
                className={`text-[10px] font-bold uppercase tracking-widest transition-all pb-1 border-b-2 ${activeTab === 'original' ? 'text-zinc-100 border-zinc-100' : 'text-zinc-500 border-transparent hover:text-zinc-300'}`}
              >
                Original Base
              </button>
            </div>
          </div>
          <button
            onClick={() => copyToClipboard(currentLyrics, 'lyrics')}
            className={`px-4 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-widest transition-all ${
              copiedLyrics 
              ? 'bg-zinc-100 text-zinc-950' 
              : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100'
            }`}
          >
            {copiedLyrics ? 'Copied!' : 'Copy Lyrics'}
          </button>
        </div>

        <div className="bg-zinc-900/40 p-6 rounded-lg border border-zinc-800/50 font-mono text-zinc-300 leading-loose whitespace-pre-wrap max-h-[700px] overflow-y-auto custom-scrollbar text-[13px]">
          {renderHighlightedLyrics(currentLyrics)}
        </div>
      </div>
    </div>
  );
};
