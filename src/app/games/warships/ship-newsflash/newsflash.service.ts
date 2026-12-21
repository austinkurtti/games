import { ApplicationRef, createComponent, EnvironmentInjector, inject, Injectable, Injector, RendererFactory2, Type } from '@angular/core';
import { take, timer } from 'rxjs';
import { WarshipsNewsflashDirective } from './newsflash.directive';

// TODO - refactor this
@Injectable({
  providedIn: 'root'
})
export class WarshipsNewsflashService {
  private readonly appRef = inject(ApplicationRef);
  private readonly renderer = inject(RendererFactory2).createRenderer(null, null);

  private readonly flashDuration = 5; // seconds
  private readonly instance: unknown;

  private flashing = false;
  private unlisteners = new Array<() => void>();

  private get newsflashContainerEl(): HTMLElement {
    let el = document.querySelector('#pbg-newsflash-container');
    if (!el) {
      el = this.renderer.createElement('div') as HTMLElement;
      el.id = 'pbg-newsflash-container';
      this.renderer.appendChild(document.body, el);
    }
    return el as HTMLElement;
  }

  private get tabbableEls(): HTMLElement[] {
    const tabbableSelectors = [
      'a:not([disabled])',
      'button:not([disabled])',
      'input:not([disabled])',
      '[tabindex]:not([disabled]):not([tabindex="-1"])'
    ];
    return Array.from(this.newsflashContainerEl.querySelectorAll(tabbableSelectors.join(', ')));
  }

  initNewsflashFocus(): void {
    this.newsflashContainerEl.focus();
  }

  show<T extends WarshipsNewsflashDirective>(componentType: Type<T>, componentInputs?: object, elementInjector?: Injector | undefined): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      // Only one newsflash at a time
      if (this.flashing) {
        reject('A newsflash is already active');
      }

      this.flashing = true;

      // If a custom injector is provided, use it so newsflash components can resolve providers from their caller's injector
      const createOptions: { environmentInjector: EnvironmentInjector, elementInjector?: Injector | undefined } = {
        environmentInjector: this.appRef.injector,
        elementInjector: elementInjector
      };
      // const componentRef = this.newsflashContainerEl.viewContainerRef.createComponent<T>(componentType, createOptions);
      const componentRef = createComponent(componentType, createOptions);
      this.renderer.appendChild(this.newsflashContainerEl, componentRef.location.nativeElement);
      // this.instance = componentRef.instance;

      if (this.instance) {
        // Set component properties
        if (componentInputs) {
          Object.keys(componentInputs).forEach(inputKey => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            componentRef.setInput(inputKey, (componentInputs as any)[inputKey]);
          });
        }

        // Style core newsflash elements
        this.renderer.removeClass(this.newsflashContainerEl, 'd-none');
        this.renderer.addClass(componentRef.location.nativeElement, 'newsflash-content');

        // Impose a tab lock on the newsflash so users can't do other things while it's happening
        this.unlisteners.push(this.renderer.listen(this.newsflashContainerEl, 'keydown', this.checkTabLock));

        // Auto-close the newsflash after it's duration
        timer(this.flashDuration * 1000).pipe(take(1)).subscribe(() => {
          this.close();
          resolve();
        });
      } else {
        this.flashing = false;
        reject('Failed to create newsflash component');
      }
    });
  }

  private close(): void {
    if (!this.flashing) {
      return;
    }

    this.renderer.addClass(this.newsflashContainerEl, 'd-none');
    // this.appNewsflashRef.viewContainerRef.clear();
    this.unlisteners.forEach(unlisten => unlisten());
    this.unlisteners = [];
    this.flashing = false;
  }

  private readonly checkTabLock = (e: KeyboardEvent): void => {
    if (e.code === 'Tab' && this.tabbableEls.length) {
      if (e.shiftKey && (this.tabbableEls[0] === document.activeElement || this.newsflashContainerEl === document.activeElement)) {
        this.tabbableEls[this.tabbableEls.length - 1].focus();
        e.preventDefault();
      } else if (!e.shiftKey && this.tabbableEls[this.tabbableEls.length - 1] === document.activeElement) {
        this.tabbableEls[0].focus();
        e.preventDefault();
      }
    }
  };
}
