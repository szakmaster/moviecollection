import { Routes } from '@angular/router';
import { Collection } from './pages/collection/collection';
import { Favorites } from './pages/favorites/favorites';
import { Home } from './pages/home/home';

export const routes: Routes = [
  { path: '', component: Home, title: 'Home · CineShelf' },
  { path: 'collection', component: Collection, title: 'Collection · CineShelf' },
  { path: 'favorites', component: Favorites, title: 'Favorites · CineShelf' },
  { path: '**', redirectTo: '' },
];
