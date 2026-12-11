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
  public correctValue = input.required<number>();
  public incorrectValue = input.required<number>();
  public exitSudoku = input.required<() => void>();
  public playAgain = input.required<() => void>();

  public ButtonType = NgxbButtonType;
}
