import { Component, inject } from '@angular/core';
import { GamesService } from '@services/games.service';
import { WarshipsManager } from '../warships-manager';
import { WarshipsScreenState } from '../warships.models';

@Component({
  selector: 'pbg-warships-menu-screen',
  styleUrls: ['./menu-screen.component.scss'],
  templateUrl: './menu-screen.component.html'
})
export class WarshipsMenuScreenComponent {
  protected readonly gameManager = inject(WarshipsManager);
  protected readonly gamesService = inject(GamesService);

  ScreenState = WarshipsScreenState;
}
