import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { SudokuGameScreenComponent } from './game-screen/game-screen.component';
import { SudokuMenuScreenComponent } from './menu-screen/menu-screen.component';
import { SudokuManager } from './sudoku-manager';
import { SudokuDifficulty, SudokuGameInstance, SudokuScreenState } from './sudoku.models';

@Component({
  selector: 'pbg-sudoku',
  templateUrl: './sudoku.component.html',
  host: {
    'class': 'full-page overflow-hidden'
  },
  imports: [
    SudokuGameScreenComponent,
    SudokuMenuScreenComponent
  ],
  providers: [
    SudokuManager
  ]
})
export class SudokuComponent implements OnInit {
  private readonly activatedRoute = inject(ActivatedRoute);

  readonly gameManager = inject(SudokuManager);

  ScreenState = SudokuScreenState;

  ngOnInit(): void {
    this.gameManager.initialize();

    // Check for a valid linked game
    const difficulty = +this.activatedRoute.snapshot.queryParams['d'];
    const hardcore = this.activatedRoute.snapshot.queryParams['h'];
    const seed = this.activatedRoute.snapshot.queryParams['s'];
    if (Object.values(SudokuDifficulty).includes(difficulty) && (hardcore === 'true' || hardcore === 'false') && seed) {
      const linkedGame = new SudokuGameInstance({
        difficulty: difficulty as SudokuDifficulty,
        hardcore: hardcore === 'true',
        seed
      });
      this.gameManager.gameInstance = linkedGame;
      this.gameManager.screen.set(SudokuScreenState.game);
    }
  }
}
