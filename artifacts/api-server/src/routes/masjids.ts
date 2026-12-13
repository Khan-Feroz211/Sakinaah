import { Router, type IRouter } from 'express';
import { asRecord, badRequest } from '../lib/http.js';
import { requireUser } from '../middleware/auth.js';
import { getPreferences } from '../services/preferences.js';
import { createMasjid, listMasjids, updateMasjid } from '../services/worship.js';

const router: IRouter = Router();

function readFilters(query: Record<string, unknown>) {
  return {
    search: typeof query.search === 'string' && query.search.trim() ? query.search.trim() : undefined,
    verifiedOnly: query.verifiedOnly === 'true' || query.verifiedOnly === '1',
    womenHall: query.womenHall === 'true' || query.womenHall === '1',
    parking: query.parking === 'true' || query.parking === '1',
  };
}

router.get('/masjids', async (req, res) => {
  const { user } = requireUser(req);
  const preferences = await getPreferences(user.id);
  res.json(await listMasjids(preferences, readFilters(req.query as Record<string, unknown>)));
});

router.post('/masjids', async (req, res) => {
  const { user } = requireUser(req);
  const preferences = await getPreferences(user.id);
  res.status(201).json(await createMasjid(user.id, asRecord(req.body), preferences));
});

router.patch('/masjids/:id', async (req, res) => {
  const { user } = requireUser(req);
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) throw badRequest('Masjid id must be an integer.');
  const preferences = await getPreferences(user.id);
  res.json(await updateMasjid(id, asRecord(req.body), preferences));
});

export default router;
