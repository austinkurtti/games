import { AfterViewInit, Component, inject, OnDestroy, Renderer2 } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgxbButtonDirective, NgxbButtonType } from '@austinkurtti/ngx-burst/button';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

class Game {
  title = '';
  route = '';
  img = '';
}

@Component({
  selector: 'pbg-library',
  styleUrl: './library.component.scss',
  templateUrl: './library.component.html',
  host: {
    'class': 'block w-full min-h-screen'
  },
  imports: [
    FaIconComponent,
    NgxbButtonDirective,
    RouterLink
  ]
})
export class PbgLibraryComponent implements AfterViewInit, OnDestroy {
  private readonly renderer = inject(Renderer2);

  private scrolled = false;
  private unlistenScroll: (() => void) | null = null;

  themeButtonType = NgxbButtonType.subtle;
  games: Game[] = [
    { title: 'Sudoku', route: 'sudoku', img: 'sudoku.png' },
    { title: 'Warships', route: 'warships', img: 'warships.png' }
  ];

  ngAfterViewInit(): void {
    this.unlistenScroll = this.renderer.listen('window', 'scroll', () => {
      console.log('scroll listen');
      const header = document.getElementsByTagName('header')[0];
      if (!this.scrolled && window.scrollY > 0) {
        this.scrolled = true;
        this.renderer.addClass(header, 'scrolling');
      } else if (this.scrolled && window.scrollY === 0) {
        this.scrolled = false;
        this.renderer.removeClass(header, 'scrolling');
      }
    });
  }

  ngOnDestroy(): void {
    this.unlistenScroll?.();
  }
}
