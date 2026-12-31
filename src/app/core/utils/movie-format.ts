import type { MovieSummary, SavedMovie, SortOption } from '../models/movie.model';

const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

export const POSTER_FALLBACK =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450" fill="none">
      <rect width="300" height="450" fill="#161b29"/>
      <rect x="24" y="24" width="252" height="402" rx="14" stroke="#2c354f" stroke-width="2" stroke-dasharray="6 6"/>
      <circle cx="150" cy="195" r="34" stroke="#4f5976" stroke-width="4"/>
      <path d="M139 180l28 15-28 15v-30z" fill="#4f5976"/>
      <text x="150" y="275" text-anchor="middle" fill="#6f7789" font-family="Inter, sans-serif" font-size="16" font-weight="600">No Poster</text>
    </svg>`,
  );

export function getPosterUrl(posterPath: string | null | undefined, size: 'w342' | 'w500' = 'w500'): string {
  return posterPath ? `${TMDB_IMAGE_BASE}/${size}${posterPath}` : POSTER_FALLBACK;
}

export function getBackdropUrl(backdropPath: string | null | undefined): string | null {
  return backdropPath ? `${TMDB_IMAGE_BASE}/w1280${backdropPath}` : null;
}

export function getProfileUrl(profilePath: string | null | undefined): string | null {
  return profilePath ? `${TMDB_IMAGE_BASE}/w185${profilePath}` : null;
}

export function getReleaseYear(releaseDate: string | null | undefined): string {
  if (!releaseDate || releaseDate.length < 4) {
    return '—';
  }
  return releaseDate.slice(0, 4);
}

export function formatRating(rating: number | null | undefined): string {
  if (!rating || rating <= 0) {
    return 'NR';
  }
  return rating.toFixed(1);
}

export function formatRuntime(minutes: number | null | undefined): string | null {
  if (!minutes || minutes <= 0) {
    return null;
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function sortSavedMovies(
  movies: SavedMovie[],
  sort: SortOption,
  list: 'collection' | 'favorite',
): SavedMovie[] {
  const copy = [...movies];
  const dateField = list === 'collection' ? 'collectionAddedAt' : 'favoriteAddedAt';

  switch (sort) {
    case 'title':
      return copy.sort((a, b) => a.title.localeCompare(b.title));
    case 'rating':
      return copy.sort((a, b) => b.voteAverage - a.voteAverage || a.title.localeCompare(b.title));
    case 'year':
      return copy.sort((a, b) => (b.releaseDate ?? '').localeCompare(a.releaseDate ?? ''));
    case 'recent':
    default:
      return copy.sort((a, b) => (b[dateField] ?? '').localeCompare(a[dateField] ?? ''));
  }
}

export function toMovieSummary(movie: MovieSummary | SavedMovie): MovieSummary {
  return {
    tmdbId: movie.tmdbId,
    title: movie.title,
    originalTitle: movie.originalTitle,
    overview: movie.overview,
    posterPath: movie.posterPath,
    backdropPath: movie.backdropPath,
    releaseDate: movie.releaseDate,
    voteAverage: movie.voteAverage,
    voteCount: movie.voteCount,
    genreIds: movie.genreIds,
    genres: movie.genres,
  };
}
