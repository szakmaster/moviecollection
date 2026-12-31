import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import type { MovieRepository } from './db/repository.js';
import { createHealthRouter } from './routes/health.routes.js';
import { createLibraryRouter } from './routes/library.routes.js';
import { createTmdbRouter } from './routes/tmdb.routes.js';
import type { TmdbService } from './services/tmdb.service.js';

export interface CreateAppOptions {
  repository: MovieRepository;
  tmdbService: TmdbService;
  staticDir?: string;
}

export function createApp({ repository, tmdbService, staticDir }: CreateAppOptions): express.Express {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.use('/api/health', createHealthRouter(tmdbService));
  app.use('/api/tmdb', createTmdbRouter(tmdbService));
  app.use('/api', createLibraryRouter(repository));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'NOT_FOUND', message: 'API route not found.' });
  });

  if (staticDir && fs.existsSync(staticDir)) {
    app.use(express.static(staticDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  return app;
}
