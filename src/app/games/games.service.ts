import { effect, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgxbDialogService, NgxbDialogSize } from '@austinkurtti/ngx-burst/dialog';
import { ConfirmDialogComponent } from '@features/confirm/confirm.component';
import { SudokuComponent } from './sudoku/sudoku.component';

class Game {
    public title = '';
    public route = '';
    public img = '';
    public class: unknown;
}

@Injectable({
    providedIn: 'root'
})
export class GamesService {
    public activeGame = signal<Game | null>(null);

    public games: Game[] = [
        { title: 'Sudoku', route: 'sudoku', img: 'sudoku.png', class: SudokuComponent },
        { title: 'Warships', route: 'warships', img: 'warships.png', class: null }
    ];

    private _dialogService = inject(NgxbDialogService);
    private _router = inject(Router);

    public confirmExit(): void {
        const componentRef = this._dialogService.show(ConfirmDialogComponent, NgxbDialogSize.minimal, false);
        if (componentRef) {
            componentRef.setInput('title', 'Confirm Exit');
            componentRef.setInput('message', `You are about to exit ${this.activeGame()!.title}. Would you like to continue?`);
            componentRef.setInput('confirmText', 'Exit');
            componentRef.setInput('cancelText', 'Cancel');
            componentRef.setInput('confirm', () => {
                this._router.navigateByUrl('');
            });
        }
    }

    private _attrDataGameEffect = effect(() => {
        if (this.activeGame()) {
            document.documentElement.setAttribute('data-game', this.activeGame()!.title.toLowerCase().replaceAll(' ', '-'));
        } else {
            document.documentElement.removeAttribute('data-game');
        }
    });
}
