import { Router, type IRouter } from 'express';
import { asRecord, readString } from '../lib/http.js';
import { requireUser } from '../middleware/auth.js';
import { createSupportTicket, listSupportTickets } from '../services/worship.js';

const router: IRouter = Router();

router.get('/support-tickets', async (req, res) => {
  const { user } = requireUser(req);
  res.json(await listSupportTickets(user.id));
});

router.post('/support-tickets', async (req, res) => {
  const { user } = requireUser(req);
  const body = asRecord(req.body);
  const subject = readString(body, 'subject', { min: 3, max: 160 })!;
  const category = readString(body, 'category', { min: 2, max: 60 })!;
  const message = readString(body, 'message', { min: 5, max: 4000 })!;
  res.status(201).json(await createSupportTicket(user.id, { subject, category, message }));
});

export default router;
