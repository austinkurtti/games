import { inject, Injectable, Injector, signal } from '@angular/core';
import { NgxbLocalStorageService } from '@austinkurtti/ngx-burst';
import { NgxbDialogService, NgxbDialogSize } from '@austinkurtti/ngx-burst/dialog';
import { RNGService } from '@services/rng.service';
import { hasFlag } from '@utils/number.utils';
import { WarshipsRulesDialogComponent } from './rules-dialog/rules-dialog.component';
import { WarshipsSettingsDialogComponent } from './settings-dialog/settings-dialog.component';
import { WarshipsCoords, WarshipsDifficulty, WarshipsEventType, WarshipsGameInstance, WarshipsGameSettings, WarshipsScreenState, WarshipsSector, WarshipsSectorState } from './warships.models';

@Injectable()
export class WarshipsManager {
  private readonly dialogService = inject(NgxbDialogService);
  private readonly injector = inject(Injector);
  private readonly localStorageService = inject(NgxbLocalStorageService);

  private get untargetedPlayerSectors(): WarshipsSector[] {
    const untargetedSectors: WarshipsSector[] = [];
    for (const row of this.gameInstance!.playerGrid.sectors) {
      for (const sector of row) {
        const state = sector.state;
        if (!hasFlag(state(), WarshipsSectorState.miss) && !hasFlag(state(), WarshipsSectorState.hit)) {
          untargetedSectors.push(sector);
        }
      }
    }
    return untargetedSectors;
  }

  readonly screen = signal(WarshipsScreenState.menu);

  readonly localStoragePrefix = 'warships';

  gameInstance: WarshipsGameInstance | null = null;
  gameSettings = new WarshipsGameSettings();

  initialize(): void {
    this.gameSettings.playEffects = this.localStorageService.getBoolean(`${this.localStoragePrefix}_playEffects`) ?? true;
  }

  newGame(difficulty: WarshipsDifficulty): void {
    this.gameInstance = new WarshipsGameInstance();
    this.gameInstance.difficulty = difficulty;
    this.screen.set(WarshipsScreenState.game);
  }

  showSettingsDialog(): void {
    this.dialogService.show(WarshipsSettingsDialogComponent, NgxbDialogSize.small, true, this.injector);
  }

  showRulesDialog(): void {
    this.dialogService.show(WarshipsRulesDialogComponent, NgxbDialogSize.small);
  }

  computerSelectNextSector(): WarshipsCoords {
    let targetSectorCoords: WarshipsCoords;

    // Find sectors containing weakened ships
    const weakenedHits: WarshipsCoords[] = [];
    // TODO - improve this to search only sectors containing ships, not every sector in the grid
    for (let r = 0; r < this.gameInstance!.playerGrid.sectors.length; r++) {
      for (let c = 0; c < this.gameInstance!.playerGrid.sectors[r].length; c++) {
        const sector = this.gameInstance!.playerGrid.sectors[r][c];
        if (hasFlag(sector.state(), WarshipsSectorState.hit)) {
          const ship = this.gameInstance!.playerGrid.ships().find(s => s.id === sector.shipId);
          if (ship && ship.health() > 0) {
            weakenedHits.push({ row: r, col: c });
          }
        }
      }
    }

    if (weakenedHits.length > 0) {
      // Find a sector to shoot at near weakend ship(s)
      const adjacentSectorCoords = this.getWeakenedShipAdjacentSectorCoords(weakenedHits);
      targetSectorCoords = adjacentSectorCoords[Math.floor(Math.random() * adjacentSectorCoords.length)];
    } else {
      let untargetedSectors = this.untargetedPlayerSectors;
      const mostRecentEventIsSink = this.gameInstance!.eventLog()[this.gameInstance!.eventLog().length - 1].type === WarshipsEventType.sink;
      const hasFewerShips = this.gameInstance!.computerGrid.ships().filter(s => s.health() === 0) > this.gameInstance!.playerGrid.ships().filter(s => s.health() === 0);
      const occupiedSectors: WarshipsCoords[] = [];
      let sorted: {
          sector: WarshipsSector;
          minDist: number;
      }[];

      // Balancing will likely be an ongoing effort...
      switch (this.gameInstance!.difficulty) {
        case WarshipsDifficulty.recruit:
          // Disallow chained ship hits
          if (mostRecentEventIsSink) {
            untargetedSectors = this.filterOutOccupiedSectors(untargetedSectors);
          } else if (hasFewerShips
            ? Math.floor(Math.random() * 2) < 1 // ~50% chance to auto-miss when tied with or behind player
            : Math.floor(Math.random() * 10) < 7 // ~70% chance to auto-miss when leading player
          ) {
            untargetedSectors = this.filterOutOccupiedSectors(untargetedSectors);
          }
          break;
        case WarshipsDifficulty.midshipman:
          // Disallow chained ship hits
          if (mostRecentEventIsSink) {
            untargetedSectors = this.filterOutOccupiedSectors(untargetedSectors);
          } else {
            // Only shoot at sectors that could possibly contain a ship
            untargetedSectors = untargetedSectors.filter(s => this.canAnyShipFitAt(s.coords.row, s.coords.col));
          }
          break;
        case WarshipsDifficulty.captain:
          // Select from top ~50% of sectors with the highest possible ship count
          untargetedSectors = this.orderSectorsByMostPossibleShips(untargetedSectors);
          untargetedSectors = untargetedSectors.splice(0, Math.ceil(untargetedSectors.length / 2));
          break;
        case WarshipsDifficulty.fleetAdmiral:
          // Fleet Admiral does not like falling behind
          if (hasFewerShips) {
            // ~80% desperation attempt to catch up when on last ship
            if (this.gameInstance!.computerGrid.ships().filter(s => s.health() === 0).length === 4 && RNGService.getRandomInteger(1, 10) < 8) {
              untargetedSectors = this.filterOutUnoccupiedSectors(untargetedSectors);
              break;
            }

            // ~50% chance of retribution if not on last ship
            if (Math.floor(Math.random() * 2) < 1) {
              untargetedSectors = this.filterOutUnoccupiedSectors(untargetedSectors);
              break;
            }
          }

          // ~20% chance to chain another hit after sinking a ship
          if (mostRecentEventIsSink && RNGService.getRandomInteger(1, 10) < 3) {
            untargetedSectors = this.filterOutUnoccupiedSectors(untargetedSectors);
            break;
          }

          // Gather all occupied sectors
          // const occupiedSectors: WarshipsCoords[] = [];
          for (let r = 0; r < this.gameInstance!.playerGrid.sectors.length; r++) {
            for (let c = 0; c < this.gameInstance!.playerGrid.sectors[r].length; c++) {
              const sector = this.gameInstance!.playerGrid.sectors[r][c];
              if (hasFlag(sector.state(), WarshipsSectorState.ship) && !hasFlag(sector.state(), WarshipsSectorState.hit)) {
                occupiedSectors.push({ row: r, col: c });
              }
            }
          }

          // Compute min Manhattan distance of all untargeted ship sectors
          sorted = untargetedSectors
            .map(s => {
              let minDist = Infinity;
              for (const sector of occupiedSectors) {
                const dist = Math.abs(s.coords.row - sector.row) + Math.abs(s.coords.col - sector.col);
                if (dist < minDist) {
                  minDist = dist;
                }
              }
              return { sector: s, minDist };
            })
            .sort((a, b) => a.minDist - b.minDist);

          // Keep closest ~70% of sectors (sixth sense)
          untargetedSectors = sorted
            .slice(0, Math.ceil(untargetedSectors.length * .7))
            .map(obj => obj.sector);

          // Select from top ~10% of sectors with the highest possible ship count
          untargetedSectors = this.orderSectorsByMostPossibleShips(untargetedSectors);
          untargetedSectors = untargetedSectors.splice(0, Math.ceil(untargetedSectors.length * .1));
          break;
      }

      targetSectorCoords = untargetedSectors[Math.floor(Math.random() * untargetedSectors.length)].coords;
    }

    return targetSectorCoords;
  }

  private getWeakenedShipAdjacentSectorCoords(weakenedHits: WarshipsCoords[]): WarshipsCoords[] {
    const adjacentSectors: WarshipsCoords[] = [];
    const tryPatternCheck = weakenedHits.length > 1 && this.gameInstance!.difficulty !== WarshipsDifficulty.recruit;
    const untargetedSectors = this.untargetedPlayerSectors;
    const canTarget = (r: number, c: number) => untargetedSectors.find(s => s.coords.row === r && s.coords.col === c) !== undefined;

    // Disallow Recruit from trying pattern check
    if (tryPatternCheck) {
      // Check for a hit pattern that should be continued in the same row or col
      const sorted = [...weakenedHits].sort((a, b) => a.row - b.row || a.col - b.col);
      const sameRow = sorted.every(hit => hit.row === sorted[0].row);
      const sameCol = sorted.every(hit => hit.col === sorted[0].col);

      if (sameRow) {
        const row = sorted[0].row;
        const leftCol = sorted[0].col - 1;
        if (leftCol >= 0 && canTarget(row, leftCol)) {
          adjacentSectors.push({ row, col: leftCol });
        }
        const rightCol = sorted[sorted.length - 1].col + 1;
        if (rightCol <= 9 && canTarget(row, rightCol)) {
          adjacentSectors.push({ row, col: rightCol });
        }
      } else if (sameCol) {
        const col = sorted[0].col;
        const aboveRow = sorted[0].row - 1;
        if (aboveRow >= 0 && canTarget(aboveRow, col)) {
          adjacentSectors.push({ row: aboveRow, col });
        }
        const belowRow = sorted[sorted.length - 1].row + 1;
        if (belowRow <= 9 && canTarget(belowRow, col)) {
          adjacentSectors.push({ row: belowRow, col });
        }
      }
    }

    // Recruit always randomly selects, but non-Recruit also randomly selects if no valid pattern-matched sectors were found
    if (!tryPatternCheck || adjacentSectors.length === 0) {
      // No hit pattern, gather all adjacent sectors
      const directions = [
        { dr: -1, dc: 0 },  // up
        { dr: 1, dc: 0 },   // down
        { dr: 0, dc: -1 },  // left
        { dr: 0, dc: 1 }    // right
      ];

      for (const hit of weakenedHits) {
        for (const { dr, dc } of directions) {
          const nr = hit.row + dr, nc = hit.col + dc;
          if (nr >= 0 && nr <= 9 && nc >= 0 && nc <= 9) {
            const candidateSector = this.gameInstance!.playerGrid.sectors[nr][nc];
            // Can't select previously targeted sectors or sectors already added to collection
            if (!hasFlag(candidateSector.state(), WarshipsSectorState.miss)
              && !hasFlag(candidateSector.state(), WarshipsSectorState.hit)
              && !adjacentSectors.some(s => s.row === nr && s.col === nc)
            ) {
              const candidateSectorShip = this.gameInstance!.playerGrid.ships().find(s => s.id === candidateSector.shipId);
              if (this.gameInstance!.difficulty === WarshipsDifficulty.recruit
                && candidateSectorShip
                && candidateSectorShip.health() === candidateSectorShip.length
              ) {
                // Disallow Recruit from hitting more than one ship at a time
                continue;
              }
              adjacentSectors.push({ row: nr, col: nc });
            }
          }
        }
      }
    }

    return adjacentSectors;
  }

  private filterOutOccupiedSectors(untargetedSectors: WarshipsSector[]): WarshipsSector[] {
    return untargetedSectors.filter(s => !hasFlag(s.state(), WarshipsSectorState.ship));
  }

  private filterOutUnoccupiedSectors(untargetedSectors: WarshipsSector[]): WarshipsSector[] {
    return untargetedSectors.filter(s => hasFlag(s.state(), WarshipsSectorState.ship));
  }

  private canAnyShipFitAt(row: number, col: number): boolean {
    const remainingLengths = this.gameInstance!.playerGrid.ships().filter(s => s.health() > 0).map(s => s.length);

    for (const length of remainingLengths) {
      // Check horizontal
      // eslint-disable-next-line no-useless-assignment
      let fitsHorizontal = true;
      for (let i = 0; i < length; i++) {
        const c = col - i;
        if (c < 0 || c + length > 10) {
          continue;
        }
        fitsHorizontal = true;
        for (let j = 0; j < length; j++) {
          const sector = this.gameInstance!.playerGrid.sectors[row][c + j];
          if (hasFlag(sector.state(), WarshipsSectorState.miss) || hasFlag(sector.state(), WarshipsSectorState.hit)) {
            fitsHorizontal = false;
            break;
          }
        }
        if (fitsHorizontal) {
          return true;
        }
      }

      // Check vertical
      // eslint-disable-next-line no-useless-assignment
      let fitsVertical = true;
      for (let i = 0; i < length; i++) {
        const r = row - i;
        if (r < 0 || r + length > 10) {
          continue;
        }
        fitsVertical = true;
        for (let j = 0; j < length; j++) {
          const sector = this.gameInstance!.playerGrid.sectors[r + j][col];
          if (hasFlag(sector.state(), WarshipsSectorState.miss) || hasFlag(sector.state(), WarshipsSectorState.hit)) {
            fitsVertical = false;
            break;
          }
        }
        if (fitsVertical) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Returns the input array of sectors in order by highest number of possible ship fits.
   * For each sector, counts how many remaining ships could possibly fit (horizontally or vertically) at that position.
   */
  private orderSectorsByMostPossibleShips(untargetedSectors: WarshipsSector[]): WarshipsSector[] {
    if (!untargetedSectors.length) {
      return untargetedSectors;
    }

    const remainingShips = this.gameInstance!.playerGrid.ships().filter(s => s.health() > 0);
    const sectorFits: { sector: WarshipsSector, fits: number }[] = untargetedSectors.map(sector => {
      let fits = 0;
      for (const ship of remainingShips) {
        // Check all possible horizontal anchor positions for this sector
        for (let anchorOffset = 0; anchorOffset < ship.length; anchorOffset++) {
          const anchorCol = sector.coords.col - anchorOffset;
          if (anchorCol < 0 || anchorCol + ship.length > 10) {
            continue;
          }
          let canFit = true;
          for (let j = 0; j < ship.length; j++) {
            const s = this.gameInstance!.playerGrid.sectors[sector.coords.row][anchorCol + j];
            if (hasFlag(s.state(), WarshipsSectorState.miss) || hasFlag(s.state(), WarshipsSectorState.hit)) {
              canFit = false;
              break;
            }
          }
          if (canFit) {
            fits++;
          }
        }

        // Check all possible vertical anchor positions for this sector
        for (let anchorOffset = 0; anchorOffset < ship.length; anchorOffset++) {
          const anchorRow = sector.coords.row - anchorOffset;
          if (anchorRow < 0 || anchorRow + ship.length > 10) {
            continue;
          }
          let canFit = true;
          for (let j = 0; j < ship.length; j++) {
            const s = this.gameInstance!.playerGrid.sectors[anchorRow + j][sector.coords.col];
            if (hasFlag(s.state(), WarshipsSectorState.miss) || hasFlag(s.state(), WarshipsSectorState.hit)) {
              canFit = false;
              break;
            }
          }
          if (canFit) {
            fits++;
          }
        }
      }

      return { sector, fits };
    });

    // Return the sectors ordered by descending fits
    return sectorFits.sort((a, b) => b.fits - a.fits).map(obj => obj.sector);
  }
}
