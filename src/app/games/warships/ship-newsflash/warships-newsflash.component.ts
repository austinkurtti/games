import { Component, input } from '@angular/core';
import { WarshipsNewsflashDirective } from './newsflash.directive';

export enum WarshipsNewsflashType {
  primary = 1,
  positive = 2,
  negative = 3
}

@Component({
  selector: 'pbg-warships-newsflash',
  styleUrl: './warships-newsflash.component.scss',
  templateUrl: './warships-newsflash.component.html',
  host: {
    '[attr.data-type]': 'type()'
  }
})
export class WarshipsNewsflashComponent extends WarshipsNewsflashDirective {
  readonly type = input.required<WarshipsNewsflashType>();
  readonly message = input.required<string>();
}
