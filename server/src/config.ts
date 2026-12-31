import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export interface AppConfig {
  port: number;
  dbPath: string;
  tmdbReadAccessToken: string;
  tmdbApiKey: string;
  tmdbBaseUrl: string;
  staticDir: string;
}

export function loadConfig(): AppConfig {
  const portRaw = Number.parseInt(process.env.PORT ?? '3000', 10);
  const port = Number.isFinite(portRaw) && portRaw > 0 ? portRaw : 3000;
  const dbPath = path.resolve(process.cwd(), process.env.DB_PATH ?? './data/movies.db');
  const staticDir = path.resolve(process.cwd(), 'dist/moviecollection/browser');

  return {
    port,
    dbPath,
    tmdbReadAccessToken: (process.env.TMDB_API_READ_ACCESS_TOKEN ?? '').trim(),
    tmdbApiKey: (process.env.TMDB_API_KEY ?? '').trim(),
    tmdbBaseUrl: 'https://api.themoviedb.org/3',
    staticDir,
  };
}
