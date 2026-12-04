import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, OnInit, inject, input } from '@angular/core';
import { NgxbDialogActionsDirective, NgxbDialogBodyDirective, NgxbDialogCloserDirective, NgxbDialogDirective, NgxbDialogHeaderDirective } from '@austinkurtti/ngx-burst/dialog';
import { EffectsService } from '@services/effects.service';
import { trimLeftChars } from '@utils/string.utils';
import { SudokuDifficultyPipe } from '../sudoku-difficulty.pipe';
import { SudokuManager } from '../sudoku-manager';

@Component({
    selector: 'pbg-solved-dialog',
    templateUrl: './solved-dialog.component.html',
    imports: [
        CommonModule,
        NgxbDialogActionsDirective,
        NgxbDialogBodyDirective,
        NgxbDialogCloserDirective,
        NgxbDialogHeaderDirective,
        SudokuDifficultyPipe
    ],
})
export class SolvedDialogComponent extends NgxbDialogDirective implements OnInit, AfterViewInit {
    public gameManager = inject(SudokuManager);

    public playDifferentGame = input.required<() => void>();
    public playAgain = input.required<() => void>();

    public timeDisplay = '';

    private _effectsService = inject(EffectsService);

    public ngOnInit(): void {
        this.timeDisplay = trimLeftChars(this.gameManager.gameInstance!.time$.value, ['0', ':']);
    }

    public override ngAfterViewInit(): void {
        super.ngAfterViewInit();
        this._effectsService.fireworks();
    }
}
