import { Router, type IRouter } from "express";
import healthRouter from "./health";
import widgetsRouter from "./widgets";
import sourcesRouter from "./sources";
import postsRouter from "./posts";
import googleRouter from "./google";
import feedRouter from "./feed";
import authRouter from "./auth";
import widgetBundleRouter from "./widget-bundle";

const router: IRouter = Router();

router.use(healthRouter);
router.use(widgetsRouter);
router.use(sourcesRouter);
router.use(postsRouter);
router.use(googleRouter);
router.use(feedRouter);
router.use(authRouter);
router.use(widgetBundleRouter);

export default router;
