import { Router, type IRouter } from "express";
import {
  SeparateStemsBody,
  SeparateStemsResponse,
  SynthesizeSpeechBody,
  SynthesizeSpeechResponse,
} from "@workspace/api-zod";
import { separateStems } from "../lib/lalal";
import { synthesizeSpeech, isElevenLabsConfigured } from "../lib/elevenlabs";

const router: IRouter = Router();

router.post("/stems", async (req, res): Promise<void> => {
  const parsed = SeparateStemsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { audioUrl, stem } = parsed.data;
  try {
    const result = await separateStems(audioUrl, stem || "vocals");
    res.json(SeparateStemsResponse.parse(result));
  } catch (err) {
    req.log.error({ err }, "stem separation failed");
    res.status(502).json({ error: "Failed to separate stems" });
  }
});

router.post("/tts", async (req, res): Promise<void> => {
  const parsed = SynthesizeSpeechBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  if (!isElevenLabsConfigured()) {
    res.status(503).json({ error: "Narration is not configured" });
    return;
  }
  const { text, voiceId } = parsed.data;
  try {
    const result = await synthesizeSpeech(text, voiceId);
    res.json(SynthesizeSpeechResponse.parse(result));
  } catch (err) {
    req.log.error({ err }, "tts failed");
    res.status(502).json({ error: "Failed to synthesize speech" });
  }
});

export default router;
