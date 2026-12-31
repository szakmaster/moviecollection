import { Component, computed, input, output } from '@angular/core';
import type { MovieSummary } from '../../../core/models/movie.model';
import {
  POSTER_FALLBACK,
  formatRating,
  getPosterUrl,
  getReleaseYear,
} from '../../../core/utils/movie-format';

@Component({
  selector: 'app-movie-card',
  templateUrl: './movie-card.html',
  styleUrl: './movie-card.css',
})
export class MovieCard {
  readonly movie = input.required<MovieSummary>();
  readonly inCollection = input(false);
  readonly isFavorite = input(false);

  readonly openDetail = output<MovieSummary>();
  readonly toggleCollection = output<MovieSummary>();
  readonly toggleFavorite = output<MovieSummary>();

  protected readonly posterUrl = computed(() => getPosterUrl(this.movie().posterPath));
  protected readonly year = computed(() => getReleaseYear(this.movie().releaseDate));
  protected readonly rating = computed(() => formatRating(this.movie().voteAverage));
  protected readonly hasRating = computed(() => this.movie().voteAverage > 0);

  protected onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img.src !== POSTER_FALLBACK) {
      img.src = POSTER_FALLBACK;
    }
  }

  protected onCardClick(): void {
    this.openDetail.emit(this.movie());
  }

  protected onCollectionClick(event: Event): void {
    event.stopPropagation();
    this.toggleCollection.emit(this.movie());
  }

  protected onFavoriteClick(event: Event): void {
    event.stopPropagation();
    this.toggleFavorite.emit(this.movie());
  }
}
