import { signal } from '@angular/core';

export interface WarshipsCoords { row: number, col: number };

export enum WarshipsScreenState {
  menu = 1,
  new = 2,
  game = 3,
  end = 4
}

export enum WarshipsDifficulty {
  recruit = 1,
  midshipman = 2,
  captain = 3,
  fleetAdmiral = 4
}

export enum WarshipsGameState {
  deploying = 1,
  running = 2,
  paused = 3,
  victory = 4,
  defeat = 5
}

export enum WarshipsSectorState {
  empty         = 1 << 0,
  ship          = 1 << 1,
  placeholder   = 1 << 2,
  miss          = 1 << 3,
  hit           = 1 << 4
}

export enum WarshipsTurn {
  player = 1,
  computer = 2
}

export enum WarshipsEventType {
  state = 1,
  miss = 2,
  hit = 3,
  sink = 4
}

export class WarshipsSector {
  readonly state = signal(WarshipsSectorState.empty);

  coords: WarshipsCoords;
  shipId: string | null = null;

  constructor(row: number, col: number) {
    this.coords = { row, col };
  }
}

export class WarshipsGrid {
  readonly ships = signal([
    new WarshipsShip('Carrier', 5),
    new WarshipsShip('Cruiser', 4),
    new WarshipsShip('Destroyer', 3),
    new WarshipsShip('Submarine', 3),
    new WarshipsShip('Patrol Ship', 2)
  ]);

  sectors: WarshipsSector[][] = [];
}

export class WarshipsGameInstance {
  readonly gameState = signal(WarshipsGameState.deploying);
  readonly turn = signal<WarshipsTurn | null>(null);
  readonly eventLog = signal<WarshipsEvent[]>([]);

  difficulty: WarshipsDifficulty | null = null;
  playerGrid = new WarshipsGrid();
  computerGrid = new WarshipsGrid();
}

export class WarshipsGameSettings {
  playEffects = true;
}

export enum WarshipsShipOrientation {
  horizontal = 1,
  vertical = 2
}

export class WarshipsShip {
  readonly health = signal(0);

  id: string;
  name: string;
  length: number;
  orientation = WarshipsShipOrientation.horizontal;
  deployed = false;
  anchorSector: WarshipsCoords | null = null;

  constructor(name: string, length: number) {
    this.id = name.replaceAll(' ', '-').toLowerCase();
    this.name = name;
    this.length = length;
    this.health.set(length);
  }
}

export class WarshipsEvent {
  type: WarshipsEventType;
  message: string;

  constructor(type: WarshipsEventType, message: string) {
    this.type = type;
    this.message = message;
  }
}
