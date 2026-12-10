import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FaIconLibrary } from '@fortawesome/angular-fontawesome';
import { faArrowLeft, faCaretLeft, faCircleNotch, faCog, faDeleteLeft, faEllipsisH, faFaceDizzy, faFaceGrinBeam, faFaceMeh, faFlagCheckered, faPalette, faPause, faPlay, faQuestionCircle, faRightFromBracket, faShuffle, faSkullCrossbones, faSquareCaretRight, faSquarePlus } from '@fortawesome/free-solid-svg-icons';
import { GamesService } from '@services/games.service';

@Component({
  selector: 'pbg-root',
  templateUrl: './app.html',
  imports: [
    RouterOutlet
  ]
})
export class App implements OnInit {
  private _gamesService = inject(GamesService);
  private _iconLib = inject(FaIconLibrary);

  public ngOnInit(): void {
    this._iconLib.addIcons(
      faArrowLeft,
      faCaretLeft, faCircleNotch, faCog,
      faDeleteLeft,
      faEllipsisH,
      faFaceDizzy, faFaceGrinBeam, faFaceMeh, faFlagCheckered,
      faPalette, faPause, faPlay,
      faQuestionCircle,
      faRightFromBracket,
      faShuffle, faSkullCrossbones, faSquareCaretRight, faSquarePlus
    );
  }

  public routerOutletActivate(activatedComponent: any) {
    const game = this._gamesService.games.find(g => g.class && activatedComponent instanceof g.class);
    this._gamesService.activeGame.set(game ?? null);
  }
}
