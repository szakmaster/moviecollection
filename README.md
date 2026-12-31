# CineShelf — Angular Movie Collection SPA

A single page application built with **Angular 22** (standalone components + Signals), a **Node.js / Express** API backend, and a local **SQLite3** database (`node:sqlite`, zero native compilation) for browsing movies from **TheMovieDatabase (TMDB)** and persisting your **Collection** and **Favorites**.

## Features

- **Home**: Browse Popular, Trending, Top Rated, and Now Playing movies from TMDB, live debounced search, genre filter pills, pagination, and a detailed movie modal (backdrop, overview, genres, runtime, top cast, trailer link).
- **Collection**: Independently persisted list of movies saved to your collection with local search filtering and sorting (Recently Added, Title, Highest Rated, Newest Release).
- **Favorites**: Independently persisted list of favorite movies — a movie can be in Collection, Favorites, or both.
- **Database abstraction**: Uses local SQLite3 (`data/movies.db`) via `MovieRepository` ([repository.ts](server/src/db/repository.ts)). A matching SQL Server schema is provided in [sqlserver-schema.sql](server/src/db/sqlserver-schema.sql) for easy future migration.

## Setup

1. Install dependencies (if not already installed):
   ```bash
   npm install
   ```

2. Configure your TMDB credentials:
   ```bash
   cp .env.example .env
   ```
   Add either `TMDB_API_READ_ACCESS_TOKEN` (v4 Bearer token, recommended) or `TMDB_API_KEY` (v3 key) from https://www.themoviedb.org/settings/api.

## Running

- **Development** (Angular on `http://localhost:4200` proxying `/api` to Express on `http://localhost:3000`):
  ```bash
  npm run dev
  ```
- **Production** (Express serves both the API and built Angular SPA on `http://localhost:3000`):
  ```bash
  npm run build
  npm start
  ```

## Testing

```bash
npm test
```

Runs backend tests (`npm run test:server`) and Angular Vitest unit tests (`npm run test:client`).

## Inspecting the SQLite3 Database

```bash
sqlite3 data/movies.db "SELECT tmdb_id, title, is_collection, is_favorite FROM movies;"
```
