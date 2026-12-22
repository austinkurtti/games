import { effect, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgxbDialogService, NgxbDialogSize } from '@austinkurtti/ngx-burst/dialog';
import { ConfirmDialogComponent } from '@features/confirm/confirm.component';
import { SudokuComponent } from '../games/sudoku/sudoku.component';
import { WarshipsComponent } from '../games/warships/warships.component';

class Game {
  title = '';
  route = '';
  img = '';
  class: unknown;
}

@Injectable({
  providedIn: 'root'
})
export class GamesService {
  private readonly dialogService = inject(NgxbDialogService);
  private readonly router = inject(Router);

  readonly activeGame = signal<Game | null>(null);

  games: Game[] = [
    { title: 'Sudoku', route: 'sudoku', img: 'sudoku.png', class: SudokuComponent },
    { title: 'Warships', route: 'warships', img: 'warships.png', class: WarshipsComponent }
  ];

  constructor() {
    effect(() => {
      if (this.activeGame()) {
        document.documentElement.setAttribute('data-game', this.activeGame()!.title.toLowerCase().replaceAll(' ', '-'));
      } else {
        document.documentElement.removeAttribute('data-game');
      }
    });
  }

  confirmExit(): void {
    const componentRef = this.dialogService.show(ConfirmDialogComponent, NgxbDialogSize.minimal, false);
    if (componentRef) {
      componentRef.setInput('title', 'Confirm Exit');
      componentRef.setInput('message', `You are about to exit ${this.activeGame()!.title}. Would you like to continue?`);
      componentRef.setInput('confirmText', 'Exit');
      componentRef.setInput('cancelText', 'Cancel');
      componentRef.setInput('confirm', () => {
        this.router.navigateByUrl('');
      });
    }
  }
}
