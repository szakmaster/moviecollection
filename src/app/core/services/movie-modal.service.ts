import { Injectable, signal } from '@angular/core';
import type { MovieSummary } from '../models/movie.model';

@Injectable({ providedIn: 'root' })
export class MovieModalService {
  readonly selectedMovie = signal<MovieSummary | null>(null);

  open(movie: MovieSummary): void {
    this.selectedMovie.set(movie);
  }

  close(): void {
    this.selectedMovie.set(null);
  }
}
