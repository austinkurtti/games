import { Component, OnInit } from '@angular/core';
import { NgxbDialogBodyDirective, NgxbDialogDirective, NgxbDialogHeaderDirective } from '@austinkurtti/ngx-burst/dialog';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

@Component({
  standalone: true,
  selector: 'pbg-help-dialog',
  styleUrls: ['./help-dialog.component.scss'],
  templateUrl: './help-dialog.component.html',
  imports: [
    FaIconComponent,
    NgxbDialogBodyDirective,
    NgxbDialogHeaderDirective
  ]
})
export class HelpDialogComponent extends NgxbDialogDirective implements OnInit {
  public showNumLockWarning = false;

  public ngOnInit(): void {
    // Only show for Windows, and Chrome/Edge or Firefox (most affected)
    // TODO - update to navigator.userAgentData once it is widely available (https://developer.mozilla.org/en-US/docs/Web/API/Navigator/userAgentData)
    this.showNumLockWarning = navigator.platform.startsWith('Win') && /Chrome|Edg|Mozilla/.test(navigator.userAgent);
  }
}
