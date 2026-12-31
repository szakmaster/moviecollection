import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { MovieSummary, SavedMovie } from '../models/movie.model';
import { LibraryService } from './library.service';

const sampleMovie: MovieSummary = {
  tmdbId: 101,
  title: 'Interstellar',
  originalTitle: 'Interstellar',
  overview: 'Space exploration.',
  posterPath: '/interstellar.jpg',
  backdropPath: null,
  releaseDate: '2014-11-05',
  voteAverage: 8.4,
  voteCount: 30000,
  genreIds: [878],
  genres: ['Science Fiction'],
};

const savedSample: SavedMovie = {
  ...sampleMovie,
  isCollection: true,
  isFavorite: false,
  collectionAddedAt: '2026-01-01T00:00:00.000Z',
  favoriteAddedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('LibraryService', () => {
  let service: LibraryService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(LibraryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('adds and removes movies in collection and updates counts', async () => {
    const promise = service.toggleCollection(sampleMovie);
    expect(service.isInCollection(101)).toBe(true);
    expect(service.collectionCount()).toBe(1);

    const req = httpMock.expectOne('/api/collection');
    expect(req.request.method).toBe('POST');
    req.flush({ item: savedSample });
    await promise;

    expect(service.isInCollection(101)).toBe(true);
    expect(service.isFavorite(101)).toBe(false);

    const removePromise = service.toggleCollection(sampleMovie);
    expect(service.collectionCount()).toBe(0);

    const delReq = httpMock.expectOne('/api/collection/101');
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush({ tmdbId: 101, removedFromDb: true, item: null });
    await removePromise;

    expect(service.isInCollection(101)).toBe(false);
  });

  it('rolls back optimistic update when the API request fails', async () => {
    const promise = service.toggleFavorite(sampleMovie);
    expect(service.isFavorite(101)).toBe(true);

    const req = httpMock.expectOne('/api/favorites');
    req.flush({ error: 'FAIL' }, { status: 500, statusText: 'Server Error' });
    await promise;

    expect(service.isFavorite(101)).toBe(false);
    expect(service.favoritesCount()).toBe(0);
  });
});
