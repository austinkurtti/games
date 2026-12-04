import { Pipe, PipeTransform } from '@angular/core';
import { hasFlag } from '@utils/number.utils';

@Pipe({
    standalone: true,
    name: 'sudokuHasFlag'
})
export class SudokuHasFlagPipe implements PipeTransform {
    public transform(flags: number, flag: number) {
        return hasFlag(flags, flag);
    }
}
