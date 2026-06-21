import { Router, type IRouter } from "express";
import { GetEventsQueryParams, GetEventsResponse } from "@workspace/api-zod";
import { cached } from "../lib/cache";
import { getEvents } from "../lib/jambase";

const router: IRouter = Router();

router.get("/events", async (req, res): Promise<void> => {
  const parsed = GetEventsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { artist } = parsed.data;
  if (typeof artist !== "string" || artist.trim().length === 0) {
    res.json(GetEventsResponse.parse([]));
    return;
  }
  const events = await cached(`events:${artist.toLowerCase()}`, 21600, () =>
    getEvents(artist),
  );
  res.json(GetEventsResponse.parse(events));
});

export default router;
