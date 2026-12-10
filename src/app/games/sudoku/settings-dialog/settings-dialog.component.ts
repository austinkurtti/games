import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgxbDialogBodyDirective, NgxbDialogDirective, NgxbDialogHeaderDirective } from '@austinkurtti/ngx-burst/dialog';
import { NgxbToggleComponent } from '@austinkurtti/ngx-burst/toggle';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { LocalStorageService } from '@services/local-storage.service';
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
    NgxbToggleComponent
  ]
})
export class SettingsDialogComponent extends NgxbDialogDirective {
  public gameManager = inject(SudokuManager);

  public toggleChange(setting: string, value: boolean): void {
    LocalStorageService.setItem(`${this.gameManager.localStoragePrefix}_${setting}`, value);
  }
}
