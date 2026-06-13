import { Router, type IRouter } from "express";
import healthRouter from "./health";
import widgetsRouter from "./widgets";
import sourcesRouter from "./sources";
import postsRouter from "./posts";
import authRouter from "./auth";
import widgetBundleRouter from "./widget-bundle";
import legalRouter from "./legal";

const router: IRouter = Router();

router.use(healthRouter);
router.use(widgetsRouter);
router.use(sourcesRouter);
router.use(postsRouter);
router.use(authRouter);
router.use(widgetBundleRouter);
router.use(legalRouter);

export default router;
