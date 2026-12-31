import { Router } from 'express';
import type { MovieRepository } from '../db/repository.js';
import type { MovieUpsertInput } from '../types.js';

function parseTmdbId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) {
    return null;
  }
  const id = Number.parseInt(raw, 10);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function validateMoviePayload(body: unknown): MovieUpsertInput | string {
  if (!body || typeof body !== 'object') {
    return 'Request body must be a JSON object.';
  }
  const record = body as Record<string, unknown>;
  const tmdbId = record.tmdbId;
  if (typeof tmdbId !== 'number' || !Number.isSafeInteger(tmdbId) || tmdbId <= 0) {
    return 'tmdbId must be a positive integer.';
  }

  const title = typeof record.title === 'string' ? record.title.trim() : '';
  if (!title) {
    return 'title must be a non-empty string.';
  }

  const genreIds = Array.isArray(record.genreIds)
    ? record.genreIds.filter((id): id is number => typeof id === 'number' && Number.isInteger(id))
    : [];
  const genres = Array.isArray(record.genres)
    ? record.genres.filter((name): name is string => typeof name === 'string' && name.trim().length > 0)
    : [];

  return {
    tmdbId,
    title,
    originalTitle:
      typeof record.originalTitle === 'string' ? record.originalTitle.trim() || null : null,
    overview: typeof record.overview === 'string' ? record.overview : '',
    posterPath: typeof record.posterPath === 'string' ? record.posterPath : null,
    backdropPath: typeof record.backdropPath === 'string' ? record.backdropPath : null,
    releaseDate: typeof record.releaseDate === 'string' ? record.releaseDate || null : null,
    voteAverage:
      typeof record.voteAverage === 'number' && Number.isFinite(record.voteAverage)
        ? record.voteAverage
        : 0,
    voteCount:
      typeof record.voteCount === 'number' && Number.isFinite(record.voteCount)
        ? Math.max(0, Math.trunc(record.voteCount))
        : 0,
    genreIds,
    genres,
  };
}

export function createLibraryRouter(repository: MovieRepository): Router {
  const router = Router();

  router.get('/library/status', (_req, res) => {
    res.json(repository.getLibraryStatus());
  });

  router.get('/collection', (_req, res) => {
    const items = repository.getCollection();
    res.json({ items, total: items.length });
  });

  router.post('/collection', (req, res) => {
    const validated = validateMoviePayload(req.body);
    if (typeof validated === 'string') {
      res.status(400).json({ error: 'INVALID_PAYLOAD', message: validated });
      return;
    }
    const item = repository.addToCollection(validated);
    res.status(200).json({ item });
  });

  router.delete('/collection/:tmdbId', (req, res) => {
    const tmdbId = parseTmdbId(req.params.tmdbId);
    if (!tmdbId) {
      res.status(400).json({ error: 'INVALID_TMDB_ID', message: 'Invalid movie ID.' });
      return;
    }
    const result = repository.removeFromCollection(tmdbId);
    res.json({ tmdbId, ...result });
  });

  router.get('/favorites', (_req, res) => {
    const items = repository.getFavorites();
    res.json({ items, total: items.length });
  });

  router.post('/favorites', (req, res) => {
    const validated = validateMoviePayload(req.body);
    if (typeof validated === 'string') {
      res.status(400).json({ error: 'INVALID_PAYLOAD', message: validated });
      return;
    }
    const item = repository.addToFavorites(validated);
    res.status(200).json({ item });
  });

  router.delete('/favorites/:tmdbId', (req, res) => {
    const tmdbId = parseTmdbId(req.params.tmdbId);
    if (!tmdbId) {
      res.status(400).json({ error: 'INVALID_TMDB_ID', message: 'Invalid movie ID.' });
      return;
    }
    const result = repository.removeFromFavorites(tmdbId);
    res.json({ tmdbId, ...result });
  });

  return router;
}
