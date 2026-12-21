import { CommonModule } from '@angular/common';
import { Component, HostListener, inject, Injector, OnDestroy, OnInit, Renderer2 } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NgxbButtonDirective, NgxbButtonType } from '@austinkurtti/ngx-burst/button';
import { NgxbDialogService, NgxbDialogSize } from '@austinkurtti/ngx-burst/dialog';
import { NgxbMenuContentDirective, NgxbMenuDirective, NgxbMenuItemDirective, NgxbMenuPosition } from '@austinkurtti/ngx-burst/menu';
import { NgxbNotificationService, NgxbNotificationType } from '@austinkurtti/ngx-burst/notification';
import { NgxbToggleComponent } from '@austinkurtti/ngx-burst/toggle';
import { NgxbTooltipDirective, NgxbTooltipPosition } from '@austinkurtti/ngx-burst/tooltip';
import { ConfirmDialogComponent } from '@features/confirm/confirm.component';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { toggleFlag } from '@utils/number.utils';
import { BehaviorSubject, skip, Subject, Subscription, take, takeUntil, timer } from 'rxjs';
import { FailedDialogComponent } from '../failed-dialog/failed-dialog.component';
import { HelpDialogComponent } from '../help-dialog/help-dialog.component';
import { SudokuMenuState } from '../menu-screen/menu-screen.models';
import { SettingsDialogComponent } from '../settings-dialog/settings-dialog.component';
import { SolvedDialogComponent } from '../solved-dialog/solved-dialog.component';
import { SudokuBoard } from '../sudoku-board';
import { SudokuDifficultyPipe } from '../sudoku-difficulty.pipe';
import { SudokuHasFlagPipe } from '../sudoku-has-flag.pipe';
import { SudokuManager } from '../sudoku-manager';
import { SudokuCandidate, SudokuCell, SudokuGameState, SudokuScreenState } from '../sudoku.models';

@Component({
  selector: 'pbg-sudoku-game-screen',
  styleUrls: ['./game-screen.component.scss'],
  templateUrl: './game-screen.component.html',
  host: {
    'class': 'w-full h-full flex flex-col justify-center'
  },
  imports: [
    CommonModule,
    FaIconComponent,
    FormsModule,
    NgxbButtonDirective,
    NgxbMenuDirective,
    NgxbMenuContentDirective,
    NgxbMenuItemDirective,
    NgxbToggleComponent,
    NgxbTooltipDirective,
    SudokuDifficultyPipe,
    SudokuHasFlagPipe
  ]
})
export class SudokuGameScreenComponent implements OnInit, OnDestroy {
  // #region - Private variables
  private readonly dialogService = inject(NgxbDialogService);
  private readonly injector = inject(Injector);
  private readonly notificationService = inject(NgxbNotificationService);
  private readonly renderer = inject(Renderer2);
  private readonly router = inject(Router);
  private readonly destroyed$ = new Subject<void>();

  private timerIntervalId: number | undefined;
  private startTime = 0;
  private pauseTime = 0;
  private pauseSum = 0;
  private manualPauseActive = false;
  private spaceDisabled = false;
  private autoPauseDebounce: Subscription | null = null;

  private get activeCell(): SudokuCell | null {
    return this.activeCellRow !== null && this.activeCellCol !== null
      ? this.board.cells[this.activeCellRow][this.activeCellCol]
      : null;
  }

  private get canSetCellValue(): boolean {
    return !this.activeCell?.given && !this.activeCell?.revealed && this.board.state() === SudokuGameState.running;
  }

  private get setCandidates(): boolean {
    return this.shifting || this.editCandidates;
  }
  // #endregion

  // #region - Public variables
  gameManager = inject(SudokuManager);

  possibleValues = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  board = new SudokuBoard();
  shifting = false;
  editCandidates = false;
  activeCellRow: number | null = null;
  activeCellCol: number | null = null;

  GameState = SudokuGameState;
  SudokuCandidate = SudokuCandidate;
  ButtonType = NgxbButtonType;
  MenuPosition = NgxbMenuPosition;
  TooltipPosition = NgxbTooltipPosition;

  building$ = new BehaviorSubject<boolean>(false);
  // #endregion

  // #region - HostListeners
  @HostListener('window:keydown.space', ['$event'])
  windowSpace(event: Event) {
    if (!this.spaceDisabled) {
      if (this.board.state() === SudokuGameState.paused) {
        this.resumeTimer(true);
      } else if (this.board.state() === SudokuGameState.running) {
        this.pauseTimer(true);
      }

      event.preventDefault();
    }
  }

  @HostListener('window:keydown.arrowup')
  @HostListener('window:keydown.shift.arrowup')
  windowArrowUp() {
    if (this.activeCell && this.board.state() === SudokuGameState.running) {
      this.arrowFocusNextCell(this.activeCellRow! - 1, this.activeCellCol!);
    }
  }

  @HostListener('window:keydown.arrowdown')
  @HostListener('window:keydown.shift.arrowdown')
  windowArrowDown() {
    if (this.activeCell && this.board.state() === SudokuGameState.running) {
      this.arrowFocusNextCell(this.activeCellRow! + 1, this.activeCellCol!);
    }
  }

  @HostListener('window:keydown.arrowleft')
  @HostListener('window:keydown.shift.arrowleft')
  windowArrowLeft() {
    if (this.activeCell && this.board.state() === SudokuGameState.running) {
      this.arrowFocusNextCell(this.activeCellRow!, this.activeCellCol! - 1);
    }
  }

  @HostListener('window:keydown.arrowright')
  @HostListener('window:keydown.shift.arrowright')
  windowArrowRight() {
    if (this.activeCell && this.board.state() === SudokuGameState.running) {
      this.arrowFocusNextCell(this.activeCellRow!, this.activeCellCol! + 1);
    }
  }

  @HostListener('window:keydown.alt.h')
  windowAltH() {
    if (this.activeCell && this.board.state() === SudokuGameState.running && !this.gameManager.gameInstance?.hardcore) {
      this.hint();
    }
  }

  @HostListener('window:keydown.alt.c')
  windowAltC() {
    if (this.activeCell && this.board.state() === SudokuGameState.running && !this.gameManager.gameInstance?.hardcore) {
      this.checkCell();
    }
  }

  @HostListener('window:keydown.alt.r')
  windowAltR() {
    if (this.activeCell && this.board.state() === SudokuGameState.running && !this.gameManager.gameInstance?.hardcore) {
      this.revealCell();
    }
  }

  @HostListener('window:keydown.alt.s')
  windowAltS() {
    this.share();
  }
  // #endregion

  // #region - Public methods
  ngOnInit(): void {
    this.building$
      .pipe(
        skip(1),
        takeUntil(this.destroyed$)
      )
      .subscribe(building => {
        if (building) {
          if (!this.gameManager.gameInstance?.isSaved) {
            this.resetTimer();
          }
        } else {
          // Initialize active cell values
          if (this.gameManager.gameInstance?.isSaved) {
            this.board.cells = this.gameManager.gameInstance.cells;
            for (let rIndex = 0; rIndex < this.board.cells.length; rIndex++) {
              const cIndex = this.board.cells[rIndex].findIndex(cell => cell.active);
              if (cIndex !== -1) {
                this.activeCellRow = rIndex;
                this.activeCellCol = cIndex;
                break;
              }
            }
          } else if (!this.activeCell) {
            this.activeCellRow = this.activeCellCol = 0;
            this.activeCell!.active = true;
          }

          // Immediately check for inputs that need to be disabled
          this.checkAllCellValueCounts();

          // Attach event listeners
          window.addEventListener('keydown', this.windowKeydown);
          window.addEventListener('keyup', this.windowKeyup);
          document.addEventListener('visibilitychange', this.documentVisibilitychange);

          // Initialize timer
          this.startTimer(this.gameManager.gameInstance?.isSaved);
        }
      });

    this.board.solved$
      .pipe(takeUntil(this.destroyed$))
      .subscribe(solved => {
        if (solved) {
          this.pauseTimer(false, SudokuGameState.solved);
          if (this.gameManager.savedGame) {
            this.gameManager.deleteSave();
          }
          this.showSolvedDialog();
        }
      });

    this.building$.next(true);
    this.board.build(this.gameManager.gameInstance!).then(() => {
      this.building$.next(false);
    });
  }

  ngOnDestroy(): void {
    // Save game if in progress
    if (this.gameManager.gameSettings.exitSave() && (this.board.state() === SudokuGameState.paused || this.board.state() === SudokuGameState.running)) {
      this.gameManager.saveGame(this.board.cells);
    }
    this.gameManager.gameInstance = null;

    // Cleanup
    this.dialogService.close();
    this.board.cleanup();
    this.clearTimerInterval();
    this.clearAutoPauseDebounce();
    window.removeEventListener('keydown', this.windowKeydown);
    window.removeEventListener('keyup', this.windowKeyup);
    document.removeEventListener('visibilitychange', this.documentVisibilitychange);
    this.destroyed$.next();
  }

  back(): void {
    this.gameManager.screen.set(SudokuScreenState.menu);
    this.gameManager.menu.set(SudokuMenuState.main);
  }

  showHelpDialog(): void {
    const componentRef = this.dialogService.show(HelpDialogComponent, NgxbDialogSize.small);
    if (componentRef) {
      this.pauseTimer(false);
      this.spaceDisabled = true;
      componentRef.instance.closeCallback = () => {
        this.resumeTimer(false);
        this.spaceDisabled = false;
      };
    }
  }

  showSettingsDialog(): void {
    const oldDisableInputs = this.gameManager.gameSettings.disableInputs();

    const componentRef = this.dialogService.show(SettingsDialogComponent, NgxbDialogSize.small, true, this.injector);
    if (componentRef) {
      this.pauseTimer(false);
      this.spaceDisabled = true;
      componentRef.instance.closeCallback = () => {
        this.resumeTimer(false);
        this.spaceDisabled = false;
        if (oldDisableInputs !== this.gameManager.gameSettings.disableInputs()) {
          this.checkAllCellValueCounts();
        }
      };
    }
  }

  showSolvedDialog(): void {
    const componentRef = this.dialogService.show(SolvedDialogComponent, NgxbDialogSize.small, true, this.injector);
    if (componentRef) {
      componentRef.setInput('exitSudoku', this.navigateToLibrary);
      componentRef.setInput('playAgain', this.playAgain);
    }
  }

  resetTimer = (): void => {
    this.pauseSum = 0;
    this.board.state.set(SudokuGameState.paused);
    this.gameManager.gameInstance!.time$.next('00:00:00');
    this.clearTimerInterval();
  };

  startTimer = (resumeTimeFromSave = false): void => {
    this.board.state.set(SudokuGameState.running);
    if (resumeTimeFromSave) {
      const hms = this.gameManager.gameInstance!.time$.value.split(':');
      const resumeTime = (((+hms[0]) * 60 * 60) + ((+hms[1]) * 60) + (+hms[2])) * 1000;
      this.pauseSum = 0;
      this.startTime = Date.now() - resumeTime;
    } else {
      this.startTime = Date.now();
    }
    this.startTimerInterval();
  };

  pauseTimer = (manual: boolean, boardStateOverride?: SudokuGameState): void => {
    if (this.board.state() === SudokuGameState.paused) {
      return;
    }

    this.manualPauseActive = manual;
    this.pauseTime = Date.now();
    this.board.state.set(boardStateOverride ?? SudokuGameState.paused);
    this.clearTimerInterval();
  };

  resumeTimer = (manual: boolean): void => {
    if (this.board.state() === SudokuGameState.running || (this.manualPauseActive && !manual)) {
      return;
    }

    this.manualPauseActive = false;
    this.board.state.set(SudokuGameState.running);
    this.pauseSum += Date.now() - this.pauseTime;
    this.startTimerInterval();
  };

  hint(): void {
    const hint = this.board.findHintCell();
    if (hint) {
      const cellEls = document.querySelectorAll('.sudoku-cell');
      const cellIndex = (hint.row * 9) + (hint.col);
      const hintCellEl = cellEls[cellIndex];
      // Don't re-hint an already hinted cell
      if (!hintCellEl.classList.contains('hint')) {
        this.renderer.addClass(hintCellEl, 'hint');
        timer(5000).pipe(
          take(1),
          takeUntil(this.destroyed$)
        ).subscribe(() => {
          this.renderer.removeClass(hintCellEl, 'hint');
        });
      }
    }
  }

  checkCell(): void {
    if (this.activeCellRow !== null && this.activeCellCol !== null && this.canSetCellValue) {
      this.board.validateCell(this.activeCellRow, this.activeCellCol, true);
    }
  }

  checkAll(): void {
    this.board.validateAll(true);
  }

  revealCell(): void {
    if (this.activeCellRow !== null && this.activeCellCol !== null && this.canSetCellValue) {
      this.board.revealCell(this.activeCellRow, this.activeCellCol);
      this.checkAllCellValueCounts();
      this.board.checkSolved();
    }
  }

  revealAll(): void {
    const componentRef = this.dialogService.show(ConfirmDialogComponent, NgxbDialogSize.minimal, false);
    if (componentRef) {
      componentRef.setInput('title', 'Confirm Reveal');
      componentRef.setInput('message', 'This action will end the game. Are you sure you want to reveal everything?');
      componentRef.setInput('confirmText', 'Reveal');
      componentRef.setInput('confirm', () => {
        this.board.revealAll();
        this.pauseTimer(false, SudokuGameState.solved);
        this.checkAllCellValueCounts();
      });
    }
  }

  reset(): void {
    const componentRef = this.dialogService.show(ConfirmDialogComponent, NgxbDialogSize.minimal, false);
    if (componentRef) {
      componentRef.setInput('title', 'Confirm Reset');
      componentRef.setInput('message', 'All progress will be lost. Are you sure you want to reset?');
      componentRef.setInput('confirmText', 'Reset');
      componentRef.setInput('confirm', () => {
        this.board.reset();
        this.resetTimer();
        this.startTimer();
        this.checkAllCellValueCounts();
      });
    }
  }

  share(): void {
    // Copy a link to player's clipboard so they can share this puzzle
    if (window.isSecureContext) {
      this.copyLinkToClipboard()
        .then(() => {
          this.notificationService.show('Link copied to clipboard', NgxbNotificationType.success);
        })
        .catch(() => {
          this.notificationService.show('Unable to copy link to clipboard', NgxbNotificationType.error);
        });
    }
  }

  focusCell(rowIndex: number, colIndex: number): void {
    if (this.activeCell) {
      this.activeCell.active = false;
    }

    this.activeCellRow = rowIndex;
    this.activeCellCol = colIndex;

    (document.querySelector(`#cell-${this.activeCellRow}-${this.activeCellCol}`) as HTMLElement).focus();
    if (this.activeCell) {
      this.activeCell.active = true;
    }
  }

  // TODO - Find solution to needing to turn numlock off for shift + numpad combos OR display some kind of warning to turn numlock off
  // https://stackoverflow.com/questions/55339015/shift-key-released-when-pressing-numpad
  cellKeydown(rowIndex: number, colIndex: number, event: KeyboardEvent): void {
    if (event.defaultPrevented) {
      return;
    }

    switch (event.code) {
      case 'Tab':
        this.tabFocusNextCell(rowIndex, this.shifting ? colIndex - 1 : colIndex + 1);
        break;
      default:
        this.setCellValueOrCandidate(event.code);
        break;
    }

    event.preventDefault();
    if (event.code.startsWith('Numpad')) {
      // Prevent special Numpad keys from unexpectedly moving cell focus
      event.stopPropagation();
    }
  }

  inputClick(value: number): void {
    if (this.canSetCellValue) {
      this.setCellValueOrCandidate(this.getValueCode(value));
    }
  }
  // #endregion

  // #region - Private methods
  private readonly navigateToLibrary = (): void => {
    this.router.navigateByUrl('');
  }

  private readonly playAgain = (): void => {
    this.gameManager.screen.set(SudokuScreenState.menu);
    this.gameManager.menu.set(SudokuMenuState.new);
  }

  private readonly getValueCode = (value: number): string => value >= 1 && value <= 9 ? `Digit${value}` : 'Delete';

  private readonly setCellValueOrCandidate = (code: string): void => {
    switch (code) {
      case 'Backspace':
      case 'Delete':
        if (this.canSetCellValue) {
          this.setCellValue(null);
          this.activeCell!.candidates = 0;
        }
        break;
      case 'Digit1':
      case 'Numpad1':
        if (this.canSetCellValue) {
          if (!this.setCandidates) {
            this.setCellValue(1);
          } else if (!this.activeCell!.value) {
            this.activeCell!.candidates = toggleFlag(this.activeCell!.candidates, SudokuCandidate.one);
          }
        }
        break;
      case 'Digit2':
      case 'Numpad2':
        if (this.canSetCellValue) {
          if (!this.setCandidates) {
            this.setCellValue(2);
          } else if (!this.activeCell!.value) {
            this.activeCell!.candidates = toggleFlag(this.activeCell!.candidates, SudokuCandidate.two);
          }
        }
        break;
      case 'Digit3':
      case 'Numpad3':
        if (this.canSetCellValue) {
          if (!this.setCandidates) {
            this.setCellValue(3);
          } else if (!this.activeCell!.value) {
            this.activeCell!.candidates = toggleFlag(this.activeCell!.candidates, SudokuCandidate.three);
          }
        }
        break;
      case 'Digit4':
      case 'Numpad4':
        if (this.canSetCellValue) {
          if (!this.setCandidates) {
            this.setCellValue(4);
          } else if (!this.activeCell!.value) {
            this.activeCell!.candidates = toggleFlag(this.activeCell!.candidates, SudokuCandidate.four);
          }
        }
        break;
      case 'Digit5':
      case 'Numpad5':
        if (this.canSetCellValue) {
          if (!this.setCandidates) {
            this.setCellValue(5);
          } else if (!this.activeCell!.value) {
            this.activeCell!.candidates = toggleFlag(this.activeCell!.candidates, SudokuCandidate.five);
          }
        }
        break;
      case 'Digit6':
      case 'Numpad6':
        if (this.canSetCellValue) {
          if (!this.setCandidates) {
            this.setCellValue(6);
          } else if (!this.activeCell!.value) {
            this.activeCell!.candidates = toggleFlag(this.activeCell!.candidates, SudokuCandidate.six);
          }
        }
        break;
      case 'Digit7':
      case 'Numpad7':
        if (this.canSetCellValue) {
          if (!this.setCandidates) {
            this.setCellValue(7);
          } else if (!this.activeCell!.value) {
            this.activeCell!.candidates = toggleFlag(this.activeCell!.candidates, SudokuCandidate.seven);
          }
        }
        break;
      case 'Digit8':
      case 'Numpad8':
        if (this.canSetCellValue) {
          if (!this.setCandidates) {
            this.setCellValue(8);
          } else if (!this.activeCell!.value) {
            this.activeCell!.candidates = toggleFlag(this.activeCell!.candidates, SudokuCandidate.eight);
          }
        }
        break;
      case 'Digit9':
      case 'Numpad9':
        if (this.canSetCellValue) {
          if (!this.setCandidates) {
            this.setCellValue(9);
          } else if (!this.activeCell!.value) {
            this.activeCell!.candidates = toggleFlag(this.activeCell!.candidates, SudokuCandidate.nine);
          }
        }
        break;
      default:
        return;
    }
  };

  private readonly setCellValue = (value: number | null): void => {
    if (value === this.activeCell!.value) {
      return;
    }

    const oldValue = this.activeCell!.value;
    this.activeCell!.value = value;
    this.activeCell!.valid = null;

    if (oldValue) {
      this.checkCellValueCount(oldValue);
      this.checkConflicts(oldValue);
    }
    if (value === null) {
      this.activeCell!.numConflicts = 0;
      if (oldValue !== null) {
        this.board.numEmptyCells++;
      }
    } else {
      this.checkCellValueCount(value);
      this.checkConflicts(value);
      if (oldValue === null) {
        this.activeCell!.candidates = 0;
        this.board.numEmptyCells--;
      } else {
        this.board.checkSolved();
      }

      if (this.gameManager.gameSettings.eraseCandidates() && !this.gameManager.gameInstance!.hardcore) {
        this.board.clearCandidates(this.activeCellRow!, this.activeCellCol!, value);
      }
    }

    if (this.gameManager.gameInstance!.hardcore && this.activeCell!.value) {
      const cellSolution = this.board.getCellSolution(this.activeCellRow!, this.activeCellCol!);
      if (this.activeCell!.value !== cellSolution) {
        this.activeCell!.valid = false;
        this.pauseTimer(false, SudokuGameState.failed);
        if (this.gameManager.savedGame) {
          this.gameManager.deleteSave();
        }

        const componentRef = this.dialogService.show(FailedDialogComponent, NgxbDialogSize.small);
        if (componentRef) {
          componentRef.setInput('correctValue', cellSolution);
          componentRef.setInput('incorrectValue', this.activeCell!.value);
          componentRef.setInput('exitSudoku', this.navigateToLibrary);
          componentRef.setInput('playAgain', this.playAgain);
        }
      }
    }
  };

  private readonly checkCellValueCount = (value: number): void => {
    if (this.gameManager.gameInstance!.hardcore) {
      return;
    }

    let valueCount = 0;
    this.board.cells.forEach(row => {
      row.forEach(cell => {
        if (cell.value === value) {
          valueCount++;
        }
      });
    });

    const inputEl = (document.querySelectorAll('.sudoku-input')[value - 1] as HTMLElement);
    if (inputEl) {
      if (valueCount >= 9 && this.gameManager.gameSettings.disableInputs()) {
        this.renderer.setAttribute(inputEl, 'disabled', 'true');
      } else {
        this.renderer.removeAttribute(inputEl, 'disabled');
      }
    }
  };

  private readonly checkAllCellValueCounts = (): void => {
    this.possibleValues.forEach(v => this.checkCellValueCount(v));
  };

  private readonly checkConflicts = (valueToCheck: number): void => {
    if (this.gameManager.gameInstance!.hardcore) {
      return;
    }

    const squareRowStart = Math.floor(this.activeCellRow! / 3) * 3;
    const squareRowEnd = squareRowStart + 3;
    const squareColStart = Math.floor(this.activeCellCol! / 3) * 3;
    const squareColEnd = squareColStart + 3;
    const square = this.board.cells.slice(squareRowStart, squareRowEnd).map(squareRow => squareRow.slice(squareColStart, squareColEnd));
    const squareCells = [...square[0], ...square[1], ...square[2]];

    if (valueToCheck === this.activeCell!.value) {
      this.activeCell!.numConflicts = 0;

      // Check for any conflicts in the row, column or square
      const rowConflict = this.board.cells[this.activeCellRow!].filter(cell => cell.value === valueToCheck).length > 1;
      const colConflict = this.board.cells.filter(row => row[this.activeCellCol!].value === valueToCheck).length > 1;
      const squareConflict = squareCells.filter(cell => cell.value === valueToCheck).length > 1;

      if (rowConflict) {
        this.board.cells[this.activeCellRow!].forEach(cell => {
          if (cell.value === valueToCheck) {
            cell.numConflicts++;
          }
        });
      }
      if (colConflict) {
        this.board.cells.forEach(row => {
          if (row[this.activeCellCol!].value === valueToCheck) {
            row[this.activeCellCol!].numConflicts++;
          }
        });
      }
      if (squareConflict) {
        squareCells.forEach(cell => {
          if (cell.value === valueToCheck) {
            cell.numConflicts++;
          }
        });
      }
    } else {
      // Remove conflicts for the row, column and square
      this.board.cells[this.activeCellRow!].forEach(cell => {
        if (cell.value === valueToCheck) {
          cell.numConflicts--;
        }
      });
      this.board.cells.forEach(row => {
        if (row[this.activeCellCol!].value === valueToCheck) {
          row[this.activeCellCol!].numConflicts--;
        }
      });
      squareCells.forEach(cell => {
        if (cell.value === valueToCheck) {
          cell.numConflicts--;
        }
      });
    }
  };

  private arrowFocusNextCell(rowIndex: number, colIndex: number): void {
    const nextRowIndex = rowIndex < 0 ? 0 : rowIndex > 8 ? 8 : rowIndex;
    const nextColIndex = colIndex < 0 ? 0 : colIndex > 8 ? 8 : colIndex;
    this.focusCell(nextRowIndex, nextColIndex);
  }

  private tabFocusNextCell(rowIndex: number, colIndex: number): void {
    let nextRowIndex = rowIndex;
    let nextColIndex = colIndex;
    if (nextColIndex === 9) {
      if (nextRowIndex <= 7) {
        nextRowIndex++;
        nextColIndex = 0;
        this.focusCell(nextRowIndex, nextColIndex);
      } else {
        (document.querySelectorAll(`.sudoku-input`)[0] as HTMLElement).focus();
      }
    } else if (nextColIndex === -1) {
      if (nextRowIndex >= 1) {
        nextRowIndex--;
        nextColIndex = 8;
        this.focusCell(nextRowIndex, nextColIndex);
      } else {
        const actions = document.querySelector(`#sudoku-actions`)!.children;
        (actions[actions.length - 1] as HTMLElement).focus();
      }
    } else {
      this.focusCell(nextRowIndex, nextColIndex);
    }
  }

  private copyLinkToClipboard(): Promise<void> {
    const instance = this.gameManager.gameInstance!;
    const link = `${document.location.origin}/sudoku?d=${instance.difficulty}&h=${instance.hardcore ? 'true' : 'false'}&s=${instance.seed}`;
    return navigator.clipboard.writeText(link);
  }

  private startTimerInterval(): void {
    // Update timer every 100ms
    this.timerIntervalId = setInterval(() => {
      const deltaSeconds = Math.floor((Date.now() - (this.startTime + this.pauseSum)) / 1000);
      const timeParts = [
        Math.floor(deltaSeconds / 3600),
        Math.floor((deltaSeconds % 3600) / 60),
        Math.floor(deltaSeconds % 60)
      ];
      this.gameManager.gameInstance!.time$.next(timeParts.join(':').replace(/\b(\d)\b/g, '0$1'));
    }, 100);
  }

  private clearTimerInterval(): void {
    if (this.timerIntervalId) {
      clearInterval(this.timerIntervalId);
    }
  }

  private clearAutoPauseDebounce(): void {
    this.autoPauseDebounce?.unsubscribe();
    this.autoPauseDebounce = null;
  }

  private readonly windowKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Shift') {
      this.shifting = true;
    }
  };

  private readonly windowKeyup = (event: KeyboardEvent): void => {
    if (event.key === 'Shift') {
      this.shifting = false;
    }
  };

  private readonly documentVisibilitychange = (_event: Event): void => {
    if (document.visibilityState === 'hidden' && this.board.state() === SudokuGameState.running) {
      if (this.autoPauseDebounce) {
        return;
      }

      this.autoPauseDebounce = timer(60000).subscribe(() => {
        this.pauseTimer(false);
        this.clearAutoPauseDebounce();
      });
    } else if (document.visibilityState === 'visible' && this.autoPauseDebounce) {
      this.clearAutoPauseDebounce();
    }
  };
  // #endregion
}
