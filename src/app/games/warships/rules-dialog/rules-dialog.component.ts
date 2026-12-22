import { Component } from '@angular/core';
import { NgxbDialogBodyDirective, NgxbDialogDirective, NgxbDialogHeaderDirective } from '@austinkurtti/ngx-burst/dialog';

@Component({
  selector: 'pbg-warships-rules-dialog',
  styleUrl: './rules-dialog.component.scss',
  templateUrl: './rules-dialog.component.html',
  imports: [
    NgxbDialogBodyDirective,
    NgxbDialogHeaderDirective
  ]
})
export class WarshipsRulesDialogComponent extends NgxbDialogDirective {}
