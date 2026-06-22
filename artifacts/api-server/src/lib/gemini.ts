import { GoogleGenAI, Type } from "@google/genai";

const MODEL = "gemini-2.5-flash";

const GEMINI_KEYS = [
  process.env.GEMINI_API_KEY,
  process.env.GEMINI_API_KEY_2,
  process.env.GEMINI_API_KEY_3,
].filter((k): k is string => Boolean(k));

const HISTORIAN_PERSONA =
  "You are DigDeep's resident Music Historian: a world-class musicologist, " +
  "cultural critic, and crate-digging record-store obsessive. You write with " +
  "authority, warmth, and wonder. You are precise about facts and never invent " +
  "specific statistics, chart positions, or sales numbers you are not confident " +
  "about. When uncertain, you speak in qualified, historically-grounded terms " +
  "rather than fabricating precise figures. Your prose is vivid but never purple.";

const SIMPLE_EXPLAINER_PERSONA =
  "You are a friendly music explainer. Your job is to make lyrics easy to " +
  "understand for anyone, even if they are not native English speakers. Use " +
  "simple, everyday words. Keep sentences short. Avoid jargon. Be warm and " +
  "conversational, like a friend explaining a song over coffee. When you use " +
  "a slightly harder word, explain it simply. Keep it to 1-2 short paragraphs.";

let currentKeyIndex = 0;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = GEMINI_KEYS[currentKeyIndex];
  if (!apiKey) {
    throw new Error("No Gemini API key is configured");
  }
  return new GoogleGenAI({ apiKey });
}

export function isGeminiConfigured(): boolean {
  return GEMINI_KEYS.length > 0;
}

function cycleToNextKey(): boolean {
  if (GEMINI_KEYS.length <= 1) return false;
  currentKeyIndex = (currentKeyIndex + 1) % GEMINI_KEYS.length;
  return true;
}

function isRateLimitError(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  const e = err as Record<string, unknown>;
  const status = e.status ?? e.statusCode;
  if (status === 429 || status === 403) return true;
  const msg = String(e.message ?? "").toLowerCase();
  return (
    msg.includes("quota") ||
    msg.includes("rate limit") ||
    msg.includes("too many requests") ||
    msg.includes("resource exhausted")
  );
}

async function generateJson<T>(
  prompt: string,
  responseSchema: object,
  systemInstruction: string = HISTORIAN_PERSONA,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < GEMINI_KEYS.length; attempt++) {
    const ai = getGeminiClient();
    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema,
          temperature: 0.7,
        },
      });
      const text = response.text;
      if (!text) {
        throw new Error("Gemini returned an empty response");
      }
      return JSON.parse(text) as T;
    } catch (err) {
      lastError = err;
      if (isRateLimitError(err) && cycleToNextKey()) {
        continue;
      }
      throw err;
    }
  }
  throw lastError ?? new Error("All Gemini API keys exhausted");
}

const creditPersonSchema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    role: { type: Type.STRING },
  },
  required: ["name", "role"],
};

const deepDiveSchema = {
  type: Type.OBJECT,
  properties: {
    overview: { type: Type.STRING },
    historicalContext: { type: Type.STRING },
    culturalImpact: { type: Type.STRING },
    musicalAnalysis: { type: Type.STRING },
    legacy: { type: Type.STRING },
    funFacts: { type: Type.ARRAY, items: { type: Type.STRING } },
    keyPeople: { type: Type.ARRAY, items: creditPersonSchema },
    timeline: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          year: { type: Type.STRING },
          event: { type: Type.STRING },
        },
        required: ["year", "event"],
      },
    },
  },
  required: [
    "overview",
    "historicalContext",
    "culturalImpact",
    "musicalAnalysis",
    "legacy",
    "funFacts",
    "keyPeople",
    "timeline",
  ],
};

export interface DeepDiveRequest {
  title: string;
  artist: string;
  album?: string;
  releaseDate?: string;
  language?: string;
}

export async function generateDeepDive(req: DeepDiveRequest): Promise<unknown> {
  const meta = [
    `Song: "${req.title}"`,
    `Artist: ${req.artist}`,
    req.album ? `Album: ${req.album}` : null,
    req.releaseDate ? `Released: ${req.releaseDate}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const prompt =
    `Write a rich, liner-notes-quality deep dive on the following song.\n\n${meta}\n\n` +
    `Provide:\n` +
    `- overview: an evocative 2-3 sentence hook that captures why this song matters.\n` +
    `- historicalContext: the moment in time and scene the song emerged from.\n` +
    `- culturalImpact: how it landed and rippled through culture.\n` +
    `- musicalAnalysis: instrumentation, structure, production, vocal approach, harmony/rhythm in accessible terms.\n` +
    `- legacy: its enduring influence and how it is remembered today.\n` +
    `- funFacts: 4-6 genuinely interesting, specific facts (avoid inventing precise numbers you are unsure of).\n` +
    `- keyPeople: the important people behind it (writers, producers, performers, engineers) with their roles.\n` +
    `- timeline: 4-6 milestone moments, each with a year (string) and a short event description.` +
    languageInstruction(req.language);

  return generateJson(prompt, deepDiveSchema);
}

const narrativeSchema = {
  type: Type.OBJECT,
  properties: {
    narrativeArc: {
      type: Type.STRING,
      description: "The overall story arc or progression of the song (e.g., setup, conflict, resolution).",
    },
    emotionalJourney: {
      type: Type.STRING,
      description: "How the emotion evolves from the start to the end of the song.",
    },
    plotPoints: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Key narrative or dramatic moments in the song.",
    },
    characterPerspective: {
      type: Type.STRING,
      description: "Whose point of view the song is sung from, and how that shapes the story.",
    },
  },
  required: ["narrativeArc", "emotionalJourney", "plotPoints", "characterPerspective"],
};

const lyricsAnalysisSchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    interpretation: { type: Type.STRING },
    mood: { type: Type.STRING },
    themes: { type: Type.ARRAY, items: { type: Type.STRING } },
    literaryDevices: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          device: { type: Type.STRING },
          example: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: ["device", "example"],
      },
    },
    narrative: narrativeSchema,
  },
  required: ["summary", "interpretation", "mood", "themes", "literaryDevices", "narrative"],
};

export interface LyricsAnalysisRequest {
  title: string;
  artist: string;
  lyrics?: string;
  line?: string;
  language?: string;
}

function languageInstruction(language?: string): string {
  const lang = (language ?? "").trim();
  if (!lang || /^en(glish)?$/i.test(lang)) return "";
  return `\n\nWrite ALL output text in ${lang}.`;
}

export async function analyzeLyrics(
  req: LyricsAnalysisRequest,
): Promise<unknown> {
  const langInstr = languageInstruction(req.language);

  if (req.line && req.line.trim().length > 0) {
    const context = req.lyrics
      ? `For context, here are the surrounding lyrics:\n"""\n${req.lyrics.slice(0, 6000)}\n"""`
      : `Rely on your knowledge of the song for context.`;
    const prompt =
      `Explain this line from "${req.title}" by ${req.artist} in simple, everyday English:\n\n` +
      `"${req.line.trim()}"\n\n${context}\n\n` +
      `Provide:\n` +
      `- summary: what this line means in plain words, like a friend explaining it over coffee.\n` +
      `- interpretation: the deeper meaning and why the singer says this, but keep it simple.\n` +
      `- mood: the feeling of this line in a few simple words.\n` +
      `- themes: 2-4 themes this line touches on, described simply.\n` +
      `- literaryDevices: any simple word tricks (like comparing things, painting a picture, etc.), each with a quick explanation. Use an empty array if none.\n` +
      `- narrative: even though this is a single line, describe its role in the song's story arc, its emotional context, and the character perspective. narrativeArc: what part of the story this line represents. emotionalJourney: how this line contributes to the emotional arc. plotPoints: 2-3 key plot points this line relates to. characterPerspective: whose viewpoint this line is from.` +
      langInstr;
    return generateJson(prompt, lyricsAnalysisSchema, SIMPLE_EXPLAINER_PERSONA);
  }

  const lyricsBlock = req.lyrics
    ? `Here are the lyrics (or an excerpt):\n"""\n${req.lyrics.slice(0, 6000)}\n"""`
    : `The full lyrics are not provided; rely on your knowledge of the song.`;

  const prompt =
    `Explain the lyrics of "${req.title}" by ${req.artist} in simple, everyday English.\n\n${lyricsBlock}\n\n` +
    `Provide:\n` +
    `- summary: what the song is about in plain words.\n` +
    `- interpretation: the deeper meaning, but keep it simple and easy to follow.\n` +
    `- mood: the feeling of the song in a few simple words.\n` +
    `- themes: 3-6 central themes, described simply.\n` +
    `- literaryDevices: any simple word tricks (like comparing things, painting a picture, etc.), each with a quick explanation.\n` +
    `- narrative: the storytelling aspect of the song. narrativeArc: the overall story arc or progression (e.g., setup, conflict, resolution). emotionalJourney: how the emotion evolves from start to finish. plotPoints: 4-6 key narrative or dramatic moments. characterPerspective: whose point of view the song is sung from, and how that shapes the story.` +
    langInstr;

  return generateJson(prompt, lyricsAnalysisSchema, SIMPLE_EXPLAINER_PERSONA);
}

async function createStream(
  prompt: string,
  systemInstruction: string,
): Promise<ReturnType<GoogleGenAI["models"]["generateContentStream"]>> {
  let lastError: unknown;
  for (let attempt = 0; attempt < GEMINI_KEYS.length; attempt++) {
    const ai = getGeminiClient();
    try {
      const stream = await ai.models.generateContentStream({
        model: MODEL,
        contents: prompt,
        config: { systemInstruction, temperature: 0.7 },
      });
      return stream;
    } catch (err) {
      lastError = err;
      if (isRateLimitError(err) && cycleToNextKey()) {
        continue;
      }
      throw err;
    }
  }
  throw lastError ?? new Error("All Gemini API keys exhausted");
}

export async function* streamLyricInterpretation(
  req: LyricsAnalysisRequest,
): AsyncGenerator<string> {
  const langInstr = languageInstruction(req.language);
  const line = (req.line ?? "").trim();
  const context = req.lyrics
    ? `For context, here are the surrounding lyrics:\n"""\n${req.lyrics.slice(0, 6000)}\n"""`
    : `Rely on your knowledge of the song for context.`;

  const prompt = line
    ? `Explain this line from "${req.title}" by ${req.artist} in very simple, everyday English:\n\n"${line}"\n\n${context}\n\n` +
      `Tell the user what the line means in plain words, like a friend explaining a song over coffee. ` +
      `Include narrative context: what part of the story this line represents, whose perspective it is, and what is happening. ` +
      `Use short sentences. Avoid fancy words. If you use a slightly harder word, explain it simply. ` +
      `Focus on what the singer is feeling and why they say this line. ` +
      `Write 1-2 short paragraphs only. No headings, bullet points, lists, or JSON.` +
      langInstr
    : `Explain the lyrics of "${req.title}" by ${req.artist} in very simple, everyday English.\n\n` +
      `${context}\n\n` +
      `Tell the user what the song is about and how it makes you feel, like a friend explaining a song over coffee. ` +
      `Describe the narrative story: the emotional journey, the plot, and the character perspective. ` +
      `Use short sentences. Avoid fancy words. Keep it to 2-3 short paragraphs. ` +
      `No headings, bullet points, lists, or JSON.` +
      langInstr;

  const stream = await createStream(prompt, SIMPLE_EXPLAINER_PERSONA);

  for await (const chunk of stream) {
    const text = chunk.text;
    if (text) yield text;
  }
}

const historySchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      year: { type: Type.INTEGER },
      title: { type: Type.STRING },
      description: { type: Type.STRING },
      artist: { type: Type.STRING },
    },
    required: ["year", "title"],
  },
};

export async function generateHistoryToday(
  monthDay: string,
): Promise<unknown> {
  const prompt =
    `Today is ${monthDay}. List 6-8 notable, factual events in music and pop-culture ` +
    `history that happened on this calendar date (any year). Include album releases, ` +
    `landmark performances, chart milestones, formations/breakups, and births of major ` +
    `musicians. For each: the year (integer), a short title, a one-sentence description, ` +
    `and the primary artist involved if applicable. Only include events you are confident are real.`;

  return generateJson(prompt, historySchema);
}

const vibeCheckSchema = {
  type: Type.OBJECT,
  properties: {
    recommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          artist: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
        required: ["title", "artist", "reason"],
      },
    },
  },
  required: ["recommendations"],
};

export interface VibeRecommendation {
  title: string;
  artist: string;
  reason: string;
}

export async function getVibeCheckRecommendations(
  title: string,
  artist: string,
  genres: string[],
  moods: string[],
  energy: number | null,
  valence: number | null,
  instruments: string[],
): Promise<VibeRecommendation[]> {
  const energyLabel =
    energy === null
      ? "unknown energy"
      : energy > 0.7
        ? "high-energy"
        : energy > 0.4
          ? "medium-energy"
          : "mellow/low-energy";

  const valenceLabel =
    valence === null
      ? "unknown mood"
      : valence > 0.6
        ? "uplifting/positive"
        : valence > 0.35
          ? "neutral/bittersweet"
          : "dark/melancholic";

  const genreLine = genres.length ? `Genres: ${genres.join(", ")}.` : "";
  const moodLine = moods.length ? `Moods: ${moods.join(", ")}.` : "";
  const instrLine = instruments.length
    ? `Key instruments: ${instruments.join(", ")}.`
    : "";

  const prompt =
    `You are a world-class music curator. A user is listening to "${title}" by ${artist}.\n\n` +
    `Based on its sonic profile, recommend 6 real, well-known tracks that share a similar vibe:\n` +
    `${genreLine} ${moodLine} Energy: ${energyLabel}. Mood: ${valenceLabel}. ${instrLine}\n\n` +
    `Rules:\n` +
    `- Only recommend real, verifiable songs that actually exist.\n` +
    `- Mix familiar classics with slightly deeper cuts — avoid recommending only obvious hits.\n` +
    `- Do NOT recommend "${title}" by ${artist} itself.\n` +
    `- For each track, write a short (1 sentence) reason why the vibe matches — be specific about sound, not genre labels.\n` +
    `- Prioritise sonic similarity over genre labels.`;

  const result = await generateJson<{ recommendations: VibeRecommendation[] }>(
    prompt,
    vibeCheckSchema,
    HISTORIAN_PERSONA,
  );
  return result.recommendations ?? [];
}
