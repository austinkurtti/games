import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgxbLocalStorageService } from '@austinkurtti/ngx-burst';
import { NgxbDialogBodyDirective, NgxbDialogDirective, NgxbDialogHeaderDirective } from '@austinkurtti/ngx-burst/dialog';
import { NgxbToggleComponent } from '@austinkurtti/ngx-burst/toggle';
import { WarshipsManager } from '../warships-manager';

@Component({
  selector: 'pbg-warships-settings-dialog',
  styleUrl: './settings-dialog.component.scss',
  templateUrl: './settings-dialog.component.html',
  imports: [
    FormsModule,
    NgxbDialogBodyDirective,
    NgxbDialogHeaderDirective,
    NgxbToggleComponent
  ]
})
export class WarshipsSettingsDialogComponent extends NgxbDialogDirective {
  private readonly localStorageService = inject(NgxbLocalStorageService);

  protected readonly gameManager = inject(WarshipsManager);

  toggleChange(setting: string, value: boolean): void {
    this.localStorageService.setItem(`${this.gameManager.localStoragePrefix}_${setting}`, value);
  }
}
