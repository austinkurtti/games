import { CommonModule } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { NgxbButtonDirective, NgxbButtonType } from '@austinkurtti/ngx-burst/button';
import { NgxbDialogCloserDirective, NgxbDialogDirective } from '@austinkurtti/ngx-burst/dialog';
import { NgxbEffectTriggerDirective } from '@austinkurtti/ngx-burst/effects';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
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
    NgxbEffectTriggerDirective,
    SudokuDifficultyPipe
  ]
})
export class SolvedDialogComponent extends NgxbDialogDirective {
  readonly exitSudoku = input.required<() => void>();
  readonly playAgain = input.required<() => void>();

  gameManager = inject(SudokuManager);

  ButtonType = NgxbButtonType;
}
