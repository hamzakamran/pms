import { Router } from 'express';
import { loadRentOverview } from '../lib/rent';

export const rentRouter = Router();

rentRouter.get('/', async (_req, res) => {
  res.json(await loadRentOverview());
});
