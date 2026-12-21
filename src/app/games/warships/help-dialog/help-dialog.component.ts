import { Component } from '@angular/core';
import { NgxbAccordionContentDirective, NgxbAccordionGroupDirective, NgxbAccordionHeaderDirective } from '@austinkurtti/ngx-burst/accordion';
import { NgxbDialogDirective } from '@austinkurtti/ngx-burst/dialog';

@Component({
  selector: 'pbg-warships-help-dialog',
  styleUrl: './help-dialog.component.scss',
  templateUrl: './help-dialog.component.html',
  imports: [
    NgxbAccordionContentDirective,
    NgxbAccordionGroupDirective,
    NgxbAccordionHeaderDirective
  ]
})
export class WarshipsHelpDialogComponent extends NgxbDialogDirective {}
