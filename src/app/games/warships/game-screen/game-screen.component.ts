import { ChangeDetectorRef, Component, computed, ElementRef, inject, OnDestroy, OnInit, Renderer2, signal, viewChildren } from '@angular/core';
import { NgxbButtonDirective, NgxbButtonType } from '@austinkurtti/ngx-burst/button';
import { NgxbDialogService, NgxbDialogSize } from '@austinkurtti/ngx-burst/dialog';
import { NgxbEffectsService } from '@austinkurtti/ngx-burst/effects';
import { NgxbMenuContentDirective, NgxbMenuDirective, NgxbMenuPosition } from '@austinkurtti/ngx-burst/menu';
import { NgxbTooltipPosition } from '@austinkurtti/ngx-burst/tooltip';
import { ConfirmDialogComponent } from '@features/confirm/confirm.component';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { hasFlag, toggleFlag } from '@utils/number.utils';
import { BehaviorSubject, take, takeUntil, timer } from 'rxjs';
import { WarshipsFleetStatusComponent } from "../fleet-status/fleet-status.component";
import { WarshipsNewsflashService } from '../ship-newsflash/newsflash.service';
import { WarshipsNewsflashComponent, WarshipsNewsflashType } from '../ship-newsflash/warships-newsflash.component';
import { WarshipsManager } from '../warships-manager';
import { getCoordinates, tryShipDeploy } from '../warships.functions';
import { WarshipsEvent, WarshipsEventType, WarshipsGameState, WarshipsGrid, WarshipsScreenState, WarshipsSector, WarshipsSectorState, WarshipsShip, WarshipsShipOrientation, WarshipsTurn } from '../warships.models';

// TODO
// - add toggle-able tour to explain game mechanics, panes, and controls
// - add better kbd support to grid (using arrow keys, remember last position between turns)
@Component({
  selector: 'pbg-warships-game-screen',
  styleUrl: './game-screen.component.scss',
  templateUrl: './game-screen.component.html',
  host: {
    'class': 'w-full h-full flex'
  },
  imports: [
    FaIconComponent,
    NgxbButtonDirective,
    NgxbMenuContentDirective,
    NgxbMenuDirective,
    WarshipsFleetStatusComponent
  ]
})
export class WarshipsGameScreenComponent implements OnInit, OnDestroy {
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  private readonly dialogService = inject(NgxbDialogService);
  private readonly effectsService = inject(NgxbEffectsService);
  private readonly newsflashService = inject(WarshipsNewsflashService);
  private readonly renderer = inject(Renderer2);

  private playerHasShot = false;
  private currentDragSector: { row: number, col: number } | null = null;
  private unlisteners: (() => void)[] = [];

  // Touch drag state
  private readonly touchRotateExpired = new BehaviorSubject<boolean>(false);
  private touchDraggingShip: HTMLElement | null = null;
  private touchDraggingShipId: string | null = null;
  private touchDraggingShipLength: number | null = null;
  private touchDraggingShipOrientation: number | null = null;
  private touchLastSector: { row: number, col: number } | null = null;
  private touchStartX: number | null = null;
  private touchStartY: number | null = null;
  private touchMoved = false;
  private touchRotateWindowOpen = false;

  private get allPlayerShipsSunk(): boolean {
    return this.playerGrid.ships().every(ship => ship.health() === 0);
  }
  private get allComputerShipsSunk(): boolean {
    return this.computerGrid.ships().every(ship => ship.health() === 0);
  }

  protected readonly gameManager = inject(WarshipsManager);

  readonly showPlaceholder = signal(false);
  readonly showEventLog = signal(true);
  readonly gridSectors = computed(() => {
    return this.gameManager.gameInstance!.gameState() === WarshipsGameState.deploying || this.gameManager.gameInstance!.turn() === WarshipsTurn.computer
      ? this.gameManager.gameInstance!.playerGrid.sectors
      : this.gameManager.gameInstance!.computerGrid.sectors;
  });
  readonly deployableShips = computed(() => this.gameManager.gameInstance!.playerGrid.ships().filter(ship => !ship.deployed));
  readonly deployedShips = computed(() => {
    return this.gameManager.gameInstance!.gameState() === WarshipsGameState.deploying || this.gameManager.gameInstance!.turn() === WarshipsTurn.computer
      ? this.gameManager.gameInstance!.playerGrid.ships().filter(ship => ship.deployed)
      : [];
  });

  readonly scrollableEventLogs = viewChildren<ElementRef<HTMLElement>>('scrollableEventLog');

  get playerGrid(): WarshipsGrid {
    return this.gameManager.gameInstance!.playerGrid;
  }
  get computerGrid(): WarshipsGrid {
    return this.gameManager.gameInstance!.computerGrid;
  }

  hasFlag = hasFlag;

  Math = Math;
  String = String;
  ButtonType = NgxbButtonType;
  EventType = WarshipsEventType;
  GameState = WarshipsGameState;
  MenuPosition = NgxbMenuPosition;
  SectorState = WarshipsSectorState;
  ShipOrientation = WarshipsShipOrientation;
  TooltipPosition = NgxbTooltipPosition;
  Turn = WarshipsTurn;

  ngOnInit(): void {
    this.playerGrid.sectors = new Array(10).fill([]);
    for (let i = 0; i < 10; i++) {
      this.playerGrid.sectors[i] = Array.from({ length: 10 }, (_v, j) => new WarshipsSector(i, j));
    }
    this.computerGrid.sectors = new Array(10).fill([]);
    for (let i = 0; i < 10; i++) {
      this.computerGrid.sectors[i] = Array.from({ length: 10 }, (_v, j) => new WarshipsSector(i, j));
    }
  }

  ngOnDestroy(): void {
    this.unlisten();
    this.expireTouchRotateTimer();
  }

  quit(confirm = false): void {
    const doQuit = () => {
      this.gameManager.gameInstance = null;
      this.gameManager.screen.set(WarshipsScreenState.menu);
    };

    if (confirm) {
      const componentRef = this.dialogService.show(ConfirmDialogComponent, NgxbDialogSize.minimal, false);
      if (componentRef) {
        componentRef.setInput('title', 'Confirm Quit');
        componentRef.setInput('message', 'The game in progress will be lost. Are you sure you want to quit back to the menu screen?');
        componentRef.setInput('confirmText', 'Quit');
        componentRef.setInput('confirm', () => {
          this.dialogService.close();
          doQuit();
        });
        componentRef.setInput('cancel', () => {
          this.dialogService.close();
        });
      }
    } else {
      doQuit();
    }
  }

  // #region - Drag Methods
  shipDragStart = (event: DragEvent): void => {
    if (this.gameManager.gameInstance!.gameState() !== WarshipsGameState.deploying) {
      return;
    }

    this.showPlaceholder.set(true);

    // Listen for dragend at document level to detect off-grid or off-screen drops
    this.unlisteners.push(this.renderer.listen(document, 'dragend', this.documentDragEnd));

    const ship = event.currentTarget as HTMLElement;
    const shipRect = ship.getBoundingClientRect();
    ship.id = 'dragged-ship';
    const length = ship.getAttribute('data-ship-length');

    // Set ship data
    const shipId = ship.getAttribute('data-ship-id');
    event.dataTransfer!.effectAllowed = 'move';
    event.dataTransfer!.setData('shipid', shipId!);
    event.dataTransfer!.setData('length', length!);
    event.dataTransfer!.setData('orientation', ship.getAttribute('data-ship-orientation')!);

    if (ship.classList.contains('deployed-ship')) {
      // Set temporary styles for deployed ship to prevent it from blocking dragover events
      ship.style.border = 'none';
      ship.style.height = `${shipRect.height}px`;
      ship.style.width = `${shipRect.width}px`;
      ship.style.position = 'absolute';

      // Short delay for invisibility to allow browser to capture the element for dragging before it disappears
      timer(10).pipe(take(1)).subscribe(() => {
        ship.style.visibility = 'hidden';
      });

      // Reset sectors containing deployed ship
      const deployedShip = this.playerGrid.ships().find(s => s.id === shipId);
      for (let i = 0; i < deployedShip!.length; i++) {
        let r = deployedShip!.anchorSector!.row, c = deployedShip!.anchorSector!.col;
        if (deployedShip!.orientation === WarshipsShipOrientation.horizontal) {
          c += i;
        } else {
          r += i;
        }

        this.playerGrid.sectors[r][c].state.set(WarshipsSectorState.empty);
        this.playerGrid.sectors[r][c].shipId = null;
      }
    }
  }

  shipDragEnd = (event: DragEvent): void => {
    const ship = event.currentTarget as HTMLElement;
    ship.removeAttribute('id');
  }

  sectorDragEnter = (event: DragEvent): void => {
    if (this.gameManager.gameInstance!.gameState() === WarshipsGameState.deploying && event.dataTransfer!.types.includes('shipid')) {
      // Sector data
      const sector = event.currentTarget as HTMLElement;
      const row = parseInt(sector.getAttribute('data-row')!, 10);
      const col = parseInt(sector.getAttribute('data-col')!, 10);

      // Track current hovered sector
      this.currentDragSector = { row, col };

      // Ship data
      const draggedShip = document.getElementById('dragged-ship');
      const length = parseInt(draggedShip!.getAttribute('data-ship-length')!, 10);
      const orientation = parseInt(draggedShip!.getAttribute('data-ship-orientation')!, 10);

      // Snap to the closest valid position
      const occupiedSectors = tryShipDeploy(row, col, length, orientation, this.playerGrid.sectors);
      if (occupiedSectors.length === 0) {
        // Invalid placement, do not show placeholder
        return;
      }

      // Mark sectors with placeholder
      occupiedSectors.forEach(s => {
        this.playerGrid.sectors[s.row][s.col].state.set(WarshipsSectorState.placeholder);
      });

      // Move placeholder to snapped anchor
      const deployableShipPlaceholder = sector.parentElement!.querySelector('#deployable-ship-placeholder') as HTMLElement;
      deployableShipPlaceholder.style.display = 'block';
      deployableShipPlaceholder.style.height = '100%';
      deployableShipPlaceholder.style.width = '100%';
      const snappedAnchor = occupiedSectors[0];
      deployableShipPlaceholder.style.gridRowStart = (snappedAnchor.row + 1).toString();
      deployableShipPlaceholder.style.gridColumnStart = (snappedAnchor.col + 1).toString();
      if (orientation === WarshipsShipOrientation.horizontal) {
        deployableShipPlaceholder.style.gridRowEnd = 'span 1';
        deployableShipPlaceholder.style.gridColumnEnd = `span ${length}`;
      } else {
        deployableShipPlaceholder.style.gridRowEnd = `span ${length}`;
        deployableShipPlaceholder.style.gridColumnEnd = 'span 1';
      }
    }
  }

  sectorDragOver = (event: DragEvent): void => {
    event.preventDefault();
    // Set move as the only allowed drop effect
    event.dataTransfer!.dropEffect = 'move';
  }

  sectorDragLeave = (event: DragEvent): void => {
    const sector = event.currentTarget as HTMLElement;
    const row = parseInt(sector.getAttribute('data-row')!, 10);
    const col = parseInt(sector.getAttribute('data-col')!, 10);

    // Only clear placeholders if currentDragSector has not been updated by dragstart, meaning the drag has left the grid entirely
    if (this.currentDragSector && this.currentDragSector.row === row && this.currentDragSector.col === col) {
      this.clearPlaceholders();
      this.currentDragSector = null;
    }
  }

  sectorDrop = (event: DragEvent): void => {
    if (this.gameManager.gameInstance!.gameState() !== WarshipsGameState.deploying) {
      return;
    }

    event.preventDefault();
    this.showPlaceholder.set(false);

    // Sector data
    const sector = event.currentTarget as HTMLElement;
    const row = parseInt(sector.getAttribute('data-row')!, 10);
    const col = parseInt(sector.getAttribute('data-col')!, 10);

    // Ship data
    const draggedShip = document.getElementById('dragged-ship');
    const id = event.dataTransfer!.getData('shipid');
    const length = parseInt(event.dataTransfer!.getData('length'), 10);
    const orientation = parseInt(event.dataTransfer!.getData('orientation'), 10);

    // Clear placeholders
    this.clearPlaceholders();

    // Hide preivew
    const previewElement = document.querySelector('#deployable-ship-preview');
    if (previewElement) {
      this.renderer.addClass(previewElement, 'd-none');
    }

    // Unset temporary styles
    draggedShip!.style.border = '';
    draggedShip!.style.height = '';
    draggedShip!.style.width = '';
    draggedShip!.style.position = '';
    draggedShip!.style.visibility = '';

    // TODO - is this even necessary? could just track the success of tryShipDeploy in sectorDragEnter
    // Attempt deployment
    const occupiedSectors = tryShipDeploy(row, col, length, orientation, this.playerGrid.sectors);
    if (occupiedSectors.length === 0) {
      // Abort - deploy failed
      return;
    }

    // Place ship in all occupied sectors
    occupiedSectors.forEach(s => {
      this.playerGrid.sectors[s.row][s.col].state.set(WarshipsSectorState.ship);
      this.playerGrid.sectors[s.row][s.col].shipId = id;
    });

    // Use snapped anchor sector for ship placement
    const snappedAnchor = occupiedSectors[0];
    const updatedShips = this.playerGrid.ships().map(ship => {
      if (id === ship.id) {
        ship.deployed = true;
        ship.anchorSector = { row: snappedAnchor.row, col: snappedAnchor.col };
      }
      return ship;
    });
    this.playerGrid.ships.set(updatedShips);
  }

  // #region - Touch Methods
  shipTouchStart = (event: TouchEvent): void => {
    if (this.gameManager.gameInstance!.gameState() !== WarshipsGameState.deploying) {
      return;
    }

    event.preventDefault();

    const shipEl = event.currentTarget as HTMLElement;
    shipEl.id = 'dragged-ship';
    this.touchDraggingShip = shipEl;
    this.touchDraggingShipId = shipEl.getAttribute('data-ship-id');
    this.touchDraggingShipLength = parseInt(shipEl.getAttribute('data-ship-length')!, 10);
    this.touchDraggingShipOrientation = parseInt(shipEl.getAttribute('data-ship-orientation')!, 10);
    this.touchMoved = false;

    const touch = event.touches[0];
    this.touchStartX = touch.clientX;
    this.touchStartY = touch.clientY;

    // Set a short timeout to allow for tap-to-rotate (if no move occurs)
    this.touchRotateWindowOpen = true;
    this.touchRotateExpired.next(false);
    timer(500).pipe(takeUntil(this.touchRotateExpired)).subscribe(() => this.touchRotateWindowOpen = false);
  }

  shipTouchMove = (event: TouchEvent): void => {
    if (!this.touchDraggingShip) {
      return;
    }

    const touch = event.touches[0];
    // Only start drag if moved enough (threshold: 10px)
    if (!this.touchMoved && this.touchStartX !== null && this.touchStartY !== null) {
      const dx = touch.clientX - this.touchStartX;
      const dy = touch.clientY - this.touchStartY;
      if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
        this.touchMoved = true;
        // Expire rotate timer if user starts dragging
        if (this.touchRotateWindowOpen) {
          this.expireTouchRotateTimer();
        }

        this.showPlaceholder.set(true);

        if (this.touchDraggingShip.classList.contains('deployed-ship')) {
          const shipRect = this.touchDraggingShip.getBoundingClientRect();

          // Set temporary styles for deployed ship to prevent it from blocking dragover events
          this.touchDraggingShip.style.border = 'none';
          this.touchDraggingShip.style.height = `${shipRect.height}px`;
          this.touchDraggingShip.style.width = `${shipRect.width}px`;
          this.touchDraggingShip.style.position = 'absolute';
          this.touchDraggingShip.style.pointerEvents = 'none';

          // Short delay for invisibility to allow browser to capture the element for dragging before it disappears
          timer(10).pipe(take(1)).subscribe(() => {
            this.touchDraggingShip!.style.visibility = 'hidden';
          });

          // Reset sectors containing deployed ship
          const deployedShip = this.playerGrid.ships().find(s => s.id === this.touchDraggingShipId);
          for (let i = 0; i < deployedShip!.length; i++) {
            let r = deployedShip!.anchorSector!.row, c = deployedShip!.anchorSector!.col;
            if (deployedShip!.orientation === WarshipsShipOrientation.horizontal) {
              c += i;
            } else {
              r += i;
            }

            this.playerGrid.sectors[r][c].state.set(WarshipsSectorState.empty);
            this.playerGrid.sectors[r][c].shipId = null;
          }
        }
      }
    }

    if (!this.touchMoved) {
      return;
    }

    // Look for a sector under the touch point
    const elementsAtPoint = document.elementsFromPoint(touch.clientX, touch.clientY);
    const sectorEl = elementsAtPoint.find(el => el.classList.contains('sector'));

    if (sectorEl) {
      const row = parseInt(sectorEl.getAttribute('data-row')!, 10);
      const col = parseInt(sectorEl.getAttribute('data-col')!, 10);

      // Only update if sector changed
      if (!this.touchLastSector || this.touchLastSector.row !== row || this.touchLastSector.col !== col) {
        this.touchLastSector = { row, col };
        // Clear previous placeholders
        this.clearPlaceholders();

        // Snap to closest valid position
        const occupiedSectors = tryShipDeploy(
          row,
          col,
          this.touchDraggingShipLength!,
          this.touchDraggingShipOrientation!,
          this.playerGrid.sectors
        );
        if (occupiedSectors.length === 0) {
          // Invalid placement, do not show placeholder
          return;
        }

        // Mark sectors with placeholder
        occupiedSectors.forEach(s => {
          this.playerGrid.sectors[s.row][s.col].state.set(WarshipsSectorState.placeholder);
        });

        // Move placeholder to snapped anchor
        const deployableShipPlaceholder = document.querySelector('#deployable-ship-placeholder') as HTMLElement;
        if (deployableShipPlaceholder) {
          deployableShipPlaceholder.style.display = 'block';
          deployableShipPlaceholder.style.height = '100%';
          deployableShipPlaceholder.style.width = '100%';
          const snappedAnchor = occupiedSectors[0];
          deployableShipPlaceholder.style.gridRowStart = (snappedAnchor.row + 1).toString();
          deployableShipPlaceholder.style.gridColumnStart = (snappedAnchor.col + 1).toString();
          if (this.touchDraggingShipOrientation === WarshipsShipOrientation.horizontal) {
            deployableShipPlaceholder.style.gridRowEnd = 'span 1';
            deployableShipPlaceholder.style.gridColumnEnd = `span ${this.touchDraggingShipLength}`;
          } else {
            deployableShipPlaceholder.style.gridRowEnd = `span ${this.touchDraggingShipLength}`;
            deployableShipPlaceholder.style.gridColumnEnd = 'span 1';
          }
        }
      }
    } else {
      // Not over a sector, clear placeholders
      this.clearPlaceholders();
      this.touchLastSector = null;
    }
  }

  shipTouchEnd = (event: TouchEvent): void => {
    if (!this.touchDraggingShip) {
      return;
    }

    // If user did NOT move, treat as tap-to-rotate for deployed ships
    if (!this.touchMoved && this.touchDraggingShip.classList.contains('deployed-ship')) {
      // Cancel drag state
      if (this.touchRotateWindowOpen) {
        this.expireTouchRotateTimer();
      }

      // Rotate the ship
      this.rotateShip(this.touchDraggingShipId!);

      // Reset state
      this.touchDraggingShip.removeAttribute('id');
      this.touchDraggingShip = null;
      this.touchDraggingShipId = null;
      this.touchDraggingShipLength = null;
      this.touchDraggingShipOrientation = null;
      this.touchLastSector = null;
      this.touchStartX = null;
      this.touchStartY = null;
      this.touchMoved = false;
      return;
    }

    // Look for a sector under the last touch point
    let touch: Touch | null = null;
    if (event.changedTouches && event.changedTouches.length > 0) {
      touch = event.changedTouches[0];
    } else if (event.touches && event.touches.length > 0) {
      touch = event.touches[0];
    }

    let sectorEl;
    if (touch !== null) {
      const elementsAtPoint = document.elementsFromPoint(touch.clientX, touch.clientY);
      sectorEl = elementsAtPoint.find(el => el.classList.contains('sector'));
    }

    if (
      sectorEl &&
      this.touchDraggingShipId &&
      this.touchDraggingShipLength &&
      this.touchDraggingShipOrientation !== null
    ) {
      const row = parseInt(sectorEl.getAttribute('data-row')!, 10);
      const col = parseInt(sectorEl.getAttribute('data-col')!, 10);

      // Attempt deployment
      const occupiedSectors = tryShipDeploy(
        row,
        col,
        this.touchDraggingShipLength,
        this.touchDraggingShipOrientation,
        this.playerGrid.sectors
      );
      if (occupiedSectors.length > 0) {
        // Place ship in all occupied sectors
        occupiedSectors.forEach(s => {
          this.playerGrid.sectors[s.row][s.col].state.set(WarshipsSectorState.ship);
          this.playerGrid.sectors[s.row][s.col].shipId = this.touchDraggingShipId;
        });

        // Use snapped anchor sector for ship placement
        const snappedAnchor = occupiedSectors[0];
        const updatedShips = this.playerGrid.ships().map(ship => {
          if (this.touchDraggingShipId === ship.id) {
            ship.deployed = true;
            ship.anchorSector = { row: snappedAnchor.row, col: snappedAnchor.col };
          }
          return ship;
        });
        this.playerGrid.ships.set(updatedShips);
      }
    } else if (this.touchDraggingShipId) {
      // Not dropped on a sector, reset ship to undeployed
      const updatedShips = this.playerGrid.ships().map(ship => {
        if (ship.id === this.touchDraggingShipId) {
          ship.deployed = false;
          ship.anchorSector = null;
        }
        return ship;
      });
      this.playerGrid.ships.set(updatedShips);
    }

    // Unset temporary styles
    const draggedShip = document.getElementById('dragged-ship');
    if (draggedShip) {
      draggedShip.style.border = '';
      draggedShip.style.height = '';
      draggedShip.style.width = '';
      draggedShip.style.position = '';
      draggedShip.style.visibility = '';
      draggedShip.style.pointerEvents = '';
      draggedShip.removeAttribute('id');
    }

    this.showPlaceholder.set(false);
    this.clearPlaceholders();
    this.touchDraggingShip = null;
    this.touchDraggingShipId = null;
    this.touchDraggingShipLength = null;
    this.touchDraggingShipOrientation = null;
    this.touchLastSector = null;
    this.touchStartX = null;
    this.touchStartY = null;
    this.touchMoved = false;
    if (this.touchRotateWindowOpen) {
      this.expireTouchRotateTimer();
    }
  }
  // #endregion

  // #region - Misc. Public Methods
  rotateShip(shipId: string) {
    if (this.gameManager.gameInstance!.gameState() !== WarshipsGameState.deploying) {
      return;
    }

    const ship = this.playerGrid.ships().find(s => s.id === shipId);

    // Clear current sectors to empty so tryShipDeploy doesn't get confused
    for (let i = 0; i < ship!.length; i++) {
      let r = ship!.anchorSector!.row, c = ship!.anchorSector!.col;
      if (ship!.orientation === WarshipsShipOrientation.horizontal) {
        c += i;
      } else {
        r += i;
      }

      this.playerGrid.sectors[r][c].state.set(WarshipsSectorState.empty);
      this.playerGrid.sectors[r][c].shipId = null;
    }

    // Attempt deployment with new orientation
    const newOrientation = ship!.orientation === WarshipsShipOrientation.horizontal
      ? WarshipsShipOrientation.vertical
      : WarshipsShipOrientation.horizontal;
    const newSectors = tryShipDeploy(ship!.anchorSector!.row, ship!.anchorSector!.col, ship!.length, newOrientation, this.playerGrid.sectors);
    if (newSectors.length === 0) {
      // About - deploy failed
      // Restore original sectors
      for (let i = 0; i < ship!.length; i++) {
        let r = ship!.anchorSector!.row, c = ship!.anchorSector!.col;
        if (ship!.orientation === WarshipsShipOrientation.horizontal) {
          c += i;
        } else {
          r += i;
        }

        this.playerGrid.sectors[r][c].state.set(WarshipsSectorState.ship);
        this.playerGrid.sectors[r][c].shipId = ship!.id;
      }
    } else {
      // Update new sectors and ship data
      newSectors.forEach(s => {
        this.playerGrid.sectors[s.row][s.col].state.set(WarshipsSectorState.ship);
        this.playerGrid.sectors[s.row][s.col].shipId = ship!.id;
      });
      const snappedAnchor = newSectors[0];
      ship!.anchorSector = { row: snappedAnchor.row, col: snappedAnchor.col };
      ship!.orientation = newOrientation;
      this.playerGrid.ships.set([...this.playerGrid.ships()]);
    }
  }

  async start(): Promise<void> {
    this.deployFleetRandomly(this.computerGrid);
    this.gameManager.gameInstance!.gameState.set(WarshipsGameState.running);
    this.gameManager.gameInstance!.turn.set(WarshipsTurn.player);

    const newsflashInputs = {
      type: WarshipsNewsflashType.primary,
      message: 'Let the battle begin!'
    };
    const finishDeployment = async () => {
      await this.logEvent(WarshipsEventType.state, newsflashInputs.message);
      this.playerHasShot = true;
    };

    if (this.gameManager.gameSettings.playEffects) {
      await this.newsflashService.show(WarshipsNewsflashComponent, newsflashInputs).finally(async () => {
        await finishDeployment();
        this.changeDetectorRef.markForCheck();
      });
    } else {
      await finishDeployment();
    }

    return Promise.resolve(void 0);
  }

  deployFleetRandomly(grid: WarshipsGrid): void {
    // Reset sectors
    grid.sectors.forEach(row => row.forEach(sector => {
      sector.state.set(WarshipsSectorState.empty);
      sector.shipId = null;
    }));

    grid.ships().forEach(ship => {
      this.deployShipRandomly(grid, ship);
    });
  }

  deployShipRandomly(grid: WarshipsGrid, ship: WarshipsShip) {
    ship.deployed = false;
    while (!ship.deployed) {
      const row = Math.floor(Math.random() * 10);
      const col = Math.floor(Math.random() * 10);
      ship.orientation = Math.floor(Math.random() * 2) + 1;
      const occupiedSectors = tryShipDeploy(row, col, ship.length, ship.orientation, grid.sectors);

      if (occupiedSectors.length > 0) {
        const snappedAnchor = occupiedSectors[0];
        ship.deployed = true;
        ship.anchorSector = { row: snappedAnchor.row, col: snappedAnchor.col };

        // Mark sectors with ship
        occupiedSectors.forEach(s => {
          grid.sectors[s.row][s.col].state.set(WarshipsSectorState.ship);
          grid.sectors[s.row][s.col].shipId = ship.id;
        });
      }
    }

    // Update ships array with new data
    grid.ships.set([...grid.ships()]);
  }

  sectorClick(row: number, col: number): void {
    const sector = this.computerGrid.sectors[row][col];

    if (this.gameManager.gameInstance!.gameState() === WarshipsGameState.deploying
      || this.gameManager.gameInstance!.turn() === WarshipsTurn.computer
      || hasFlag(sector.state(), WarshipsSectorState.miss)
      || hasFlag(sector.state(), WarshipsSectorState.hit)
      || !this.playerHasShot
    ) {
      return;
    }

    this.playerHasShot = false;
    this.fireAt(row, col);
  }

  scrollEventLogs(): void {
    const scrollableEventLogs = this.scrollableEventLogs();
    if (scrollableEventLogs.length > 0) {
      scrollableEventLogs.forEach(elc => elc.nativeElement.scrollTop = elc.nativeElement.scrollHeight);
    }
  }
  // #endregion

  // #region - Private Methods
  private readonly documentDragEnd = (event: DragEvent): void => {
    this.unlisten();

    // Double check if preview still needs to be hidden
    const previewElement = document.querySelector('#deployable-ship-preview');
    if (previewElement) {
      this.renderer.addClass(previewElement, 'd-none');
    }

    // Check if sector drop event ever fired, it should be the only place that sets showPlaceholder to false
    if (this.showPlaceholder()) {
      // Reset the dragged ship back to not deployed
      const draggedShip = event.target as HTMLElement;
      const updatedShips = this.playerGrid.ships().map(ship => {
        if (ship.id === draggedShip.getAttribute('data-ship-id')) {
          ship.deployed = false;
          ship.anchorSector = null;
        }
        return ship;
      });
      this.playerGrid.ships.set(updatedShips);
    }
  }

  private clearPlaceholders() {
    // Unset placeholder styles
    const deployableShipPlaceholder = document.querySelector('#deployable-ship-placeholder') as HTMLElement;
    if (deployableShipPlaceholder) {
      deployableShipPlaceholder.style.display = 'none';
      deployableShipPlaceholder.style.height = '';
      deployableShipPlaceholder.style.width = '';
    }

    // Reset sector states
    this.playerGrid.sectors.forEach(row => {
      row.forEach(sector => {
        if (hasFlag(sector.state(), WarshipsSectorState.placeholder)) {
          sector.state.set(WarshipsSectorState.empty);
        }
      });
    });
  }

  private logEvent(type: WarshipsEventType, message: string): Promise<void> {
    return new Promise<void>(resolve => {
      this.gameManager.gameInstance!.eventLog().push(new WarshipsEvent(type, message));
      this.changeDetectorRef.markForCheck();

      // Short delay to allow event log template changes to propagate
      timer(10).pipe(take(1)).subscribe(() => {
        this.scrollEventLogs();
        resolve();
      });
    });
  }

  private computerTurn(): void {
    // Delay computer's shot by 1s to avoid sudden game state changes and simulate "thinking" about where to shoot
    timer(1000).pipe(take(1)).subscribe(() => {
      const coords = this.gameManager.computerSelectNextSector();
      this.fireAt(coords.row, coords.col);
    });
  }

  private fireAt(row: number, col: number): void {
    let grid: WarshipsGrid, actor: string, victim: string;
    if (this.gameManager.gameInstance!.turn() === WarshipsTurn.player) {
      grid = this.computerGrid;
      actor = 'You';
      victim = 'the opponent';
    } else {
      grid = this.playerGrid;
      actor = 'Opponent';
      victim = 'your';
    }
    const targetedSector = grid.sectors[row][col];
    const coords = getCoordinates(row, col);

    // Show crosshairs over targeted sector
    const sectorOverlayEl = document.querySelector(`.sector-overlay[data-row="${row}"][data-col="${col}"]`);
    const sectorOverlayElBox = sectorOverlayEl!.getBoundingClientRect();
    this.showCrosshairs(sectorOverlayEl!);

    // Spin crosshairs for 1s
    timer(1000).pipe(take(1)).subscribe(async () => {
      this.hideCrosshairs();

      if (hasFlag(targetedSector.state(), WarshipsSectorState.empty)) {
        // Miss
        await this.logEvent(WarshipsEventType.miss, `${actor} fired at ${coords}`);
        if (this.gameManager.gameSettings.playEffects) {
          await this.effectsService.triggerWaterRipple({ x: sectorOverlayElBox.x + (sectorOverlayElBox.width / 2), y: sectorOverlayElBox.y + (sectorOverlayElBox.height / 2) });
        }

        targetedSector.state.set(toggleFlag(targetedSector.state(), WarshipsSectorState.miss));

        // Let player see miss marker for 1s, then continue to next turn
        timer(1000).pipe(take(1)).subscribe(() => {
          if (this.gameManager.gameInstance!.turn() === WarshipsTurn.player) {
            this.gameManager.gameInstance!.turn.set(WarshipsTurn.computer);
            this.computerTurn();
          } else {
            this.playerHasShot = true;
            this.gameManager.gameInstance!.turn.set(WarshipsTurn.player);
          }
        });
      } else if (hasFlag(targetedSector.state(), WarshipsSectorState.ship)) {
        // Hit
        await this.logEvent(WarshipsEventType.hit, `${actor} fired at ${coords}`);
        if (this.gameManager.gameSettings.playEffects) {
          await this.effectsService.triggerExplosion({ x: sectorOverlayElBox.x + (sectorOverlayElBox.width / 2), y: sectorOverlayElBox.y + (sectorOverlayElBox.height / 2) });
        }

        targetedSector.state.set(toggleFlag(targetedSector.state(), WarshipsSectorState.hit));

        // Update ship health and check if it sank
        const ship = grid.ships().find(s => s.id === targetedSector.shipId);
        ship!.health.set(ship!.health() - 1);
        if (ship!.health() === 0) {
          const newsflashInputs = {
            type: this.gameManager.gameInstance!.turn() === WarshipsTurn.player
              ? WarshipsNewsflashType.positive
              : WarshipsNewsflashType.negative,
            message: `${ship!.name} sank!`
          };
          const logSink = () => this.logEvent(WarshipsEventType.sink, `${actor} sank ${victim} ${ship!.name}`);
          if (this.gameManager.gameSettings.playEffects) {
            await this.newsflashService.show(WarshipsNewsflashComponent, newsflashInputs).then(() => {
              logSink();
            });
          } else {
            logSink();
          }
        }

        if (this.gameManager.gameInstance!.turn() === WarshipsTurn.player) {
          if (this.allComputerShipsSunk) {
            this.gameManager.gameInstance!.gameState.set(WarshipsGameState.victory);
            this.showEndGameScreen();
          } else {
            this.playerHasShot = true;
          }
        } else {
          if (this.allPlayerShipsSunk) {
            this.gameManager.gameInstance!.gameState.set(WarshipsGameState.defeat);
            this.showEndGameScreen();
          } else {
            this.computerTurn();
          }
        }
      }

      this.changeDetectorRef.markForCheck();
    });
  }

  private showCrosshairs(sectorOverlayEl: Element): void {
    const crosshairEl = document.querySelector('#crosshairs');
    crosshairEl!.parentNode!.removeChild(crosshairEl!);
    sectorOverlayEl.appendChild(crosshairEl!);
    this.renderer.setStyle(crosshairEl, 'display', 'block');
  }

  private hideCrosshairs(): void {
    const crosshairEl = document.querySelector('#crosshairs');
    crosshairEl!.parentElement!.removeChild(crosshairEl!);
    document.querySelector('#sector-overlays')!.appendChild(crosshairEl!);
    this.renderer.setStyle(crosshairEl, 'display', 'none');
  }

  private showEndGameScreen(): void {
    this.gameManager.screen.set(WarshipsScreenState.end);
  }

  private readonly unlisten = (): void => {
    this.unlisteners.forEach(x => x());
    this.unlisteners = [];
  }

  private expireTouchRotateTimer(): void {
    this.touchRotateExpired.next(false);
  }
  // #endregion
}
