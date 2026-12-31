import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LibraryService } from './core/services/library.service';
import { MovieDetailModal } from './shared/components/movie-detail-modal/movie-detail-modal';
import { Navbar } from './shared/components/navbar/navbar';
import { ToastContainer } from './shared/components/toast-container/toast-container';

@Component({
  imports: [RouterOutlet, Navbar, MovieDetailModal, ToastContainer],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App implements OnInit {
  private readonly library = inject(LibraryService);

  ngOnInit(): void {
    void this.library.loadAll();
  }
}
