import type { LibraryStatus, MovieUpsertInput, RemovalResult, SavedMovie } from '../types.js';

/**
 * Database-agnostic contract for persisting movies in Collection and Favorites.
 * Swap SqliteMovieRepository with a SQL Server implementation (e.g., mssql)
 * without modifying route handlers or frontend code.
 */
export interface MovieRepository {
  getLibraryStatus(): LibraryStatus;
  getCollection(): SavedMovie[];
  getFavorites(): SavedMovie[];
  addToCollection(movie: MovieUpsertInput): SavedMovie;
  removeFromCollection(tmdbId: number): RemovalResult;
  addToFavorites(movie: MovieUpsertInput): SavedMovie;
  removeFromFavorites(tmdbId: number): RemovalResult;
  close(): void;
}
