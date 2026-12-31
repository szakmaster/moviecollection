import { Router } from 'express';
import type { TmdbService } from '../services/tmdb.service.js';

export function createHealthRouter(tmdbService: TmdbService): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({
      status: 'ok',
      tmdbConfigured: tmdbService.isConfigured(),
      database: 'sqlite',
    });
  });

  return router;
}
