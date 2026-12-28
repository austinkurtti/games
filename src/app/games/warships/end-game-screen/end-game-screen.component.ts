import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { NgxbButtonDirective, NgxbButtonType } from '@austinkurtti/ngx-burst/button';
import { NgxbEffectsService } from '@austinkurtti/ngx-burst/effects';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { hasFlag } from '@utils/number.utils';
import { delay, interval, take, tap } from 'rxjs';
import { WarshipsManager } from '../warships-manager';
import { WarshipsGameState, WarshipsScreenState, WarshipsSectorState, WarshipsShipOrientation } from '../warships.models';

@Component({
  selector: 'pbg-warships-end-game-screen',
  styleUrl: './end-game-screen.component.scss',
  templateUrl: './end-game-screen.component.html',
  host: {
    'class': 'w-full h-full flex items-center'
  },
  imports: [
    CommonModule,
    FaIconComponent,
    NgxbButtonDirective
  ]
})
export class WarshipsEndGameScreenComponent implements AfterViewInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly effectsService = inject(NgxbEffectsService);
  private readonly router = inject(Router);

  private readonly controller = new AbortController();

  protected readonly gameManager = inject(WarshipsManager);

  hasFlag = hasFlag;

  String = String;
  ButtonType = NgxbButtonType;
  GameState = WarshipsGameState;
  SectorState = WarshipsSectorState;
  ShipOrientation = WarshipsShipOrientation;

  constructor() {
    this.destroyRef.onDestroy(() => this.controller.abort('End game screen exited'));
  }

  ngAfterViewInit(): void {
    const headerEl = document.querySelector('h2');
    if (headerEl?.innerText) {
      const originalText = headerEl.innerText;
      headerEl.innerText = '█';
      interval(150)
        .pipe(
          delay(250),
          take(originalText.length),
          tap({
            complete: () => {
              headerEl.innerText = originalText;
              if (this.gameManager.gameInstance?.gameState() === WarshipsGameState.victory) {
                this.effectsService.triggerFireworksShow(undefined, this.controller.signal);
              }
            }
          }),
          takeUntilDestroyed(this.destroyRef)
        )
        .subscribe(frame => {
          headerEl.innerText = `${originalText.slice(0, frame + 1)}█`;
        });
    }
  }

  playAgain(): void {
    this.gameManager.gameInstance = null;
    this.gameManager.screen.set(WarshipsScreenState.menu);
  }

  exit(): void {
    this.router.navigateByUrl('');
  }
}
