import { Router, type IRouter } from 'express';
import { asRecord, badRequest, readEnum, readString } from '../lib/http.js';
import { isoDateInZone } from '../lib/time.js';
import { dailyVerse } from '../lib/verses.js';
import { requireUser } from '../middleware/auth.js';
import { getPreferences } from '../services/preferences.js';
import {
  dashboardSummary,
  getTodayPrayers,
  listFastingLogs,
  upsertFastingLog,
  upsertPrayerLog,
  FASTING_STATUSES,
  PRAYER_STATUSES,
  type FastingStatus,
  type PrayerStatus,
  type PrayerName,
} from '../services/worship.js';

const router: IRouter = Router();

const PRAYER_NAMES = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

router.get('/dashboard/summary', async (req, res) => {
  const { user } = requireUser(req);
  res.json(await dashboardSummary(user.id));
});

router.get('/verse', async (req, res) => {
  const { user } = requireUser(req);
  const preferences = await getPreferences(user.id);
  res.json(dailyVerse(isoDateInZone(new Date(), preferences.timeZone)));
});

router.get('/prayers/today', async (req, res) => {
  const { user } = requireUser(req);
  res.json(await getTodayPrayers(user.id));
});

router.put('/prayers/:name', async (req, res) => {
  const { user } = requireUser(req);
  const name = req.params.name;
  if (!PRAYER_NAMES.includes(name as PrayerName)) throw badRequest('Unknown prayer name.');
  const body = asRecord(req.body);
  const status = readEnum<PrayerStatus>(body, 'status', PRAYER_STATUSES)!;
  res.json(await upsertPrayerLog(user.id, name as PrayerName, status));
});

router.get('/fasting-logs', async (req, res) => {
  const { user } = requireUser(req);
  res.json(await listFastingLogs(user.id));
});

router.put('/fasting-logs/:day', async (req, res) => {
  const { user } = requireUser(req);
  const day = Number.parseInt(req.params.day, 10);
  if (!Number.isInteger(day)) throw badRequest('Ramadan day must be an integer.');
  const body = asRecord(req.body);
  const status = readEnum<FastingStatus>(body, 'status', FASTING_STATUSES)!;
  const note = readString(body, 'note', { optional: true, max: 500, trim: true });
  res.json(await upsertFastingLog(user.id, day, status, note));
});

export default router;
