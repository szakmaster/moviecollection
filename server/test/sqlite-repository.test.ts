import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { SqliteMovieRepository } from '../src/db/sqlite-repository.js';
import type { MovieUpsertInput } from '../src/types.js';

const dune: MovieUpsertInput = {
  tmdbId: 438631,
  title: 'Dune',
  originalTitle: 'Dune',
  overview: 'Paul Atreides arrives on Arrakis.',
  posterPath: '/d5NXSklXo0qyIYkgV94XAgMIckC.jpg',
  backdropPath: '/jYEW5xZkZk2WTrdbMGAPFuBqbDc.jpg',
  releaseDate: '2021-09-15',
  voteAverage: 7.8,
  voteCount: 12000,
  genreIds: [878, 12],
  genres: ['Science Fiction', 'Adventure'],
};

const arrival: MovieUpsertInput = {
  tmdbId: 329865,
  title: 'Arrival',
  overview: 'A linguist works with the military to communicate with aliens.',
  releaseDate: '2016-11-10',
  voteAverage: 7.6,
  voteCount: 17000,
  genreIds: [18, 878],
  genres: ['Drama', 'Science Fiction'],
};

describe('SqliteMovieRepository', () => {
  it('manages collection and favorites independently', () => {
    const repo = new SqliteMovieRepository(':memory:');
    try {
      const colItem = repo.addToCollection(dune);
      assert.equal(colItem.isCollection, true);
      assert.equal(colItem.isFavorite, false);
      assert.ok(colItem.collectionAddedAt);
      assert.equal(colItem.favoriteAddedAt, null);

      const favItem = repo.addToFavorites(dune);
      assert.equal(favItem.isCollection, true);
      assert.equal(favItem.isFavorite, true);
      assert.ok(favItem.favoriteAddedAt);

      repo.addToFavorites(arrival);
      assert.deepEqual(repo.getLibraryStatus().collectionIds, [dune.tmdbId]);
      assert.equal(repo.getLibraryStatus().favoriteIds.length, 2);

      // Removing Dune from Collection keeps it in Favorites.
      const colRemoval = repo.removeFromCollection(dune.tmdbId);
      assert.equal(colRemoval.removedFromDb, false);
      assert.equal(colRemoval.item?.isCollection, false);
      assert.equal(colRemoval.item?.isFavorite, true);
      assert.equal(repo.getCollection().length, 0);
      assert.equal(repo.getFavorites().length, 2);

      // Removing Dune from Favorites deletes the orphan row completely.
      const favRemoval = repo.removeFromFavorites(dune.tmdbId);
      assert.equal(favRemoval.removedFromDb, true);
      assert.equal(favRemoval.item, null);
      assert.deepEqual(repo.getFavorites().map((m) => m.tmdbId), [arrival.tmdbId]);
    } finally {
      repo.close();
    }
  });

  it('persists movies across closing and reopening the SQLite file', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'movies-db-test-'));
    const dbPath = path.join(tempDir, 'movies.db');

    try {
      const repo1 = new SqliteMovieRepository(dbPath);
      repo1.addToCollection(dune);
      repo1.addToFavorites(arrival);
      repo1.close();

      const repo2 = new SqliteMovieRepository(dbPath);
      try {
        assert.deepEqual(repo2.getCollection().map((m) => m.title), ['Dune']);
        assert.deepEqual(repo2.getFavorites().map((m) => m.title), ['Arrival']);
        assert.deepEqual(repo2.getCollection()[0].genres, ['Science Fiction', 'Adventure']);
      } finally {
        repo2.close();
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
