import { Component, inject, OnDestroy, OnInit } from '@angular/core';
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
    'class': 'full-page overflow-hidden'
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
export class WarshipsComponent implements OnInit, OnDestroy {
  private readonly themeService = inject(NgxbThemeService);

  protected readonly gameManager = inject(WarshipsManager);

  ScreenState = WarshipsScreenState;

  ngOnInit(): void {
    this.gameManager.initialize();
    this.themeService.overrideTheme('dark');
  }

  ngOnDestroy(): void {
    this.themeService.removeThemeOverride();
  }
}
