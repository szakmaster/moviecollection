import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('renders the navigation menu with Home, Collection, and Favorites', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    httpMock.expectOne('/api/collection').flush({ items: [], total: 0 });
    httpMock.expectOne('/api/favorites').flush({ items: [], total: 0 });

    await fixture.whenStable();
    fixture.detectChanges();

    const navText = fixture.nativeElement.querySelector('nav')?.textContent ?? '';
    expect(navText).toContain('Home');
    expect(navText).toContain('Collection');
    expect(navText).toContain('Favorites');
  });
});
