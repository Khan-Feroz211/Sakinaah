import { Router, type IRouter } from 'express';
import authRouter from './auth.js';
import exploreRouter from './explore.js';
import healthRouter from './health.js';
import masjidsRouter from './masjids.js';
import preferencesRouter from './preferences.js';
import ramadanRouter from './ramadan.js';
import supportRouter from './support.js';

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(preferencesRouter);
router.use(ramadanRouter);
router.use(masjidsRouter);
router.use(supportRouter);
router.use(exploreRouter);

export default router;
