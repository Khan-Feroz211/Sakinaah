import { Router, type IRouter } from 'express';
import { pool } from '../db.js';

const router: IRouter = Router();

router.get('/health', async (_req, res) => {
  try {
    const result = await pool.query<{ now: string }>('select now()::text as now');
    res.json({ status: 'ok', database: 'connected', now: result.rows[0]?.now ?? null });
  } catch (error) {
    res.status(503).json({
      status: 'degraded',
      database: 'unavailable',
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});

export default router;
