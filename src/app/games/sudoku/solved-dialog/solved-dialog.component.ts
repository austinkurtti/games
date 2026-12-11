import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, inject, input } from '@angular/core';
import { NgxbButtonDirective, NgxbButtonType } from '@austinkurtti/ngx-burst/button';
import { NgxbDialogCloserDirective, NgxbDialogDirective } from '@austinkurtti/ngx-burst/dialog';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { EffectsService } from '@services/effects.service';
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
  public gameManager = inject(SudokuManager);

  public exitSudoku = input.required<() => void>();
  public playAgain = input.required<() => void>();

  public ButtonType = NgxbButtonType;

  private _effectsService = inject(EffectsService);

  public override ngAfterViewInit(): void {
    super.ngAfterViewInit();
    this._effectsService.fireworks();
  }
}
