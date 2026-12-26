import { AfterViewInit, Directive, ElementRef, inject, viewChild } from '@angular/core';
import { WarshipsNewsflashService } from './newsflash.service';

// TODO - refactor this
@Directive({
  host: {
    'class': 'newsflash-content flex-1'
  }
})
export class WarshipsNewsflashDirective implements AfterViewInit {
  protected readonly newsflashService = inject(WarshipsNewsflashService);

  readonly elementRef = inject(ElementRef);

  readonly staticContentEl = viewChild<ElementRef>('staticContent');
  readonly movingContentEl = viewChild<ElementRef>('movingContent');

  ngAfterViewInit(): void {
    this.newsflashService.initNewsflashFocus();
  }
}
