import type { AppConfig } from '../config.js';
import type {
  CastMember,
  Genre,
  MovieCategory,
  MovieDetail,
  MovieSummary,
  PagedResponse,
} from '../types.js';

export class TmdbServiceError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'TmdbServiceError';
  }
}

interface TmdbMovieRaw {
  id: number;
  title?: string;
  original_title?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string | null;
  vote_average?: number;
  vote_count?: number;
  genre_ids?: number[];
  genres?: Genre[];
}

interface TmdbPagedRaw {
  page: number;
  total_pages: number;
  total_results: number;
  results: TmdbMovieRaw[];
}

interface TmdbCastRaw {
  id: number;
  name: string;
  character?: string;
  profile_path?: string | null;
}

interface TmdbVideoRaw {
  key: string;
  site: string;
  type: string;
  official?: boolean;
}

interface TmdbMovieDetailRaw extends TmdbMovieRaw {
  tagline?: string | null;
  runtime?: number | null;
  status?: string | null;
  credits?: { cast?: TmdbCastRaw[] };
  videos?: { results?: TmdbVideoRaw[] };
}

const GENRE_CACHE_TTL_MS = 60 * 60 * 1000;

export class TmdbService {
  private readonly baseUrl: string;
  private readonly readAccessToken: string;
  private readonly apiKey: string;
  private readonly fetchImpl: typeof fetch;
  private genreCache: { expiresAt: number; genres: Genre[]; byId: Map<number, string> } | null =
    null;

  constructor(
    config: Pick<AppConfig, 'tmdbBaseUrl' | 'tmdbReadAccessToken' | 'tmdbApiKey'>,
    fetchImpl: typeof fetch = fetch,
  ) {
    this.baseUrl = config.tmdbBaseUrl.replace(/\/+$/, '');
    this.readAccessToken = config.tmdbReadAccessToken;
    this.apiKey = config.tmdbApiKey;
    this.fetchImpl = fetchImpl;
  }

  isConfigured(): boolean {
    return this.readAccessToken.length > 0 || this.apiKey.length > 0;
  }

  async getGenres(): Promise<Genre[]> {
    const now = Date.now();
    if (this.genreCache && this.genreCache.expiresAt > now) {
      return this.genreCache.genres;
    }

    const data = await this.request<{ genres?: Genre[] }>('/genre/movie/list', {
      language: 'en-US',
    });
    const genres = Array.isArray(data.genres) ? data.genres : [];
    const byId = new Map<number, string>();
    for (const genre of genres) {
      byId.set(genre.id, genre.name);
    }
    this.genreCache = {
      expiresAt: now + GENRE_CACHE_TTL_MS,
      genres,
      byId,
    };
    return genres;
  }

  async getMovies(
    category: MovieCategory,
    page: number,
    genreId?: number,
  ): Promise<PagedResponse<MovieSummary>> {
    const safePage = Math.min(Math.max(Math.trunc(page) || 1, 1), 500);
    const genreMap = await this.getGenreMapSafe();

    let raw: TmdbPagedRaw;
    if (genreId) {
      const params: Record<string, string> = {
        page: String(safePage),
        with_genres: String(genreId),
        include_adult: 'false',
        language: 'en-US',
      };
      if (category === 'top_rated') {
        params.sort_by = 'vote_average.desc';
        params['vote_count.gte'] = '200';
      } else {
        params.sort_by = 'popularity.desc';
      }
      raw = await this.request<TmdbPagedRaw>('/discover/movie', params);
    } else {
      raw = await this.request<TmdbPagedRaw>(`/movie/${category}`, {
        page: String(safePage),
        language: 'en-US',
      });
    }

    return {
      page: raw.page ?? safePage,
      totalPages: Math.min(raw.total_pages ?? 1, 500),
      totalResults: raw.total_results ?? 0,
      results: (raw.results ?? []).map((movie) => this.mapSummary(movie, genreMap)),
    };
  }

  async searchMovies(
    query: string,
    page: number,
    genreId?: number,
  ): Promise<PagedResponse<MovieSummary>> {
    const safePage = Math.min(Math.max(Math.trunc(page) || 1, 1), 500);
    const genreMap = await this.getGenreMapSafe();
    const raw = await this.request<TmdbPagedRaw>('/search/movie', {
      query,
      page: String(safePage),
      include_adult: 'false',
      language: 'en-US',
    });

    let results = (raw.results ?? []).map((movie) => this.mapSummary(movie, genreMap));
    if (genreId) {
      results = results.filter((movie) => movie.genreIds.includes(genreId));
    }

    return {
      page: raw.page ?? safePage,
      totalPages: Math.min(raw.total_pages ?? 1, 500),
      totalResults: raw.total_results ?? 0,
      results,
    };
  }

  async getMovieDetail(tmdbId: number): Promise<MovieDetail> {
    const raw = await this.request<TmdbMovieDetailRaw>(`/movie/${tmdbId}`, {
      append_to_response: 'credits,videos',
      language: 'en-US',
    });
    const genreMap = await this.getGenreMapSafe();
    const summary = this.mapSummary(raw, genreMap);

    const cast: CastMember[] = (raw.credits?.cast ?? []).slice(0, 8).map((member) => ({
      id: member.id,
      name: member.name,
      character: member.character ?? '',
      profilePath: member.profile_path ?? null,
    }));

    const videos = raw.videos?.results ?? [];
    const trailer =
      videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ??
      videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ??
      videos.find((v) => v.site === 'YouTube' && v.type === 'Teaser');

    return {
      ...summary,
      tagline: raw.tagline || null,
      runtime: typeof raw.runtime === 'number' && raw.runtime > 0 ? raw.runtime : null,
      status: raw.status ?? null,
      cast,
      trailerKey: trailer?.key ?? null,
    };
  }

  private async getGenreMapSafe(): Promise<Map<number, string>> {
    try {
      await this.getGenres();
      return this.genreCache?.byId ?? new Map();
    } catch {
      return new Map();
    }
  }

  private mapSummary(movie: TmdbMovieRaw, genreMap: Map<number, string>): MovieSummary {
    const genreIds = Array.isArray(movie.genres)
      ? movie.genres.map((g) => g.id)
      : Array.isArray(movie.genre_ids)
        ? movie.genre_ids
        : [];

    const genres = Array.isArray(movie.genres)
      ? movie.genres.map((g) => g.name)
      : genreIds
          .map((id) => genreMap.get(id))
          .filter((name): name is string => typeof name === 'string' && name.length > 0);

    return {
      tmdbId: movie.id,
      title: movie.title ?? movie.original_title ?? 'Untitled',
      originalTitle: movie.original_title ?? null,
      overview: movie.overview ?? '',
      posterPath: movie.poster_path ?? null,
      backdropPath: movie.backdrop_path ?? null,
      releaseDate: movie.release_date || null,
      voteAverage: typeof movie.vote_average === 'number' ? movie.vote_average : 0,
      voteCount: typeof movie.vote_count === 'number' ? movie.vote_count : 0,
      genreIds,
      genres,
    };
  }

  private async request<T>(endpoint: string, params: Record<string, string> = {}): Promise<T> {
    if (!this.isConfigured()) {
      throw new TmdbServiceError(
        503,
        'TMDB_NOT_CONFIGURED',
        'TMDB credentials are missing. Add TMDB_API_READ_ACCESS_TOKEN or TMDB_API_KEY to your .env file and restart the server.',
      );
    }

    const url = new URL(`${this.baseUrl}${endpoint}`);
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (this.readAccessToken) {
      headers.Authorization = `Bearer ${this.readAccessToken}`;
    } else if (this.apiKey) {
      url.searchParams.set('api_key', this.apiKey);
    }

    let response: Response;
    try {
      response = await this.fetchImpl(url.toString(), { headers });
    } catch {
      throw new TmdbServiceError(
        502,
        'TMDB_NETWORK_ERROR',
        'Could not reach TheMovieDatabase API. Please check your internet connection.',
      );
    }

    if (!response.ok) {
      if (response.status === 401) {
        throw new TmdbServiceError(
          401,
          'TMDB_UNAUTHORIZED',
          'TMDB rejected the configured credentials. Please verify your token or API key in .env.',
        );
      }
      if (response.status === 404) {
        throw new TmdbServiceError(404, 'TMDB_NOT_FOUND', 'Movie not found on TMDB.');
      }
      if (response.status === 429) {
        throw new TmdbServiceError(
          429,
          'TMDB_RATE_LIMITED',
          'TMDB rate limit exceeded. Please try again shortly.',
        );
      }
      throw new TmdbServiceError(
        502,
        'TMDB_UPSTREAM_ERROR',
        `TMDB returned an unexpected error (HTTP ${response.status}).`,
      );
    }

    return (await response.json()) as T;
  }
}
