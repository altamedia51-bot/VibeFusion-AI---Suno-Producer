import { GenerationResult } from "../types";

export class MusicGenerationError extends Error {
  retryAfter?: number;
  statusCode?: number;

  constructor(message: string, retryAfter?: number, statusCode?: number) {
    super(message);
    this.name = "MusicGenerationError";
    this.retryAfter = retryAfter;
    this.statusCode = statusCode;
  }
}

export async function processMusicFusion(
  youtubeTitle: string,
  fusionStyles: string[],
  referenceLanguage: string,
  targetLanguage: string,
  creativityLevel: number,
  productionTexture: string,
  enhancements: { earworm: boolean; humanize: boolean; melodyGuide: boolean; guitarSolo: boolean },
  customLyrics: string,
  refArrangement: string,
  refInstruments: string,
  refVibe: string,
  vocalType: string,
  tempoModifier: string,
  songStructure: string
): Promise<GenerationResult> {
  const response = await fetch('/api/music-fusion', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      youtubeTitle,
      fusionStyles,
      referenceLanguage,
      targetLanguage,
      creativityLevel,
      productionTexture,
      enhancements,
      customLyrics,
      refArrangement,
      refInstruments,
      refVibe,
      vocalType,
      tempoModifier,
      songStructure,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new MusicGenerationError(
      errorData?.error || `Generation failed with status ${response.status}`,
      errorData?.retryAfter,
      response.status
    );
  }

  const data = await response.json();
  return data as GenerationResult;
}

export async function getYoutubeMetadata(url: string) {
  try {
    const response = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(url)}`);
    const data = await response.json();
    return {
      title: data.title || "Unknown Song",
      thumbnail: data.thumbnail_url || "https://picsum.photos/400/225"
    };
  } catch {
    return {
      title: "YouTube Song",
      thumbnail: "https://picsum.photos/400/225"
    };
  }
}
