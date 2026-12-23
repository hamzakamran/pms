import { Router } from 'express';
import { loadRentCollection, loadRentOverview } from '../lib/rent';

export const rentRouter = Router();

rentRouter.get('/', async (_req, res) => {
  res.json(await loadRentOverview());
});

rentRouter.get('/collection', async (_req, res) => {
  res.json(await loadRentCollection());
});
