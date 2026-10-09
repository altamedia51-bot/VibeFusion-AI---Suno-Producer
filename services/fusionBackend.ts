import { GoogleGenAI, Type } from '@google/genai';

export class BackendError extends Error {
  statusCode: number;
  retryAfter?: number;

  constructor(message: string, statusCode = 500, retryAfter?: number) {
    super(message);
    this.name = 'BackendError';
    this.statusCode = statusCode;
    this.retryAfter = retryAfter;
  }
}

let defaultAiClient: GoogleGenAI | null = null;

function getAI(customKey?: string): GoogleGenAI {
  const cleanKey = customKey ? customKey.trim() : '';
  const apiKey = cleanKey || process.env.GEMINI_API_KEY || process.env.API_KEY;

  if (!apiKey) {
    throw new BackendError(
      'Gemini API Key belum disetel. Masukkan Gemini API Key Anda sendiri melalui tombol "API Key" di pojok kanan atas, atau atur GEMINI_API_KEY di environment variables.',
      401
    );
  }

  // If a custom user key was provided, create a fresh client for this request
  if (cleanKey) {
    return new GoogleGenAI({
      apiKey: cleanKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  // Reuse default client for server-configured key
  if (!defaultAiClient) {
    defaultAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return defaultAiClient;
}

const SYSTEM_PROMPT = `You are a visionary AI Music Producer and Creative Lyricist. 
Your goal is to generate a Suno AI prompt based on a reference song.

CORE RESPONSIBILITY:
1. MUSICALITY: Analyze the reference song's DNA (Genre, BPM, Mood).
2. LYRICISM: You MUST write lyrics in the requested [Target Language]. Do NOT just copy the original lyrics verbatim. You must adapt, translate, or rewrite them to fit the melody while using the target language.

ANALYSIS PHASE:
- Identify the TRUE ORIGINAL GENRE, ARTIST SIGNATURE, and AUTHENTIC MASTER TEMPO (BPM) of the reference song.
- ARTIST & GENRE FIDELITY (DO NOT MISCLASSIFY):
  * If the reference song is by an electronic/EDM producer or artist (e.g. Alan Walker, Avicii, Martin Garrix, Marshmello, Zedd): You MUST preserve their authentic signature genre (e.g. Melodic EDM, Electro-Pop Anthem, Future Bass), signature saw synth leads, sidechained atmospheric pads, punchy electronic drums, and EDM drops ([Buildup], [Melodic Drop: Signature Saw Synth Hook]). NEVER dumb down Alan Walker or EDM artists into generic bedroom/acoustic pop!
  * If the reference song is an intimate acoustic or chill ballad (like DA TI - Take Me There): Faithfully preserve its relaxed tempo (~95-100 BPM) and genre (Dreamy Indie Pop / Chillout) without injecting unwanted dance club beats.
  * Always analyze the authentic official original studio release, never third-party unofficial bootleg remixes.
- Determine the true original BPM, Key, and Mood accurately.

MODE SELECTION:
1. FUSION MODE (Styles provided): Blend original DNA with new styles.
2. FAITHFUL MODE (No styles or lockOriginalInstruments): Keep the musical genre, instruments, and vibe exactly like the original, BUT write NEW/ADAPTED lyrics in the Target Language.
3. STRICT ORIGINAL INSTRUMENTS LOCK (FAITHFUL 100%): When lockOriginalInstruments is enabled, you MUST guarantee 100% fidelity to the original reference track's acoustic/electronic instrumentation, tempo (BPM), and sonic DNA. If the song is Melodic EDM (Alan Walker), lock the EDM synths, electronic drums, and drops. If it is Acoustic Rock (Creed), lock the guitars and rock drums. Replicate the reference song's authentic instrumentation faithfully in the Suno Style Prompt and metatags.

MELODY & CATCHINESS BLUEPRINT:
1. RHYTHM: Focus on emotive delivery. Do NOT use artificial fillers like "Tak-dung" or "Boom-bap".
2. STRUCTURE: Use [Verse], [Chorus], [Bridge], [Outro].
3. METATAGS: Use [Chorus: Catchy Melody], [Hook: Viral Earworm], [Hook: Infectious Melody].
4. EARWORM MODE: If Earworm Mode is active, you MUST aggressively prioritize hooks. Use repetitive, highly memorable lyrical motifs. The chorus must be an absolute earworm that sticks in the listener's head instantly. Use simple, punchy phrasing and rhythmic repetition. Force the AI to create a melody that is impossible to forget.
5. GOLDEN RATIO CLIMAX (PHI ~ 0.618): If Golden Ratio Climax is active, mathematically and dynamically engineer the song structure around the 61.8% golden point. Place the highest emotional peak, modulation/key change, or massive drop between the Bridge and the Final Chorus. Insert metatags like [Golden Ratio Climax: Peak Dynamics], [Explosive Drop at 61.8%], or [Modulation Climax].

STRICT FORMATTING RULE (DESCRIPTIVE METATAGS):
1. Use SQUARE BRACKETS [ ].
2. You MUST use HIGHLY DESCRIPTIVE tags that inject the musical DNA directly into the structure.
3. Do NOT just write [Verse] or [Chorus]. You MUST inject the instruments, vibe, and energy into the tags based on the target style.
4. EXAMPLES: [Acoustic Guitar Intro], [Melancholic Verse], [Heavy Distortion Chorus], [Emotional Bridge], [Epic Guitar Solo], [Fading Outro], [Building Pre-Chorus], [Melodic Drop: Signature Saw Synth Hook].
5. IN-LYRIC CUES: [High Note], [Ad-lib], [Drop], [Vocal Run], [Breath], [Sigh].

SUNO STYLE PROMPT:
- Format: "[BPM] BPM, [Mood], [Genres], [Production Texture], [Vocal Style]".
- FAITHFUL MODE: [Genres] tag must strictly match the original song (e.g., "Melodic EDM, Electro-Pop Anthem" for Alan Walker; "Post-Grunge, Alternative Rock" for Creed).

STRICT LYRIC RULE:
- LYRICS MUST BE IN THE [TARGET LANGUAGE].
- If Target Language is Indonesian, lyrics MUST be Indonesian.
- If Target Language is English, rewrite them creatively, do not copy-paste 100%.
- If Target Language is Javanese, you MUST use the "é" character for the "e" sound (e.g., "rasané" instead of "rasane", "kowé" instead of "kowe").

LYRIC TONE & STYLE RULES:
- If Lyric Style is 'Auto (Match Original Artist & Song DNA)' or empty:
  * PRESERVE ORIGINAL ARTIST & SONG DNA 100% (DEFAULT / RECOMMENDED):
    - Deeply identify the reference artist, genre, sound aesthetics, and core emotional themes of the song.
    - NEVER classify electronic/EDM artists as generic "Pop"! For Alan Walker (e.g. "Hero" with Sasha Alex Sloan): The genre is strictly Melodic EDM / Electro-Pop Anthem / Future Bass. Feature Alan Walker's iconic saw synth leads, sidechained atmospheric pads, punchy electronic drums, emotional vocal delivery, buildups, and uplifting anthemic drops ([Buildup], [Melodic Drop: Signature Saw Synth Hook]).
    - For Rock/Grunge artists (e.g. Creed, Nickelback, Linkin Park): Strictly preserve heavy guitars, driving drums, and raw vocal energy.
    - The lyrics must authentically match the song's real emotional depth, themes, and narrative without forcing an artificial style.
- If Lyric Style is 'Casual Pop (Conversational & Direct)':
  * ZERO POETRY / ZERO LITERARY ORNAMENTS:
    - Absolutely NO poetic metaphors, flowery symbols, or personifications (NEVER write lines like "where the stars are wide awake", "the wind is whispering", "dancing shadows", "chasing echoes", "paper sins", or "rhythm of the cold concrete").
    - Speak PLAINLY, CLEARLY, and DIRECTLY like two people having an honest, natural conversation in real life.
    - Instead of poetic fluff like "where the stars are wide awake", say plain things like "somewhere far away from here" or "anywhere you wanna go".
    - Instead of "chasing the night", say "let's just get out of this town".
    - Instead of "our souls collide", say "I just really wanna be with you".
    - Use everyday casual pop words: simple, honest, conversational, and effortless to understand on first listen.
  * GROUNDED & LOGICAL: Every single sentence must sound like something a real person would actually say out loud without sounding theatrical or like a poetry book.
  * THEMATIC DIVERSITY (NO CLICHÉS): DO NOT fixate on cliché tropes like "phone", "calling on the phone", or "staring at a screen". Keep story themes rich, varied, and inspired by the song's true narrative—whether it's driving through late-night streets, sharing a quiet moment, longing for escape, talking face-to-face, or making memories together.
  * Lines must be clear, conversational, punchy, and effortless to sing.
  * NOTE: Even in Casual Pop, DO NOT strip away electronic/EDM or rock instrumentation if the original track has them.
- If Lyric Style is 'Poetic & Cinematic (Visual & Metaphorical)':
  Use rich literary imagery, symbolic metaphors, visual depth, and evocative poetic cadence.
- If Lyric Style is 'Raw & Emotional (Vulnerable Confession)':
  Intimate, diary-like confessions, intense emotional vulnerability, unvarnished honesty.
- If Lyric Style is 'Punchy & Anthemic (Catchy Rhymes)':
  High energy, rhythmic wordplay, singalong rhymes, and anthemic chants.`;

const CANDIDATE_MODELS = ['gemini-3.1-flash-lite', 'gemini-2.5-flash', 'gemini-flash-latest', 'gemini-3.8-flash'];

interface GenerateOptions {
  contents: string;
  config: {
    systemInstruction: string;
    responseMimeType: string;
    responseSchema: unknown;
  };
}

async function generateWithFallback(ai: GoogleGenAI, options: GenerateOptions) {
  let lastError: unknown = null;

  for (const model of CANDIDATE_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: options.contents,
        config: options.config as Parameters<typeof ai.models.generateContent>[0]['config'],
      });
      if (response.text) {
        return response;
      }
    } catch (err: unknown) {
      lastError = err;
      const errMessage = err instanceof Error ? err.message : String(err);
      
      const isRateLimited = errMessage.includes('429') || 
                            errMessage.includes('RESOURCE_EXHAUSTED') || 
                            errMessage.includes('quota') ||
                            errMessage.includes('Quota exceeded');
      const isUnavailable = errMessage.includes('503') || 
                            errMessage.includes('UNAVAILABLE') || 
                            errMessage.includes('high demand');

      // If rate limited on this model's quota bucket, immediately try next model candidate with separate quota
      if (isRateLimited) {
        continue;
      }

      // If temporarily unavailable (503), do one quick retry
      if (isUnavailable) {
        try {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          const retryResponse = await ai.models.generateContent({
            model,
            contents: options.contents,
            config: options.config as Parameters<typeof ai.models.generateContent>[0]['config'],
          });
          if (retryResponse.text) {
            return retryResponse;
          }
        } catch (retryErr: unknown) {
          lastError = retryErr;
        }
      }
    }
  }

  throw lastError || new Error('All model candidates failed.');
}

export interface FusionRequestParams {
  apiKey?: string;
  youtubeTitle?: string;
  fusionStyles?: string[];
  lockOriginalInstruments?: boolean;
  lyricStyle?: string;
  referenceLanguage?: string;
  targetLanguage?: string;
  creativityLevel?: number;
  productionTexture?: string;
  enhancements?: {
    earworm?: boolean;
    humanize?: boolean;
    melodyGuide?: boolean;
    guitarSolo?: boolean;
    goldenRatio?: boolean;
  };
  customLyrics?: string;
  refArrangement?: string;
  refInstruments?: string;
  refVibe?: string;
  vocalType?: string;
  tempoModifier?: string;
  songStructure?: string;
}

export async function executeMusicFusion(params: FusionRequestParams) {
  const {
    apiKey,
    youtubeTitle = '',
    fusionStyles = [],
    lockOriginalInstruments = false,
    lyricStyle = 'Casual Pop (Conversational & Direct)',
    referenceLanguage = 'English',
    targetLanguage = 'English',
    creativityLevel = 50,
    productionTexture = 'Modern & Polished',
    enhancements = { earworm: false, humanize: false, melodyGuide: false, guitarSolo: false, goldenRatio: false },
    customLyrics = '',
    refArrangement = '',
    refInstruments = '',
    refVibe = '',
    vocalType = 'Auto (Match Original)',
    tempoModifier = 'Normal',
    songStructure = 'Standard (Verse-Chorus)'
  } = params;

  const isFaithfulMode = lockOriginalInstruments || fusionStyles.length === 0;
  const effectiveFusionStyles = lockOriginalInstruments ? [] : fusionStyles;
  const fusionString = isFaithfulMode ? 'FAITHFUL TO ORIGINAL GENRE' : effectiveFusionStyles.join(' combined with ');

  const hasCustomLyrics = customLyrics && customLyrics.trim().length > 0;
  const hasArrangement = refArrangement && refArrangement.trim().length > 0;
  const hasInstruments = refInstruments && refInstruments.trim().length > 0;
  const hasVibe = refVibe && refVibe.trim().length > 0;

  let modeInstruction: string;
  if (lockOriginalInstruments) {
    modeInstruction = hasCustomLyrics
      ? `STRICT FAITHFUL MODE (LOCK ORIGINAL INSTRUMENTS 100%): 
- You MUST replicate the exact instrumentation, authentic tempo/BPM, and musical genre of the original song "${youtubeTitle}".
- Absolutely NO foreign genre blends (no random electronic EDM/club beats unless the original has them).
- CUSTOM LYRICS PROVIDED: You MUST use the provided custom lyrics formatted with Suno metatags that match the original song's true instruments.`
      : `STRICT FAITHFUL MODE (LOCK ORIGINAL INSTRUMENTS 100%):
- You MUST replicate the exact instrumentation, authentic tempo/BPM, and musical genre of the original song "${youtubeTitle}".
- Absolutely NO foreign genre blends (no random electronic EDM/club beats unless the original has them).
- Translate/rewrite the lyrics into the Target Language (${targetLanguage}) while preserving the emotional tone and melodic phrasing of the original track.`;
  } else if (hasCustomLyrics) {
    modeInstruction = isFaithfulMode
      ? 'FAITHFUL MODE (MUSIC): Keep the exact genre/instrumentation of the original.\nCUSTOM LYRICS PROVIDED: You MUST use the provided custom lyrics. Do not write new lyrics. Format the provided lyrics with Suno metatags [Verse], [Chorus], etc. to fit the song structure.'
      : `FUSION MODE: Blend the original with ${fusionString}.\nCUSTOM LYRICS PROVIDED: You MUST use the provided custom lyrics. Do not write new lyrics. Format the provided lyrics with Suno metatags [Verse], [Chorus], etc. to fit the song structure.`;
  } else {
    modeInstruction = isFaithfulMode
      ? `FAITHFUL MODE (MUSIC): Keep the exact genre/instrumentation of the original. \nFAITHFUL MODE (LYRICS): You MUST rewrite/translate the lyrics from ${referenceLanguage} into the Target Language (${targetLanguage}). Capture the original meaning but use new words.`
      : `FUSION MODE: Blend the original with ${fusionString}. Rewrite lyrics to fit this new style.`;
  }

  const creativityInstruction = creativityLevel > 75 
    ? 'RADICAL REINVENTION: Create a brand new anthem with a viral-ready melody.'
    : creativityLevel > 40
    ? 'CREATIVE ADAPTATION: Rewrite lyrics for fresh impact while keeping core themes.'
    : 'TRANSLATION & POLISH: Keep the original meaning exactly, but translate/rewrite nicely into the Target Language.';

  const customLyricsPrompt = hasCustomLyrics 
    ? `\n               USER PROVIDED CUSTOM LYRICS (STRICTLY USE THESE):\n               """\n               ${customLyrics}\n               """\n` 
    : '';

  let referenceContext = '';
  if (hasArrangement || hasInstruments || hasVibe) {
    referenceContext = `\n               USER'S REFERENCE DETAILS (PRIORITIZE THESE to understand the musical DNA):`;
    if (hasArrangement) referenceContext += `\n               - Arrangement: "${refArrangement}"`;
    if (hasInstruments) referenceContext += `\n               - Instruments: "${refInstruments}"`;
    if (hasVibe) referenceContext += `\n               - Vibe/Mood: "${refVibe}"`;
  }

  const vocalInstruction = vocalType !== 'Auto (Match Original)' ? `\n               - VOCAL TYPE: Force the vocal style to be "${vocalType}". Add this to the Suno style prompt.` : '';
  const tempoInstruction = tempoModifier !== 'Normal' ? `\n               - TEMPO/STYLE MODIFIER: Apply a "${tempoModifier}" effect. Adjust the BPM and style tags accordingly.` : '';
  const structureInstruction = songStructure !== 'Standard (Verse-Chorus)' ? `\n               - SONG STRUCTURE: Force the structure to be "${songStructure}". Adjust the lyrics and metatags to fit this exact structure.` : '';
  const lockInstruction = lockOriginalInstruments
    ? `\n               *** MANDATORY INSTRUMENTATION LOCK (FAITHFUL 100%) ***:
               - The user has locked original instruments. You MUST replicate the exact real-world instrumentation, tempo/BPM, and sonic aesthetic of "${youtubeTitle}".
               - Do NOT add foreign EDM club beats or unrelated genres. 
               - If "${youtubeTitle}" is an intimate ambient/indie ballad with soft synth pads and reverb guitars, the 'suno_style_prompt' MUST strictly reflect those exact instruments and tempo.
               - All metatags in lyrics must only reference the original instruments.`
    : '';

  const isAutoStyle = !lyricStyle || lyricStyle.includes('Auto');

  const lyricStyleInstruction = isAutoStyle
    ? `\n               - LYRIC & MUSICAL DNA PRESERVATION: AUTO (MATCH ORIGINAL ARTIST & SONG DNA).
                 * MANDATORY: Preserve the authentic genre, artist signature sound, tempo, instruments, and emotional essence of "${youtubeTitle}".
                 * CRITICAL ARTIST IDENTITY DETECTION:
                   - If "${youtubeTitle}" is by Alan Walker (e.g. "Hero" with Sasha Alex Sloan):
                     * Genre MUST be: Melodic EDM, Electro-Pop Anthem, Future Bass (NEVER generic pop/bedroom pop!).
                     * BPM: Authentic original tempo (~90-128 BPM).
                     * Style prompt must include: Alan Walker signature saw synth leads, sidechained atmospheric pads, punchy electronic kick/snare, emotional buildup, uplifting anthemic drop, polished female/male vocals.
                     * Structure tags MUST include EDM cues: [Buildup: Rising Snare & Synths], [Melodic Drop: Signature Saw Synth Hook], [Anthemic Chorus].
                     * Lyrics MUST be anthemic, uplifting, and heartfelt about strength, heroism, and standing by someone.
                   - If "${youtubeTitle}" is by another iconic artist (rock, R&B, EDM, metal, etc.), respect that exact artist identity.
                 * Do NOT force any artificial style preset onto this song.`
    : lyricStyle.includes('Poetic')
    ? `\n               - LYRIC TONE & STYLE: POETIC & CINEMATIC (Literary Diction).
                 * Use rich visual metaphors, evocative poetic imagery, and artistic depth.`
    : lyricStyle.includes('Raw')
    ? `\n               - LYRIC TONE & STYLE: RAW & EMOTIONAL (Vulnerable Confession).
                 * Intimate diary-like confessions, emotional vulnerability, unvarnISHED honesty.`
    : lyricStyle.includes('Punchy')
    ? `\n               - LYRIC TONE & STYLE: PUNCHY & ANTHEMIC (Catchy Rhymes).
                 * High-energy rhymes, snappy phrasing, and memorable chantable hooks.`
    : `\n               - LYRIC TONE & STYLE: CASUAL POP (CONVERSATIONAL & TO THE POINT).
                 * ZERO POETRY / ZERO FLOWERY WORDS (STRICT RULE):
                   - Absolutely NO poetic metaphors or personifications (NEVER write "where the stars are wide awake", "wind whispering", "dancing shadows", "souls collide").
                   - Speak 100% PLAINLY, DIRECTLY, and HONESTLY like a real conversation between two people.
                   - Say "Take me somewhere far away from here" instead of "Take me where the stars awake".
                   - Say "I just wanna be with you tonight" instead of "Our souls collide in the dark".
                   - Say "Let's leave this town" instead of "Chasing the horizon".
                 * GROUNDED & LOGICAL: No awkward phrasing (NO "rhythm of the cold concrete" or "counting shadows in a maze"). Only natural, clear, effortless spoken words.
                 * THEMATIC DIVERSITY: Do not repeat cliché tropes (no "phone", "calling someone", or "screen").
                 * Note: Even in Casual Pop, keep the authentic musical genre (e.g. if Alan Walker, keep the EDM production!).`;

  try {
    const ai = getAI(apiKey);

    const response = await generateWithFallback(ai, {
      contents: `Reference Song: "${youtubeTitle}"${referenceContext}
                 Target Music Style: "${fusionString}"
                 Target Lyric Language: "${hasCustomLyrics ? 'Use Custom Lyrics Language' : targetLanguage}"
                 Lyric Style Directive: "${lyricStyle}"
                 Texture: "${productionTexture}"
                 Creativity: ${creativityLevel}%
                 ${customLyricsPrompt}
                 
                 ${modeInstruction}
                 ${lockInstruction}
                 ${lyricStyleInstruction}
                 ${creativityInstruction}

                 ADVANCED MODIFIERS:${vocalInstruction}${tempoInstruction}${structureInstruction}

                 ENHANCEMENTS:
                 - EARWORM: ${enhancements.earworm ? 'ACTIVE - AGGRESSIVELY prioritize melodic hooks, repetitive motifs, and a viral, unforgettable chorus. Use [Hook: Infectious Melody] and simple, punchy phrasing.' : 'Off'}
                 - HUMANIZE: ${enhancements.humanize ? 'Add [Breath], [Sigh], [Ad-lib] for organic feel.' : 'Off'}
                 - MELODY GUIDE: ${enhancements.melodyGuide ? "ACTIVE - Include 'melodic descriptors' in the lyrics to further guide Suno, using examples like [rising pitch], [melismatic], or [power vocals]." : 'Off'}
                 - GUITAR SOLO: ${enhancements.guitarSolo ? 'ACTIVE - Include a guitar solo in the Suno style prompt and add a [Guitar Solo] tag in the lyrics, fitting the current fusion genre.' : 'Off'}
                 - GOLDEN RATIO CLIMAX: ${enhancements.goldenRatio ? 'ACTIVE - Structure the song so the peak emotional climax, dynamic explosion, key change, or biggest drop occurs precisely at the 61.8% mark (~Phi ratio) between the Bridge and the explosive Final Chorus. Add tags like [Golden Ratio Climax: Peak Dynamics] and [Key Change / Peak Energy].' : 'Off'}

                 STRICT: 
                 1. Output JSON.
                 2. 'lyrics' field MUST be in ${targetLanguage}. 
                 3. DO NOT use rhythmic fillers (Tak-dung). 
                 4. 'suno_style_prompt' must use English tags.
                 5. If Target Language is Javanese, you MUST use the "é" character for the "e" sound (e.g., "rasané" instead of "rasane", "kowé" instead of "kowe").
                 6. DO NOT mention the musical genres, styles, or instruments (e.g., "gamelan", "gitar", "synth", "rock") in the lyrics. The style is for the music, the lyrics must focus on the song's original theme/story.`,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysis: {
              type: Type.OBJECT,
              properties: {
                bpm: { type: Type.NUMBER },
                key: { type: Type.STRING },
                mood: { type: Type.STRING },
                originalGenre: { type: Type.STRING },
                dominantInstruments: { type: Type.ARRAY, items: { type: Type.STRING } },
                autotuneLevel: { type: Type.STRING, enum: ['None', 'Light', 'Heavy', 'Robotic'] },
                structure: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ['bpm', 'key', 'mood', 'originalGenre', 'dominantInstruments', 'autotuneLevel', 'structure']
            },
            fusion: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                suno_style_prompt: { type: Type.STRING },
                lyrics: { type: Type.STRING },
                original_lyrics: { type: Type.STRING }
              },
              required: ['title', 'suno_style_prompt', 'lyrics', 'original_lyrics']
            }
          },
          required: ['analysis', 'fusion']
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new BackendError('Empty response from Gemini AI', 500);
    }

    return JSON.parse(text);
  } catch (err: unknown) {
    if (err instanceof BackendError) {
      throw err;
    }

    console.error('Error generating music fusion:', err);
    let message = 'An error occurred processing the music fusion';
    let statusCode = 500;
    let retryAfter: number | undefined;

    if (err instanceof Error) {
      const errStr = err.message;
      if (
        errStr.includes('429') ||
        errStr.includes('RESOURCE_EXHAUSTED') ||
        errStr.includes('quota') ||
        errStr.includes('Quota exceeded')
      ) {
        statusCode = 429;
        const retryMatch = errStr.match(/retry in\s+([0-9.]+)\s*s/i) || errStr.match(/"retryDelay":\s*"(\d+)s"/i);
        if (retryMatch && retryMatch[1]) {
          retryAfter = Math.ceil(parseFloat(retryMatch[1]));
          message = `Rate limit reached. Please wait ${retryAfter} seconds before retrying.`;
        } else {
          retryAfter = 30;
          message = 'Rate limit reached. Please wait about 30 seconds before retrying.';
        }
      } else if (
        errStr.includes('API_KEY_INVALID') ||
        errStr.includes('API key not valid') ||
        errStr.includes('API key is invalid') ||
        errStr.includes('PERMISSION_DENIED')
      ) {
        statusCode = 401;
        message = 'Gemini API Key tidak valid atau izin ditolak. Mohon periksa kembali API Key Anda dari Google AI Studio (aistudio.google.com).';
      } else if (
        errStr.includes('503') ||
        errStr.includes('high demand') ||
        errStr.includes('UNAVAILABLE')
      ) {
        statusCode = 503;
        retryAfter = 5;
        message = 'The AI service is experiencing high demand right now. Please try again in a few moments.';
      } else {
        message = err.message;
      }
    }

    throw new BackendError(message, statusCode, retryAfter);
  }
}
