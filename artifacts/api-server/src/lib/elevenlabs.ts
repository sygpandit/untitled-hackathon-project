const BASE = "https://api.elevenlabs.io/v1";
const DEFAULT_VOICE = "JBFqnCBsd6RMkjVDRZzb";

function key(): string | null {
  return process.env.ELEVENLABS_API_KEY ?? null;
}

export function isElevenLabsConfigured(): boolean {
  return Boolean(process.env.ELEVENLABS_API_KEY);
}

export interface NormalizedTts {
  audioBase64: string;
  contentType: string;
}

export async function synthesizeSpeech(
  text: string,
  voiceId?: string,
): Promise<NormalizedTts> {
  const apikey = key();
  if (!apikey) {
    throw new Error("ELEVENLABS_API_KEY is not configured");
  }
  const voice = voiceId || DEFAULT_VOICE;
  const res = await fetch(
    `${BASE}/text-to-speech/${voice}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apikey,
        "content-type": "application/json",
        accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
      }),
    },
  );
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`ElevenLabs error ${res.status}: ${body.slice(0, 200)}`);
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  return {
    audioBase64: buffer.toString("base64"),
    contentType: "audio/mpeg",
  };
}
