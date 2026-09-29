
import React from 'react';
import { MusicAnalysis } from '../types';

interface Props {
  analysis: MusicAnalysis;
  sourceTitle?: string;
  thumbnail?: string;
}

export const MusicDashboard: React.FC<Props> = ({ analysis, sourceTitle, thumbnail }) => {
  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 md:p-8 space-y-8 shadow-sm">
      <div className="flex flex-col md:flex-row gap-6 items-center">
        {thumbnail && (
          <img 
            src={thumbnail} 
            alt="Thumbnail" 
            className="w-full md:w-32 aspect-video rounded-md object-cover shadow-sm border border-zinc-800"
          />
        )}
        <div className="flex-1 text-center md:text-left">
          <h2 className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest mb-1.5 flex items-center justify-center md:justify-start gap-1.5">
            <svg className="w-3.5 h-3.5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            Source DNA Analyzed
          </h2>
          <p className="font-display text-zinc-100 font-medium truncate max-w-md text-lg bg-zinc-900/50 inline-block px-3 py-1.5 rounded-md border border-zinc-800/80">{sourceTitle || 'Unknown Reference'}</p>
          <div className="flex flex-wrap gap-2 mt-4 justify-center md:justify-start">
            <span className="px-2.5 py-1 bg-zinc-900 text-zinc-300 border border-zinc-800 rounded-md text-[10px] font-medium tracking-widest uppercase">
              {analysis.originalGenre}
            </span>
            <span className="px-2.5 py-1 bg-zinc-900 text-zinc-300 border border-zinc-800 rounded-md text-[10px] font-medium tracking-widest uppercase">
              {analysis.mood}
            </span>
            <span className="px-2.5 py-1 bg-zinc-900 text-zinc-300 border border-zinc-800 rounded-md text-[10px] font-medium tracking-widest uppercase">
              {analysis.bpm} BPM
            </span>
            <span className="px-2.5 py-1 bg-zinc-900 text-zinc-300 border border-zinc-800 rounded-md text-[10px] font-medium tracking-widest uppercase">
              Key: {analysis.key}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 bg-zinc-900/50 rounded-xl border border-zinc-800">
          <h3 className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest mb-3">Detected Instruments</h3>
          <div className="flex flex-wrap gap-2">
            {analysis.dominantInstruments.map((inst, i) => (
              <span key={i} className="text-[11px] font-medium text-zinc-300 bg-zinc-800/80 border border-zinc-700/50 px-2.5 py-1 rounded">
                {inst}
              </span>
            ))}
          </div>
        </div>
        <div className="p-5 bg-zinc-900/50 rounded-xl border border-zinc-800">
          <h3 className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest mb-3">Vocal Profile</h3>
          <div className="flex items-center gap-3">
             <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
                <div 
                  className="bg-zinc-300 h-1.5 rounded-full transition-all duration-1000" 
                  style={{ width: analysis.autotuneLevel === 'None' ? '10%' : analysis.autotuneLevel === 'Light' ? '40%' : '100%' }}
                />
             </div>
             <span className="text-[11px] font-medium text-zinc-300 shrink-0 uppercase tracking-wider">{analysis.autotuneLevel} Tuning</span>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest mb-3">Original Sub-Structure</h3>
        <div className="flex flex-wrap gap-2 items-center">
          {analysis.structure.map((part, i) => (
            <React.Fragment key={i}>
              <div className="px-2.5 py-1.5 bg-zinc-900/80 border border-zinc-800 rounded-md text-[10px] font-mono text-zinc-400 font-medium">
                {part}
              </div>
              {i < analysis.structure.length - 1 && (
                <div className="w-3 h-px bg-zinc-800 mx-0.5" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};
