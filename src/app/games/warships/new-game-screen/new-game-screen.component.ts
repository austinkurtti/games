import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgxbButtonDirective, NgxbButtonType } from '@austinkurtti/ngx-burst/button';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { take, timer } from 'rxjs';
import { WarshipsImagePreloadService } from '../warships-image-preload.service';
import { WarshipsManager } from '../warships-manager';
import { WarshipsDifficulty, WarshipsScreenState } from '../warships.models';

@Component({
  selector: 'pbg-warships-new-game-screen',
  styleUrl: './new-game-screen.component.scss',
  templateUrl: './new-game-screen.component.html',
  host: {
    'class': 'w-full h-full flex items-center'
  },
  imports: [
    FaIconComponent,
    FormsModule,
    NgTemplateOutlet,
    NgxbButtonDirective
  ]
})
export class WarshipsNewGameScreen {
  private readonly imgPreloadService = inject(WarshipsImagePreloadService);

  protected readonly gameManager = inject(WarshipsManager);

  readonly difficulty = signal(WarshipsDifficulty.recruit);
  readonly preloading = signal(false);
  readonly preloadTotal = signal(0);
  readonly preloadProgress = signal(0);

  ButtonType = NgxbButtonType;
  Difficulty = WarshipsDifficulty;
  ScreenState = WarshipsScreenState;

  start(): void {
    const goToGameScreen = () => {
      this.gameManager.newGame(this.difficulty());
    }

    this.preloading.set(true);
    const promises = this.imgPreloadService.preloadImages([
      // Side-profile images
      'carrier.png', 'cruiser.png', 'destroyer.png', 'submarine.png', 'patrol-ship.png',
      // Top-down images
      'carrier-top-down.png', 'cruiser-top-down.png', 'destroyer-top-down.png', 'submarine-top-down.png', 'patrol-ship-top-down.png',
      // Top-down-vertical images
      'carrier-top-down-vertical.png', 'cruiser-top-down-vertical.png', 'destroyer-top-down-vertical.png', 'submarine-top-down-vertical.png', 'patrol-ship-top-down-vertical.png'
    ]);

    let loaded = 0;
    const total = promises.length;
    this.preloadTotal.set(total);

    if (total === 0) {
      this.preloading.set(false);
      goToGameScreen();
      return;
    }

    promises.forEach(p => {
      p.then(() => {
        loaded++;
        this.preloadProgress.set((loaded / total) * 100);
        if (loaded === total) {
          // Delay going to game screen so player can see loading finished successfully
          timer(500).pipe(take(1)).subscribe(() => {
            goToGameScreen();
          });
        }
      });
    });
  }
}
