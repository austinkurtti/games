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
    public ButtonType = NgxbButtonType;

    public title = input.required();
    public message = input.required();
    public confirmText = input('Confirm');
    public confirmButtonType = input(NgxbButtonType.primary);
    public cancelText = input('Cancel');
    public cancelButtonType = input(NgxbButtonType.subtle);
    public confirm = input<() => void>();
    public cancel = input<() => void>();
}
