import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FaIconLibrary } from '@fortawesome/angular-fontawesome';
import { faArrowLeft, faCaretDown, faCaretLeft, faCaretUp, faCheck, faCheckCircle, faCircleNotch, faCircleXmark, faCog, faCrosshairs, faDeleteLeft, faEllipsisH, faFaceDizzy, faFaceGrinBeam, faFaceMeh, faLocationPin, faPalette, faPause, faPlay, faQuestionCircle, faShuffle, faSkullCrossbones } from '@fortawesome/free-solid-svg-icons';
import { GamesService } from '@services/games.service';

@Component({
  selector: 'pbg-root',
  templateUrl: './app.html',
  imports: [
    RouterOutlet
  ]
})
export class App implements OnInit {
  private readonly gamesService = inject(GamesService);
  private readonly iconLib = inject(FaIconLibrary);

  ngOnInit(): void {
    this.iconLib.addIcons(
      faArrowLeft,
      faCaretDown, faCaretLeft, faCaretUp, faCheck, faCheckCircle, faCircleNotch, faCircleXmark, faCog, faCrosshairs,
      faDeleteLeft,
      faEllipsisH,
      faFaceDizzy, faFaceGrinBeam, faFaceMeh,
      faLocationPin,
      faPalette, faPause, faPlay,
      faQuestionCircle,
      faShuffle, faSkullCrossbones
    );
  }

  routerOutletActivate(activatedComponent: unknown) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const game = this.gamesService.games.find(g => g.class && activatedComponent instanceof (g.class as any));
    this.gamesService.activeGame.set(game ?? null);
  }
}
