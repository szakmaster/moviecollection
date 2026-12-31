export type MovieCategory = 'popular' | 'top_rated';

export interface Genre {
  id: number;
  name: string;
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profilePath: string | null;
}

export interface MovieSummary {
  tmdbId: number;
  title: string;
  originalTitle: string | null;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string | null;
  voteAverage: number;
  voteCount: number;
  genreIds: number[];
  genres: string[];
}

export interface MovieDetail extends MovieSummary {
  tagline: string | null;
  runtime: number | null;
  status: string | null;
  cast: CastMember[];
  trailerKey: string | null;
}

export interface SavedMovie extends MovieSummary {
  isCollection: boolean;
  isFavorite: boolean;
  collectionAddedAt: string | null;
  favoriteAddedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MovieUpsertInput {
  tmdbId: number;
  title: string;
  originalTitle?: string | null;
  overview?: string;
  posterPath?: string | null;
  backdropPath?: string | null;
  releaseDate?: string | null;
  voteAverage?: number;
  voteCount?: number;
  genreIds?: number[];
  genres?: string[];
}

export interface PagedResponse<T> {
  page: number;
  totalPages: number;
  totalResults: number;
  results: T[];
}

export interface LibraryStatus {
  collectionIds: number[];
  favoriteIds: number[];
}

export interface RemovalResult {
  removedFromDb: boolean;
  item: SavedMovie | null;
}
