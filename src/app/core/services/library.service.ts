import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { LibraryListResponse, MovieSummary, SavedMovie } from '../models/movie.model';
import { toMovieSummary } from '../utils/movie-format';
import { ToastService } from './toast.service';

@Injectable({ providedIn: 'root' })
export class LibraryService {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);

  private readonly collectionSignal = signal<SavedMovie[]>([]);
  private readonly favoritesSignal = signal<SavedMovie[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);
  private readonly initializedSignal = signal(false);

  readonly collection = this.collectionSignal.asReadonly();
  readonly favorites = this.favoritesSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly initialized = this.initializedSignal.asReadonly();

  readonly collectionIds = computed(() => new Set(this.collectionSignal().map((m) => m.tmdbId)));
  readonly favoriteIds = computed(() => new Set(this.favoritesSignal().map((m) => m.tmdbId)));
  readonly collectionCount = computed(() => this.collectionSignal().length);
  readonly favoritesCount = computed(() => this.favoritesSignal().length);

  isInCollection(tmdbId: number): boolean {
    return this.collectionIds().has(tmdbId);
  }

  isFavorite(tmdbId: number): boolean {
    return this.favoriteIds().has(tmdbId);
  }

  async loadAll(): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    try {
      const [colRes, favRes] = await Promise.all([
        firstValueFrom(this.http.get<LibraryListResponse>('/api/collection')),
        firstValueFrom(this.http.get<LibraryListResponse>('/api/favorites')),
      ]);
      this.collectionSignal.set(colRes.items ?? []);
      this.favoritesSignal.set(favRes.items ?? []);
      this.initializedSignal.set(true);
    } catch {
      this.errorSignal.set('Could not load saved movies from the database.');
      this.toast.show('Failed to connect to the movie database.', 'error');
    } finally {
      this.loadingSignal.set(false);
    }
  }

  async toggleCollection(movie: MovieSummary): Promise<void> {
    const currentlyInCollection = this.isInCollection(movie.tmdbId);
    const prevCollection = this.collectionSignal();
    const prevFavorites = this.favoritesSignal();
    const now = new Date().toISOString();

    if (currentlyInCollection) {
      this.collectionSignal.update((items) => items.filter((m) => m.tmdbId !== movie.tmdbId));
      this.favoritesSignal.update((items) =>
        items.map((m) =>
          m.tmdbId === movie.tmdbId ? { ...m, isCollection: false, collectionAddedAt: null } : m,
        ),
      );
      try {
        await firstValueFrom(this.http.delete(`/api/collection/${movie.tmdbId}`));
        this.toast.show(`Removed "${movie.title}" from Collection.`, 'info');
      } catch {
        this.collectionSignal.set(prevCollection);
        this.favoritesSignal.set(prevFavorites);
        this.toast.show(`Could not remove "${movie.title}" from Collection.`, 'error');
      }
      return;
    }

    const optimistic: SavedMovie = {
      ...toMovieSummary(movie),
      isCollection: true,
      isFavorite: this.isFavorite(movie.tmdbId),
      collectionAddedAt: now,
      favoriteAddedAt: prevFavorites.find((m) => m.tmdbId === movie.tmdbId)?.favoriteAddedAt ?? null,
      createdAt: now,
      updatedAt: now,
    };
    this.collectionSignal.update((items) => [
      optimistic,
      ...items.filter((m) => m.tmdbId !== movie.tmdbId),
    ]);
    this.favoritesSignal.update((items) =>
      items.map((m) =>
        m.tmdbId === movie.tmdbId ? { ...m, isCollection: true, collectionAddedAt: now } : m,
      ),
    );

    try {
      const response = await firstValueFrom(
        this.http.post<{ item: SavedMovie }>('/api/collection', toMovieSummary(movie)),
      );
      this.collectionSignal.update((items) =>
        items.map((m) => (m.tmdbId === movie.tmdbId ? response.item : m)),
      );
      this.favoritesSignal.update((items) =>
        items.map((m) => (m.tmdbId === movie.tmdbId ? response.item : m)),
      );
      this.toast.show(`Added "${movie.title}" to Collection.`, 'success');
    } catch {
      this.collectionSignal.set(prevCollection);
      this.favoritesSignal.set(prevFavorites);
      this.toast.show(`Could not add "${movie.title}" to Collection.`, 'error');
    }
  }

  async toggleFavorite(movie: MovieSummary): Promise<void> {
    const currentlyFavorite = this.isFavorite(movie.tmdbId);
    const prevCollection = this.collectionSignal();
    const prevFavorites = this.favoritesSignal();
    const now = new Date().toISOString();

    if (currentlyFavorite) {
      this.favoritesSignal.update((items) => items.filter((m) => m.tmdbId !== movie.tmdbId));
      this.collectionSignal.update((items) =>
        items.map((m) =>
          m.tmdbId === movie.tmdbId ? { ...m, isFavorite: false, favoriteAddedAt: null } : m,
        ),
      );
      try {
        await firstValueFrom(this.http.delete(`/api/favorites/${movie.tmdbId}`));
        this.toast.show(`Removed "${movie.title}" from Favorites.`, 'info');
      } catch {
        this.collectionSignal.set(prevCollection);
        this.favoritesSignal.set(prevFavorites);
        this.toast.show(`Could not remove "${movie.title}" from Favorites.`, 'error');
      }
      return;
    }

    const optimistic: SavedMovie = {
      ...toMovieSummary(movie),
      isCollection: this.isInCollection(movie.tmdbId),
      isFavorite: true,
      collectionAddedAt:
        prevCollection.find((m) => m.tmdbId === movie.tmdbId)?.collectionAddedAt ?? null,
      favoriteAddedAt: now,
      createdAt: now,
      updatedAt: now,
    };
    this.favoritesSignal.update((items) => [
      optimistic,
      ...items.filter((m) => m.tmdbId !== movie.tmdbId),
    ]);
    this.collectionSignal.update((items) =>
      items.map((m) =>
        m.tmdbId === movie.tmdbId ? { ...m, isFavorite: true, favoriteAddedAt: now } : m,
      ),
    );

    try {
      const response = await firstValueFrom(
        this.http.post<{ item: SavedMovie }>('/api/favorites', toMovieSummary(movie)),
      );
      this.favoritesSignal.update((items) =>
        items.map((m) => (m.tmdbId === movie.tmdbId ? response.item : m)),
      );
      this.collectionSignal.update((items) =>
        items.map((m) => (m.tmdbId === movie.tmdbId ? response.item : m)),
      );
      this.toast.show(`Added "${movie.title}" to Favorites.`, 'success');
    } catch {
      this.collectionSignal.set(prevCollection);
      this.favoritesSignal.set(prevFavorites);
      this.toast.show(`Could not add "${movie.title}" to Favorites.`, 'error');
    }
  }
}
