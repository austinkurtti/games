import { Component, input } from '@angular/core';
import { NgxbDialogDirective } from '@austinkurtti/ngx-burst/dialog';

@Component({
    standalone: true,
    selector: 'pbg-failed-dialog',
    templateUrl: './failed-dialog.component.html'
})
export class FailedDialogComponent extends NgxbDialogDirective {
    public correctValue = input.required<number>();
    public incorrectValue = input.required<number>();
    public playDifferentGame = input.required<() => void>();
    public playAgain = input.required<() => void>();
}
