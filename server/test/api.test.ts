import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { SqliteMovieRepository } from '../src/db/sqlite-repository.js';
import { TmdbService } from '../src/services/tmdb.service.js';

function createMockFetch(): typeof fetch {
  return async (input) => {
    const url = String(input);
    if (url.includes('/genre/movie/list')) {
      return new Response(
        JSON.stringify({
          genres: [
            { id: 878, name: 'Science Fiction' },
            { id: 18, name: 'Drama' },
          ],
        }),
        { status: 200 },
      );
    }
    if (url.includes('/movie/popular')) {
      return new Response(
        JSON.stringify({
          page: 1,
          total_pages: 3,
          total_results: 42,
          results: [
            {
              id: 438631,
              title: 'Dune',
              overview: 'Desert planet epic.',
              poster_path: '/dune.jpg',
              release_date: '2021-09-15',
              vote_average: 7.8,
              vote_count: 1000,
              genre_ids: [878],
            },
          ],
        }),
        { status: 200 },
      );
    }
    if (url.includes('/search/movie')) {
      return new Response(
        JSON.stringify({
          page: 1,
          total_pages: 1,
          total_results: 2,
          results: [
            { id: 1, title: 'Space Drama', genre_ids: [878] },
            { id: 2, title: 'Pure Drama', genre_ids: [18] },
          ],
        }),
        { status: 200 },
      );
    }
    if (url.includes('/movie/438631')) {
      return new Response(
        JSON.stringify({
          id: 438631,
          title: 'Dune',
          tagline: 'It begins.',
          runtime: 155,
          status: 'Released',
          genres: [{ id: 878, name: 'Science Fiction' }],
          credits: {
            cast: [{ id: 1, name: 'Timothée Chalamet', character: 'Paul Atreides' }],
          },
          videos: {
            results: [{ key: 'abc123', site: 'YouTube', type: 'Trailer', official: true }],
          },
        }),
        { status: 200 },
      );
    }
    return new Response(JSON.stringify({}), { status: 404 });
  };
}

async function withServer(
  tmdbOptions: { token?: string; apiKey?: string },
  run: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const repository = new SqliteMovieRepository(':memory:');
  const tmdbService = new TmdbService(
    {
      tmdbBaseUrl: 'https://api.themoviedb.org/3',
      tmdbReadAccessToken: tmdbOptions.token ?? '',
      tmdbApiKey: tmdbOptions.apiKey ?? '',
    },
    createMockFetch(),
  );
  const app = createApp({ repository, tmdbService });
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const { port } = server.address() as AddressInfo;

  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    repository.close();
  }
}

describe('Express API routes', () => {
  it('reports unconfigured TMDB cleanly via health and 503', async () => {
    await withServer({}, async (baseUrl) => {
      const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
      assert.deepEqual(health, {
        status: 'ok',
        tmdbConfigured: false,
        database: 'sqlite',
      });

      const moviesRes = await fetch(`${baseUrl}/api/tmdb/movies?category=popular`);
      assert.equal(moviesRes.status, 503);
      const body = (await moviesRes.json()) as { error: string };
      assert.equal(body.error, 'TMDB_NOT_CONFIGURED');
    });
  });

  it('proxies TMDB movies, search filtering, and details', async () => {
    await withServer({ token: 'fake-token' }, async (baseUrl) => {
      const popular = (await fetch(`${baseUrl}/api/tmdb/movies?category=popular`).then((r) =>
        r.json(),
      )) as { results: Array<{ title: string; genres: string[] }> };
      assert.equal(popular.results[0].title, 'Dune');
      assert.deepEqual(popular.results[0].genres, ['Science Fiction']);

      const filteredSearch = (await fetch(
        `${baseUrl}/api/tmdb/search?q=drama&genreId=878`,
      ).then((r) => r.json())) as { results: Array<{ tmdbId: number }> };
      assert.deepEqual(filteredSearch.results.map((m) => m.tmdbId), [1]);

      const detail = (await fetch(`${baseUrl}/api/tmdb/movies/438631`).then((r) =>
        r.json(),
      )) as { runtime: number; trailerKey: string; cast: Array<{ name: string }> };
      assert.equal(detail.runtime, 155);
      assert.equal(detail.trailerKey, 'abc123');
      assert.equal(detail.cast[0].name, 'Timothée Chalamet');
    });
  });

  it('validates and persists collection and favorites endpoints', async () => {
    await withServer({ token: 'fake-token' }, async (baseUrl) => {
      const badPost = await fetch(`${baseUrl}/api/collection`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tmdbId: -5, title: '' }),
      });
      assert.equal(badPost.status, 400);

      const postCol = await fetch(`${baseUrl}/api/collection`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tmdbId: 438631, title: 'Dune', genres: ['Sci-Fi'] }),
      });
      assert.equal(postCol.status, 200);

      const postFav = await fetch(`${baseUrl}/api/favorites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tmdbId: 438631, title: 'Dune', genres: ['Sci-Fi'] }),
      });
      assert.equal(postFav.status, 200);

      const delCol = (await fetch(`${baseUrl}/api/collection/438631`, {
        method: 'DELETE',
      }).then((r) => r.json())) as { removedFromDb: boolean; item: { isFavorite: boolean } };
      assert.equal(delCol.removedFromDb, false);
      assert.equal(delCol.item.isFavorite, true);

      const favs = (await fetch(`${baseUrl}/api/favorites`).then((r) => r.json())) as {
        total: number;
      };
      assert.equal(favs.total, 1);
    });
  });
});
