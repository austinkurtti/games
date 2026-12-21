import { Component, inject, OnInit } from '@angular/core';
import { NgxbThemeService } from '@austinkurtti/ngx-burst';
import { WarshipsEndGameScreenComponent } from "./end-game-screen/end-game-screen.component";
import { WarshipsGameScreenComponent } from './game-screen/game-screen.component';
import { WarshipsMenuScreenComponent } from './menu-screen/menu-screen.component';
import { WarshipsNewGameScreen } from './new-game-screen/new-game-screen.component';
import { WarshipsManager } from './warships-manager';
import { WarshipsScreenState } from './warships.models';

@Component({
  selector: 'pbg-warships',
  templateUrl: './warships.component.html',
  host: {
    'class': 'w-100 overflow-hidden flex-grow-1'
  },
  imports: [
    WarshipsEndGameScreenComponent,
    WarshipsGameScreenComponent,
    WarshipsMenuScreenComponent,
    WarshipsNewGameScreen
  ],
  providers: [
    WarshipsManager
  ]
})
export class WarshipsComponent implements OnInit {
  private readonly themeService = inject(NgxbThemeService);

  protected readonly gameManager = inject(WarshipsManager);

  ScreenState = WarshipsScreenState;

  ngOnInit(): void {
    this.gameManager.initialize();
    // this.themeService.themeOverride('dark');
  }

  // ngOnDestroy(): void {
    // this.themeService.removeThemeOverride();
  // }
}
