import { Component, inject } from '@angular/core';
import { NgxbButtonDirective, NgxbButtonType } from '@austinkurtti/ngx-burst/button';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { GamesService } from '@services/games.service';
import { WarshipsManager } from '../warships-manager';
import { WarshipsScreenState } from '../warships.models';

@Component({
  selector: 'pbg-warships-menu-screen',
  styleUrls: ['./menu-screen.component.scss'],
  templateUrl: './menu-screen.component.html',
  host: {
    'class': 'w-full h-full'
  },
  imports: [
    FaIconComponent,
    NgxbButtonDirective
  ]
})
export class WarshipsMenuScreenComponent {
  protected readonly gameManager = inject(WarshipsManager);
  protected readonly gamesService = inject(GamesService);

  ButtonType = NgxbButtonType;
  ScreenState = WarshipsScreenState;
}
