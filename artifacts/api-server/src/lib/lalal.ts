import { fetchJson } from "./http";

const BASE = "https://www.lalal.ai/api";

function key(): string | null {
  return process.env.LALAL_API_KEY ?? null;
}

export interface NormalizedStems {
  status: string;
  taskId: string | null;
  stems: { name: string; url: string }[];
}

const ALLOWED_AUDIO_HOST_SUFFIXES = [
  ".mzstatic.com",
  ".apple.com",
  ".itunes.apple.com",
];

function isAllowedAudioUrl(rawUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  const host = parsed.hostname.toLowerCase();
  return ALLOWED_AUDIO_HOST_SUFFIXES.some(
    (suffix) => host === suffix.slice(1) || host.endsWith(suffix),
  );
}

interface UploadResponse {
  status: string;
  id?: string;
  error?: string;
}

interface SplitResponse {
  status: string;
  error?: string;
}

interface CheckResult {
  status: string;
  result?: Record<
    string,
    {
      status?: string;
      split?: {
        stem_track?: string;
        back_track?: string;
      };
      task?: { state?: string };
    }
  >;
}

export async function separateStems(
  audioUrl: string,
  stem = "vocals",
): Promise<NormalizedStems> {
  const apikey = key();
  if (!apikey) {
    return { status: "unconfigured", taskId: null, stems: [] };
  }

  if (!isAllowedAudioUrl(audioUrl)) {
    return { status: "invalid_url", taskId: null, stems: [] };
  }

  const audioRes = await fetch(audioUrl);
  if (!audioRes.ok) {
    return { status: "error", taskId: null, stems: [] };
  }
  const audioBuffer = Buffer.from(await audioRes.arrayBuffer());

  const upload = await fetchJson<UploadResponse>(
    `${BASE}/upload/`,
    {
      method: "POST",
      headers: {
        authorization: `license ${apikey}`,
        "content-disposition": 'attachment; filename="preview.mp3"',
      },
      body: audioBuffer,
    },
    30000,
  );
  if (upload.status !== "success" || !upload.id) {
    return { status: "error", taskId: null, stems: [] };
  }

  const fileId = upload.id;
  const params = JSON.stringify([{ id: fileId, stem }]);
  const split = await fetchJson<SplitResponse>(
    `${BASE}/split/`,
    {
      method: "POST",
      headers: { authorization: `license ${apikey}` },
      body: new URLSearchParams({ params }),
    },
    30000,
  );
  if (split.status !== "success") {
    return { status: "error", taskId: fileId, stems: [] };
  }

  for (let attempt = 0; attempt < 20; attempt++) {
    await new Promise((r) => setTimeout(r, 3000));
    const check = await fetchJson<CheckResult>(
      `${BASE}/check/`,
      {
        method: "POST",
        headers: { authorization: `license ${apikey}` },
        body: new URLSearchParams({ id: fileId }),
      },
      30000,
    );
    const entry = check.result?.[fileId];
    const state = entry?.task?.state;
    if (state === "success" && entry?.split) {
      const stems: { name: string; url: string }[] = [];
      if (entry.split.stem_track) {
        stems.push({ name: stem, url: entry.split.stem_track });
      }
      if (entry.split.back_track) {
        stems.push({ name: "accompaniment", url: entry.split.back_track });
      }
      return { status: "success", taskId: fileId, stems };
    }
    if (state === "error" || state === "cancelled") {
      return { status: "error", taskId: fileId, stems: [] };
    }
  }

  return { status: "processing", taskId: fileId, stems: [] };
}
