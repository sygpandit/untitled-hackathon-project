import { Router, type IRouter } from "express";
import healthRouter from "./health";
import discoveryRouter from "./discovery";
import trackRouter from "./track";
import intelligenceRouter from "./intelligence";
import mediaRouter from "./media";
import eventsRouter from "./events";
import favoritesRouter from "./favorites";

const router: IRouter = Router();

router.use(healthRouter);
router.use(discoveryRouter);
router.use(trackRouter);
router.use(intelligenceRouter);
router.use(mediaRouter);
router.use(eventsRouter);
router.use(favoritesRouter);

export default router;
