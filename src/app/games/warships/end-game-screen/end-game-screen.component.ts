import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { NgxbButtonDirective, NgxbButtonType } from '@austinkurtti/ngx-burst/button';
import { NgxbEffectsService } from '@austinkurtti/ngx-burst/effects';
import { hasFlag } from '@utils/number.utils';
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
    NgxbButtonDirective
  ]
})
export class WarshipsEndGameScreenComponent {
  private readonly effectsService = inject(NgxbEffectsService);
  private readonly router = inject(Router);

  protected readonly gameManager = inject(WarshipsManager);

  hasFlag = hasFlag;

  String = String;
  ButtonType = NgxbButtonType;
  GameState = WarshipsGameState;
  SectorState = WarshipsSectorState;
  ShipOrientation = WarshipsShipOrientation;

  // TODO - add typeText as a custom effect
  // ngAfterViewInit(): void {
    // const textEl = document.querySelector('h1 span');
    // this.effectsService.typeText(textEl as HTMLElement).finally(() => {
    //   if (this.gameManager.gameInstance.gameState() === WarshipsGameState.victory) {
    //     this.effectsService.fireworks();
    //   }
    // });
  // }

  playAgain(): void {
    this.gameManager.gameInstance = null;
    this.gameManager.screen.set(WarshipsScreenState.menu);
  }

  exit(): void {
    this.router.navigateByUrl('/games');
  }
}
