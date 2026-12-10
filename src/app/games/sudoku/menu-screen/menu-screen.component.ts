import { CommonModule } from '@angular/common';
import { Component, inject, Injector, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgxbButtonType } from '@austinkurtti/ngx-burst/button';
import { NgxbDialogService, NgxbDialogSize } from '@austinkurtti/ngx-burst/dialog';
import { NgxbTextComponent } from '@austinkurtti/ngx-burst/text';
import { NgxbToggleComponent } from '@austinkurtti/ngx-burst/toggle';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { GamesService } from '../../../services/games.service';
import { SettingsDialogComponent } from '../settings-dialog/settings-dialog.component';
import { SudokuDifficultyPipe } from '../sudoku-difficulty.pipe';
import { SudokuManager } from '../sudoku-manager';
import { SudokuDifficulty, SudokuGameInstance, SudokuScreenState } from '../sudoku.models';
import { SudokuMenuState } from './menu-screen.models';

@Component({
  selector: 'pbg-sudoku-menu-screen',
  styleUrls: ['./menu-screen.component.scss'],
  templateUrl: './menu-screen.component.html',
  host: {
    'class': 'w-full h-full flex flex-col justify-center px-4'
  },
  imports: [
    CommonModule,
    FaIconComponent,
    FormsModule,
    NgxbTextComponent,
    NgxbToggleComponent,
    SudokuDifficultyPipe
]
})
export class SudokuMenuScreenComponent {
  public gameManager = inject(SudokuManager);
  public gamesService = inject(GamesService);

  public difficulty = signal(SudokuDifficulty.easy);
  public hardcore = signal(false);
  public seed = signal('');

  public ButtonType = NgxbButtonType;
  public Difficulty = SudokuDifficulty;
  public MenuState = SudokuMenuState;

  private _dialogService = inject(NgxbDialogService);
  private _injector = inject(Injector);

  public resume(): void {
    this.gameManager.gameInstance = this.gameManager.savedGame;
    this.gameManager.screen.set(SudokuScreenState.game);
  }

  public showSettingsDialog(): void {
    this._dialogService.show(SettingsDialogComponent, NgxbDialogSize.medium, true, this._injector);
  }

  // Specifically for keyboard compat on the difficulty radios
  public setDifficulty(difficulty: SudokuDifficulty) {
    this.difficulty.set(difficulty);
  }

  public randomizeSeed(): void {
    this.seed.set(Math.random().toString().slice(2).slice(0, 16));
  }

  public startNew(): void {
    if (!this.seed()) {
      this.randomizeSeed();
    }

    const newInstance = new SudokuGameInstance({
      difficulty: this.difficulty(),
      hardcore: this.hardcore(),
      seed: this.seed()
    });
    this.gameManager.gameInstance = newInstance;
    this.gameManager.screen.set(SudokuScreenState.game);
  }

  public cancel(): void {
    this._resetValues();
    this.gameManager.menu.set(SudokuMenuState.main);
  }

  private _resetValues(): void {
    this.difficulty.set(SudokuDifficulty.easy);
    this.hardcore.set(false);
    this.seed.set('');
  }
}
