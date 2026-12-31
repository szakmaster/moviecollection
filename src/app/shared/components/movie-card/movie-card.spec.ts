import { TestBed } from '@angular/core/testing';
import type { MovieSummary } from '../../../core/models/movie.model';
import { MovieCard } from './movie-card';

const movie: MovieSummary = {
  tmdbId: 55,
  title: 'Blade Runner 2049',
  originalTitle: 'Blade Runner 2049',
  overview: 'A young blade runner discovers a long-buried secret.',
  posterPath: '/br2049.jpg',
  backdropPath: null,
  releaseDate: '2017-10-04',
  voteAverage: 7.5,
  voteCount: 14000,
  genreIds: [878],
  genres: ['Science Fiction'],
};

describe('MovieCard', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MovieCard],
    }).compileComponents();
  });

  it('emits toggleCollection without opening the detail modal', () => {
    const fixture = TestBed.createComponent(MovieCard);
    fixture.componentRef.setInput('movie', movie);
    fixture.detectChanges();

    const openSpy = vi.fn();
    const colSpy = vi.fn();
    const favSpy = vi.fn();

    fixture.componentInstance.openDetail.subscribe(openSpy);
    fixture.componentInstance.toggleCollection.subscribe(colSpy);
    fixture.componentInstance.toggleFavorite.subscribe(favSpy);

    const colBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.collection-btn');
    colBtn.click();

    expect(colSpy).toHaveBeenCalledWith(movie);
    expect(openSpy).not.toHaveBeenCalled();

    const favBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.favorite-btn');
    favBtn.click();

    expect(favSpy).toHaveBeenCalledWith(movie);
    expect(openSpy).not.toHaveBeenCalled();
  });
});
