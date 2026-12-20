import { Component, input } from '@angular/core';
import { NgxbButtonDirective, NgxbButtonType } from '@austinkurtti/ngx-burst/button';
import { NgxbDialogCloserDirective, NgxbDialogDirective } from '@austinkurtti/ngx-burst/dialog';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

@Component({
  standalone: true,
  selector: 'pbg-failed-dialog',
  templateUrl: './failed-dialog.component.html',
  imports: [
    FaIconComponent,
    NgxbButtonDirective,
    NgxbDialogCloserDirective
  ]
})
export class FailedDialogComponent extends NgxbDialogDirective {
  readonly correctValue = input.required<number>();
  readonly incorrectValue = input.required<number>();
  readonly exitSudoku = input.required<() => void>();
  readonly playAgain = input.required<() => void>();

  ButtonType = NgxbButtonType;
}
