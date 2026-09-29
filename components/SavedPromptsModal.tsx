import React, { useState, useEffect } from 'react';
import { getSavedPrompts, deletePrompt } from '../services/firebase';

import { Timestamp } from 'firebase/firestore';

interface SavedPrompt {
  id: string;
  title: string;
  sourceTitle: string;
  sunoPrompt: string;
  lyrics: string;
  createdAt: Timestamp;
}

export const SavedPromptsModal = ({ onClose }: { onClose: () => void }) => {
  const [prompts, setPrompts] = useState<SavedPrompt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const fetchPrompts = async () => {
      setLoading(true);
      const data = await getSavedPrompts();
      if (mounted) {
        setPrompts(data as SavedPrompt[]);
        setLoading(false);
      }
    };
    fetchPrompts();
    return () => { mounted = false; };
  }, []);

  const fetchPromptsAgain = async () => {
    setLoading(true);
    const data = await getSavedPrompts();
    setPrompts(data as SavedPrompt[]);
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this prompt?")) {
      await deletePrompt(id);
      fetchPromptsAgain();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-md animate-in fade-in">
      <div className="bg-zinc-900 border border-zinc-800 w-full max-w-4xl max-h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="p-6 md:p-8 border-b border-zinc-800/80 flex justify-between items-center bg-zinc-900">
          <h2 className="text-lg md:text-xl font-display font-medium text-zinc-100 tracking-wide">Saved Configurations</h2>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-full transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="p-6 md:p-8 overflow-y-auto flex-1 space-y-5 custom-scrollbar bg-zinc-950">
          {loading ? (
            <div className="text-center text-[13px] font-medium text-zinc-500 py-12 flex items-center justify-center gap-3 animate-pulse">
               <svg className="animate-spin h-4 w-4 text-zinc-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
               Loading Saved Prompts
            </div>
          ) : prompts.length === 0 ? (
            <div className="text-center py-20 flex flex-col items-center gap-3">
              <svg className="w-10 h-10 text-zinc-800" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
              <h3 className="font-medium text-zinc-400 text-sm">No Saved Configurations</h3>
              <p className="text-[11px] text-zinc-500 max-w-sm">When you generate a prompt, click 'Save Online' to store it here for future reference.</p>
            </div>
          ) : (
            prompts.map(prompt => (
              <div key={prompt.id} className="bg-zinc-900 border border-zinc-800 p-5 rounded-xl flex flex-col gap-4">
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <h3 className="font-display font-medium text-lg text-zinc-100">{prompt.title}</h3>
                    <p className="text-[11px] text-zinc-500 font-medium mt-1">Source DNA: {prompt.sourceTitle}</p>
                  </div>
                  <button onClick={() => handleDelete(prompt.id)} className="text-zinc-500 hover:text-red-400 text-[10px] font-bold uppercase tracking-widest p-1 transition-colors">Delete</button>
                </div>
                <div className="bg-zinc-950 p-4 rounded-lg border border-zinc-800/50 font-mono text-[13px] text-zinc-300">
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest block mb-1.5 border-b border-zinc-800/50 pb-1.5">Style Prompt</span>
                  {prompt.sunoPrompt}
                </div>
                <details className="group">
                  <summary className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest cursor-pointer mt-1 hover:text-zinc-100 transition-colors inline-block">View Full Lyrics</summary>
                  <div className="mt-3 bg-zinc-950 p-4 rounded-lg border border-zinc-800/50 font-mono text-[13px] text-zinc-400 whitespace-pre-wrap max-h-48 overflow-y-auto custom-scrollbar leading-relaxed">
                    {prompt.lyrics}
                  </div>
                </details>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
