import { Directive, ElementRef, inject, ViewContainerRef } from '@angular/core';

// TODO - refactor this
@Directive({
  selector: '[pbgAppNewsflash]'
})
export class AppNewsflashDirective {
  readonly elementRef = inject(ElementRef);
  readonly viewContainerRef = inject(ViewContainerRef);
}
