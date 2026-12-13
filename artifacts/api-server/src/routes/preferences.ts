import { Router, type IRouter } from 'express';
import { asRecord, readBoolean, readNumber, readString } from '../lib/http.js';
import { requireUser } from '../middleware/auth.js';
import { getPreferences, updatePreferences } from '../services/preferences.js';

const router: IRouter = Router();

router.get('/preferences', async (req, res) => {
  const { user } = requireUser(req);
  res.json(await getPreferences(user.id));
});

router.patch('/preferences', async (req, res) => {
  const { user } = requireUser(req);
  const body = asRecord(req.body);
  res.json(
    await updatePreferences(user.id, {
      homeCity: readString(body, 'homeCity', { optional: true, max: 120 })?.trim(),
      currentCity: readString(body, 'currentCity', { optional: true, max: 120 })?.trim(),
      latitude: readNumber(body, 'latitude', { optional: true, min: -90, max: 90 }),
      longitude: readNumber(body, 'longitude', { optional: true, min: -180, max: 180 }),
      timeZone: readString(body, 'timeZone', { optional: true, max: 80 }),
      travelMode: readBoolean(body, 'travelMode'),
      travelDistanceKm: readNumber(body, 'travelDistanceKm', { optional: true, min: 0, max: 5000 }),
      calculationMethod: readString(body, 'calculationMethod', { optional: true, max: 40 }),
      madhab: readString(body, 'madhab', { optional: true, max: 20 }),
      organizationName: readString(body, 'organizationName', { optional: true, max: 200 }),
    }),
  );
});

export default router;
