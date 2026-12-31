import { Router } from 'express';
import { TmdbService, TmdbServiceError } from '../services/tmdb.service.js';
import type { MovieCategory } from '../types.js';

const VALID_CATEGORIES = new Set<MovieCategory>([
  'popular',
  'top_rated',
]);

function parsePositiveInt(value: unknown): number | undefined {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return undefined;
  }
  const num = Number.parseInt(value, 10);
  return Number.isSafeInteger(num) && num > 0 ? num : undefined;
}

function handleTmdbError(error: unknown, res: import('express').Response): void {
  if (error instanceof TmdbServiceError) {
    res.status(error.statusCode).json({
      error: error.code,
      message: error.message,
    });
    return;
  }
  console.error('Unexpected TMDB proxy error:', error);
  res.status(500).json({
    error: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred while contacting TMDB.',
  });
}

export function createTmdbRouter(tmdbService: TmdbService): Router {
  const router = Router();

  router.get('/genres', async (_req, res) => {
    try {
      const genres = await tmdbService.getGenres();
      res.json({ genres });
    } catch (error) {
      handleTmdbError(error, res);
    }
  });

  router.get('/movies', async (req, res) => {
    try {
      const rawCategory =
        typeof req.query.category === 'string' ? req.query.category : 'popular';
      if (!VALID_CATEGORIES.has(rawCategory as MovieCategory)) {
        res.status(400).json({
          error: 'INVALID_CATEGORY',
          message: 'Category must be one of: popular, top_rated.',
        });
        return;
      }

      const page = parsePositiveInt(req.query.page) ?? 1;
      const genreId = parsePositiveInt(req.query.genreId);
      const data = await tmdbService.getMovies(rawCategory as MovieCategory, page, genreId);
      res.json(data);
    } catch (error) {
      handleTmdbError(error, res);
    }
  });

  router.get('/search', async (req, res) => {
    try {
      const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      if (!query) {
        res.status(400).json({
          error: 'EMPTY_QUERY',
          message: 'Search query parameter "q" is required.',
        });
        return;
      }

      const page = parsePositiveInt(req.query.page) ?? 1;
      const genreId = parsePositiveInt(req.query.genreId);
      const data = await tmdbService.searchMovies(query, page, genreId);
      res.json(data);
    } catch (error) {
      handleTmdbError(error, res);
    }
  });

  router.get('/movies/:tmdbId', async (req, res) => {
    try {
      const tmdbId = parsePositiveInt(req.params.tmdbId);
      if (!tmdbId) {
        res.status(400).json({
          error: 'INVALID_TMDB_ID',
          message: 'Movie ID must be a positive integer.',
        });
        return;
      }

      const detail = await tmdbService.getMovieDetail(tmdbId);
      res.json(detail);
    } catch (error) {
      handleTmdbError(error, res);
    }
  });

  return router;
}
