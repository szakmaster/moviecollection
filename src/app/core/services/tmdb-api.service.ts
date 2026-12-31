import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type {
  Genre,
  HealthStatus,
  MovieCategory,
  MovieDetail,
  MovieSummary,
  PagedResponse,
} from '../models/movie.model';

@Injectable({ providedIn: 'root' })
export class TmdbApiService {
  private readonly http = inject(HttpClient);

  getHealth(): Observable<HealthStatus> {
    return this.http.get<HealthStatus>('/api/health');
  }

  getGenres(): Observable<{ genres: Genre[] }> {
    return this.http.get<{ genres: Genre[] }>('/api/tmdb/genres');
  }

  getMovies(
    category: MovieCategory,
    page = 1,
    genreId?: number | null,
  ): Observable<PagedResponse<MovieSummary>> {
    let params = new HttpParams().set('category', category).set('page', String(page));
    if (genreId) {
      params = params.set('genreId', String(genreId));
    }
    return this.http.get<PagedResponse<MovieSummary>>('/api/tmdb/movies', { params });
  }

  searchMovies(
    query: string,
    page = 1,
    genreId?: number | null,
  ): Observable<PagedResponse<MovieSummary>> {
    let params = new HttpParams().set('q', query.trim()).set('page', String(page));
    if (genreId) {
      params = params.set('genreId', String(genreId));
    }
    return this.http.get<PagedResponse<MovieSummary>>('/api/tmdb/search', { params });
  }

  getMovieDetail(tmdbId: number): Observable<MovieDetail> {
    return this.http.get<MovieDetail>(`/api/tmdb/movies/${tmdbId}`);
  }
}
