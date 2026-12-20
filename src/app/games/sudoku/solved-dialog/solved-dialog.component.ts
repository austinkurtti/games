import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, DestroyRef, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgxbButtonDirective, NgxbButtonType } from '@austinkurtti/ngx-burst/button';
import { NgxbDialogCloserDirective, NgxbDialogDirective } from '@austinkurtti/ngx-burst/dialog';
import { NgxbEffectsService } from '@austinkurtti/ngx-burst/effects';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { RNGService } from '@services/rng.service';
import { interval, take } from 'rxjs';
import { SudokuDifficultyPipe } from '../sudoku-difficulty.pipe';
import { SudokuManager } from '../sudoku-manager';

@Component({
  selector: 'pbg-solved-dialog',
  templateUrl: './solved-dialog.component.html',
  imports: [
    CommonModule,
    FaIconComponent,
    NgxbButtonDirective,
    NgxbDialogCloserDirective,
    SudokuDifficultyPipe
  ]
})
export class SolvedDialogComponent extends NgxbDialogDirective implements AfterViewInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly effectsService = inject(NgxbEffectsService);

  readonly exitSudoku = input.required<() => void>();
  readonly playAgain = input.required<() => void>();

  gameManager = inject(SudokuManager);

  ButtonType = NgxbButtonType;

  override ngAfterViewInit(): void {
    super.ngAfterViewInit();
    interval(200)
      .pipe(
        take(12),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          const xMin = Math.floor(window.innerWidth * .33);
          const xMax = Math.ceil(window.innerWidth * .67);
          const xOrigin = RNGService.getRandomInteger(xMin, xMax);
          const yMin = Math.floor(window.innerHeight * .33);
          const yMax = Math.ceil(window.innerHeight * .67);
          const yOrigin = RNGService.getRandomInteger(yMin, yMax);
          this.effectsService.triggerFireworks({ x: xOrigin, y: yOrigin }, { launchFromBottom: true, showTrail: true });
        }
      });
  }
}
