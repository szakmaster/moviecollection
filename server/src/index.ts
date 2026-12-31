import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { SqliteMovieRepository } from './db/sqlite-repository.js';
import { TmdbService } from './services/tmdb.service.js';

const config = loadConfig();
const repository = new SqliteMovieRepository(config.dbPath);
const tmdbService = new TmdbService(config);

const app = createApp({
  repository,
  tmdbService,
  staticDir: config.staticDir,
});

const server = app.listen(config.port, () => {
  console.log(`MovieCollection API listening on http://localhost:${config.port}`);
  console.log(`SQLite database: ${config.dbPath}`);
  if (!tmdbService.isConfigured()) {
    console.warn(
      'TMDB credentials not found in .env — add TMDB_API_READ_ACCESS_TOKEN or TMDB_API_KEY to enable live movie browsing.',
    );
  }
});

function shutdown(): void {
  server.close(() => {
    repository.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
