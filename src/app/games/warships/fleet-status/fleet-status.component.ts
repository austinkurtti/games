import { Component, computed, inject, input } from '@angular/core';
import { WarshipsManager } from '../warships-manager';
import { WarshipsGameState } from '../warships.models';

@Component({
  selector: 'pbg-warships-fleet-status',
  styleUrl: './fleet-status.component.scss',
  templateUrl: './fleet-status.component.html',
  host: {
    'class': 'block'
  }
})
export class WarshipsFleetStatusComponent {
  protected readonly gameManager = inject(WarshipsManager);

  readonly isPlayer = input<boolean>();
  readonly fleet = computed(() => {
    return this.isPlayer()
      ? this.gameManager.gameInstance!.playerGrid.ships()
      : this.gameManager.gameInstance!.computerGrid.ships();
  });
  readonly fleetDestroyed = computed(() => {
    return (this.isPlayer() && this.gameManager.gameInstance!.gameState() === WarshipsGameState.defeat)
      || (!this.isPlayer() && this.gameManager.gameInstance!.gameState() === WarshipsGameState.victory);
  });

  GameState = WarshipsGameState;
}
