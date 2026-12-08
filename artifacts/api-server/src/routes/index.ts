import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import ramadanRouter from "./ramadan";
import exploreRouter from "./explore";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(exploreRouter);
router.use(ramadanRouter);

export default router;
