import { AfterViewInit, Directive, ElementRef, inject, viewChild } from '@angular/core';
import { WarshipsNewsflashService } from './newsflash.service';

// TODO - refactor this
@Directive({
  host: {
    '[class.newsflash-static-content]': 'staticContentEl() !== undefined',
    '[class.newsflash-moving-content]': 'movingContentEl() !== undefined'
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
