import { GenerationResult } from "../types";

export const API_KEY_STORAGE_KEY = 'vibefusion_user_gemini_api_key';

export function getStoredApiKey(): string {
  try {
    return localStorage.getItem(API_KEY_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      localStorage.setItem(API_KEY_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(API_KEY_STORAGE_KEY);
    }
  } catch (e) {
    console.error('Failed to save API key to localStorage', e);
  }
}

export function removeStoredApiKey(): void {
  try {
    localStorage.removeItem(API_KEY_STORAGE_KEY);
  } catch (e) {
    console.error('Failed to remove API key from localStorage', e);
  }
}

export function hasCustomApiKey(): boolean {
  return Boolean(getStoredApiKey());
}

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
  enhancements: { earworm: boolean; humanize: boolean; melodyGuide: boolean; guitarSolo: boolean; goldenRatio?: boolean },
  customLyrics: string,
  refArrangement: string,
  refInstruments: string,
  refVibe: string,
  vocalType: string,
  tempoModifier: string,
  songStructure: string,
  overrideApiKey?: string,
  lockOriginalInstruments?: boolean,
  lyricStyle?: string
): Promise<GenerationResult> {
  const activeKey = (overrideApiKey && overrideApiKey.trim()) || getStoredApiKey();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (activeKey) {
    headers['x-gemini-api-key'] = activeKey;
  }

  const response = await fetch('/api/music-fusion', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      apiKey: activeKey || undefined,
      youtubeTitle,
      fusionStyles,
      lockOriginalInstruments,
      lyricStyle,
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
