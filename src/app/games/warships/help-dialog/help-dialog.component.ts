import { Component } from '@angular/core';
import { NgxbDialogBodyDirective, NgxbDialogDirective, NgxbDialogHeaderDirective } from '@austinkurtti/ngx-burst/dialog';

@Component({
  selector: 'pbg-warships-help-dialog',
  styleUrl: './help-dialog.component.scss',
  templateUrl: './help-dialog.component.html',
  imports: [
    NgxbDialogBodyDirective,
    NgxbDialogHeaderDirective
  ]
})
export class WarshipsHelpDialogComponent extends NgxbDialogDirective {}
