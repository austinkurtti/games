import { Component, input } from '@angular/core';
import { NgxbButtonDirective, NgxbButtonType } from '@austinkurtti/ngx-burst/button';
import { NgxbDialogActionsDirective, NgxbDialogBodyDirective, NgxbDialogCloserDirective, NgxbDialogDirective, NgxbDialogHeaderDirective } from '@austinkurtti/ngx-burst/dialog';

@Component({
  standalone: true,
  selector: 'pbg-confirm',
  templateUrl: './confirm.component.html',
  imports: [
    NgxbButtonDirective,
    NgxbDialogActionsDirective,
    NgxbDialogBodyDirective,
    NgxbDialogCloserDirective,
    NgxbDialogHeaderDirective
  ]
})
export class ConfirmDialogComponent extends NgxbDialogDirective {
  readonly title = input.required();
  readonly message = input.required();
  readonly confirmText = input('Confirm');
  readonly confirmButtonType = input(NgxbButtonType.primary);
  readonly cancelText = input('Cancel');
  readonly cancelButtonType = input(NgxbButtonType.subtle);
  readonly confirm = input<() => void>();
  readonly cancel = input<() => void>();

  ButtonType = NgxbButtonType;
}
