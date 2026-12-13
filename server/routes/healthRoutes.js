import { Router } from 'express';
import { connectToDatabase, getDatabaseStatus } from '../config/db.js';
import { sendSuccess } from '../utils/response.js';

const router = Router();

router.get('/', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  const basePayload = {
    service: 'animehub-api',
    status: 'ok',
    database: getDatabaseStatus(),
    timestamp: new Date().toISOString(),
  };

  if (req.query.db === 'true') {
    try {
      const conn = await connectToDatabase();
      const ping = await conn.connection.db.admin().ping();
      basePayload.database = {
        ...getDatabaseStatus(),
        reachable: ping?.ok === 1,
      };
    } catch {
      basePayload.status = 'degraded';
      basePayload.database = {
        ...getDatabaseStatus(),
        reachable: false,
      };
      return sendSuccess(res, basePayload, 503);
    }
  }

  return sendSuccess(res, basePayload);
});

export default router;
