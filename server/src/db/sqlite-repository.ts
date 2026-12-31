import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { LibraryStatus, MovieUpsertInput, RemovalResult, SavedMovie } from '../types.js';
import type { MovieRepository } from './repository.js';

interface MovieRow {
  tmdb_id: number;
  title: string;
  original_title: string | null;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string | null;
  vote_average: number;
  vote_count: number;
  genre_ids: string;
  genres: string;
  is_collection: number;
  is_favorite: number;
  collection_added_at: string | null;
  favorite_added_at: string | null;
  created_at: string;
  updated_at: string;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS movies (
  tmdb_id              INTEGER PRIMARY KEY,
  title                TEXT NOT NULL,
  original_title       TEXT,
  overview             TEXT NOT NULL DEFAULT '',
  poster_path          TEXT,
  backdrop_path        TEXT,
  release_date         TEXT,
  vote_average         REAL NOT NULL DEFAULT 0,
  vote_count           INTEGER NOT NULL DEFAULT 0,
  genre_ids            TEXT NOT NULL DEFAULT '[]',
  genres               TEXT NOT NULL DEFAULT '[]',
  is_collection        INTEGER NOT NULL DEFAULT 0 CHECK (is_collection IN (0, 1)),
  is_favorite          INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0, 1)),
  collection_added_at  TEXT,
  favorite_added_at    TEXT,
  created_at           TEXT NOT NULL,
  updated_at           TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_movies_collection
  ON movies (is_collection, collection_added_at DESC);

CREATE INDEX IF NOT EXISTS idx_movies_favorite
  ON movies (is_favorite, favorite_added_at DESC);
`;

function safeParseArray<T>(raw: string): T[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function mapRow(row: MovieRow): SavedMovie {
  return {
    tmdbId: row.tmdb_id,
    title: row.title,
    originalTitle: row.original_title,
    overview: row.overview,
    posterPath: row.poster_path,
    backdropPath: row.backdrop_path,
    releaseDate: row.release_date,
    voteAverage: row.vote_average,
    voteCount: row.vote_count,
    genreIds: safeParseArray<number>(row.genre_ids),
    genres: safeParseArray<string>(row.genres),
    isCollection: row.is_collection === 1,
    isFavorite: row.is_favorite === 1,
    collectionAddedAt: row.collection_added_at,
    favoriteAddedAt: row.favorite_added_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SqliteMovieRepository implements MovieRepository {
  private readonly db: DatabaseSync;

  constructor(dbPath: string) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    if (dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;');
    }
    this.db.exec(SCHEMA_SQL);
  }

  getLibraryStatus(): LibraryStatus {
    const collectionRows = this.db
      .prepare('SELECT tmdb_id FROM movies WHERE is_collection = 1')
      .all() as Array<{ tmdb_id: number }>;
    const favoriteRows = this.db
      .prepare('SELECT tmdb_id FROM movies WHERE is_favorite = 1')
      .all() as Array<{ tmdb_id: number }>;

    return {
      collectionIds: collectionRows.map((row) => row.tmdb_id),
      favoriteIds: favoriteRows.map((row) => row.tmdb_id),
    };
  }

  getCollection(): SavedMovie[] {
    const rows = this.db
      .prepare(
        'SELECT * FROM movies WHERE is_collection = 1 ORDER BY collection_added_at DESC, tmdb_id DESC',
      )
      .all() as unknown as MovieRow[];
    return rows.map(mapRow);
  }

  getFavorites(): SavedMovie[] {
    const rows = this.db
      .prepare(
        'SELECT * FROM movies WHERE is_favorite = 1 ORDER BY favorite_added_at DESC, tmdb_id DESC',
      )
      .all() as unknown as MovieRow[];
    return rows.map(mapRow);
  }

  addToCollection(movie: MovieUpsertInput): SavedMovie {
    return this.upsertFlag(movie, 'collection');
  }

  addToFavorites(movie: MovieUpsertInput): SavedMovie {
    return this.upsertFlag(movie, 'favorite');
  }

  removeFromCollection(tmdbId: number): RemovalResult {
    return this.clearFlag(tmdbId, 'collection');
  }

  removeFromFavorites(tmdbId: number): RemovalResult {
    return this.clearFlag(tmdbId, 'favorite');
  }

  close(): void {
    this.db.close();
  }

  private getById(tmdbId: number): SavedMovie | null {
    const row = this.db
      .prepare('SELECT * FROM movies WHERE tmdb_id = ?')
      .get(tmdbId) as unknown as MovieRow | undefined;
    return row ? mapRow(row) : null;
  }

  private upsertFlag(movie: MovieUpsertInput, target: 'collection' | 'favorite'): SavedMovie {
    const now = new Date().toISOString();
    const isCol = target === 'collection' ? 1 : 0;
    const isFav = target === 'favorite' ? 1 : 0;
    const colAdded = target === 'collection' ? now : null;
    const favAdded = target === 'favorite' ? now : null;

    this.db
      .prepare(
        `INSERT INTO movies (
          tmdb_id, title, original_title, overview, poster_path, backdrop_path,
          release_date, vote_average, vote_count, genre_ids, genres,
          is_collection, is_favorite, collection_added_at, favorite_added_at,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(tmdb_id) DO UPDATE SET
          title = excluded.title,
          original_title = excluded.original_title,
          overview = excluded.overview,
          poster_path = excluded.poster_path,
          backdrop_path = excluded.backdrop_path,
          release_date = excluded.release_date,
          vote_average = excluded.vote_average,
          vote_count = excluded.vote_count,
          genre_ids = CASE WHEN excluded.genre_ids != '[]' THEN excluded.genre_ids ELSE movies.genre_ids END,
          genres = CASE WHEN excluded.genres != '[]' THEN excluded.genres ELSE movies.genres END,
          is_collection = CASE WHEN excluded.is_collection = 1 THEN 1 ELSE movies.is_collection END,
          is_favorite = CASE WHEN excluded.is_favorite = 1 THEN 1 ELSE movies.is_favorite END,
          collection_added_at = CASE
            WHEN excluded.is_collection = 1 THEN COALESCE(movies.collection_added_at, excluded.collection_added_at)
            ELSE movies.collection_added_at
          END,
          favorite_added_at = CASE
            WHEN excluded.is_favorite = 1 THEN COALESCE(movies.favorite_added_at, excluded.favorite_added_at)
            ELSE movies.favorite_added_at
          END,
          updated_at = excluded.updated_at`,
      )
      .run(
        movie.tmdbId,
        movie.title,
        movie.originalTitle ?? null,
        movie.overview ?? '',
        movie.posterPath ?? null,
        movie.backdropPath ?? null,
        movie.releaseDate ?? null,
        movie.voteAverage ?? 0,
        movie.voteCount ?? 0,
        JSON.stringify(movie.genreIds ?? []),
        JSON.stringify(movie.genres ?? []),
        isCol,
        isFav,
        colAdded,
        favAdded,
        now,
        now,
      );

    const saved = this.getById(movie.tmdbId);
    if (!saved) {
      throw new Error(`Failed to persist movie ${movie.tmdbId}`);
    }
    return saved;
  }

  private clearFlag(tmdbId: number, target: 'collection' | 'favorite'): RemovalResult {
    const existing = this.getById(tmdbId);
    if (!existing) {
      return { removedFromDb: true, item: null };
    }

    const willKeep =
      target === 'collection' ? existing.isFavorite : existing.isCollection;

    if (!willKeep) {
      this.db.prepare('DELETE FROM movies WHERE tmdb_id = ?').run(tmdbId);
      return { removedFromDb: true, item: null };
    }

    const now = new Date().toISOString();
    if (target === 'collection') {
      this.db
        .prepare(
          'UPDATE movies SET is_collection = 0, collection_added_at = NULL, updated_at = ? WHERE tmdb_id = ?',
        )
        .run(now, tmdbId);
    } else {
      this.db
        .prepare(
          'UPDATE movies SET is_favorite = 0, favorite_added_at = NULL, updated_at = ? WHERE tmdb_id = ?',
        )
        .run(now, tmdbId);
    }

    return { removedFromDb: false, item: this.getById(tmdbId) };
  }
}
