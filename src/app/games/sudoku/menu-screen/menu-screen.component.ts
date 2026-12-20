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
  private readonly dialogService = inject(NgxbDialogService);
  private readonly injector = inject(Injector);

  readonly difficulty = signal(SudokuDifficulty.easy);
  readonly hardcore = signal(false);
  readonly seed = signal('');

  gameManager = inject(SudokuManager);
  gamesService = inject(GamesService);

  ButtonType = NgxbButtonType;
  Difficulty = SudokuDifficulty;
  MenuState = SudokuMenuState;

  resume(): void {
    this.gameManager.gameInstance = this.gameManager.savedGame;
    this.gameManager.screen.set(SudokuScreenState.game);
  }

  showSettingsDialog(): void {
    this.dialogService.show(SettingsDialogComponent, NgxbDialogSize.small, true, this.injector);
  }

  // Specifically for keyboard compat on the difficulty radios
  setDifficulty(difficulty: SudokuDifficulty) {
    this.difficulty.set(difficulty);
  }

  randomizeSeed(): void {
    this.seed.set(Math.random().toString().slice(2).slice(0, 16));
  }

  startNew(): void {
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

  cancel(): void {
    this.resetValues();
    this.gameManager.menu.set(SudokuMenuState.main);
  }

  private resetValues(): void {
    this.difficulty.set(SudokuDifficulty.easy);
    this.hardcore.set(false);
    this.seed.set('');
  }
}
