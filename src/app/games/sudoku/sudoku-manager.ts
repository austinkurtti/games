import { inject, Injectable, signal } from '@angular/core';
import { NgxbLocalStorageService } from '@austinkurtti/ngx-burst';
import { SudokuMenuState } from './menu-screen/menu-screen.models';
import { SudokuCell, SudokuGameInstance, SudokuGameSettings, SudokuScreenState } from './sudoku.models';

@Injectable()
export class SudokuManager {
  private readonly localStorageService = inject(NgxbLocalStorageService);

  readonly screen = signal(SudokuScreenState.menu);
  readonly menu = signal(SudokuMenuState.main);

  readonly localStoragePrefix = 'sudoku';

  gameSettings = new SudokuGameSettings();
  gameInstance: SudokuGameInstance | null = null;
  savedGame: SudokuGameInstance | null = null;

  initialize(): void {
    // General
    this.gameSettings.showTimer.set(this.localStorageService.getBoolean(`${this.localStoragePrefix}_showTimer`) ?? true);

    // Assisstive
    this.gameSettings.showConflicts.set(this.localStorageService.getBoolean(`${this.localStoragePrefix}_showConflicts`) ?? false);
    this.gameSettings.eraseCandidates.set(this.localStorageService.getBoolean(`${this.localStoragePrefix}_eraseCandidates`) ?? false);
    this.gameSettings.disableInputs.set(this.localStorageService.getBoolean(`${this.localStoragePrefix}_disableInputs`) ?? true);
    this.gameSettings.extraHighlights.set(this.localStorageService.getBoolean(`${this.localStoragePrefix}_extraHighlights`) ?? false);

    // Game Saves
    this.gameSettings.exitSave.set(this.localStorageService.getBoolean(`${this.localStoragePrefix}_exitSave`) ?? true);

    const saveData = this.localStorageService.getString(`${this.localStoragePrefix}_savedGame`);
    if (saveData) {
      this.syncSavedGame(JSON.parse(saveData));
    }
  }

  saveGame(cells: SudokuCell[][]): void {
    if (this.gameInstance === null)
      return;

    const saveData = {
      cells,
      difficulty: this.gameInstance.difficulty,
      hardcore: this.gameInstance.hardcore,
      seed: this.gameInstance.seed,
      time$: this.gameInstance.time$.value
    };
    this.localStorageService.setItem(`${this.localStoragePrefix}_savedGame`, JSON.stringify(saveData));
    this.syncSavedGame(saveData);
  }

  deleteSave(): void {
    this.localStorageService.removeItem(`${this.localStoragePrefix}_savedGame`);
    this.savedGame = null;
  }

  // TODO - create SaveGame interface and remove this eslint disabler
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private syncSavedGame(saveData: any): void {
    this.savedGame = new SudokuGameInstance(saveData);
    this.savedGame.isSaved = true;
  }
}
