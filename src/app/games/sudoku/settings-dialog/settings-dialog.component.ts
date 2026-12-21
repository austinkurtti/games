import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgxbLocalStorageService } from '@austinkurtti/ngx-burst';
import { NgxbDialogBodyDirective, NgxbDialogDirective, NgxbDialogHeaderDirective } from '@austinkurtti/ngx-burst/dialog';
import { NgxbThemeSelectComponent } from '@austinkurtti/ngx-burst/theme-select';
import { NgxbToggleComponent } from '@austinkurtti/ngx-burst/toggle';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { SudokuManager } from '../sudoku-manager';

@Component({
  selector: 'pbg-settings-dialog',
  styleUrls: ['./settings-dialog.component.scss'],
  templateUrl: './settings-dialog.component.html',
  imports: [
    FaIconComponent,
    FormsModule,
    NgxbDialogBodyDirective,
    NgxbDialogHeaderDirective,
    NgxbThemeSelectComponent,
    NgxbToggleComponent
  ]
})
export class SettingsDialogComponent extends NgxbDialogDirective {
  private readonly localStorageService = inject(NgxbLocalStorageService);

  gameManager = inject(SudokuManager);

  toggleChange(setting: string, value: boolean): void {
    this.localStorageService.setItem(`${this.gameManager.localStoragePrefix}_${setting}`, value);
  }
}
