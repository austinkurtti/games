import { Pipe, PipeTransform } from '@angular/core';
import { SudokuDifficulty } from './sudoku.models';

@Pipe({
    standalone: true,
    name: 'sudokuDifficulty'
})
export class SudokuDifficultyPipe implements PipeTransform {
    public transform(difficulty: SudokuDifficulty) {
        return difficulty === SudokuDifficulty.easy
            ? 'Easy'
            : difficulty === SudokuDifficulty.medium
                ? 'Medium'
                : 'Hard';
    }
}
