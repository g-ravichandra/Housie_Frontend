import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, HostListener, inject, Input, Output } from '@angular/core';
import { RoomService } from '../services/room.service';

@Component({
  selector: 'app-game',
  imports: [CommonModule],
  templateUrl: './game.component.html',
  styleUrl: './game.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameComponent {

  public roomService = inject(RoomService);
  
  @Input() gamePhaseTitle!: string;
  @Input() progressBarClass!: string;
  @Input() progressBarWidth!: string;
  @Input() progressBarAnimation!: string;
  @Input() timerSeconds!: number;
  @Input() questionDisplay!: string;
  @Input() answerDisplay!: string;
 // @Input() ticketBlocks!: TicketBlock[];

 
  shouldConfirmRefresh: boolean = true; 

  // The @HostListener decorator binds a method to an event of the host element (the window).
  // 'window:beforeunload' is the standard browser event for refresh/closing the tab.
  @HostListener('window:beforeunload', ['$event'])
  unloadNotification($event: any): void {
    // Only execute if we want the confirmation prompt to appear
    if (this.shouldConfirmRefresh) {
      // Browsers no longer allow custom messages for security reasons.
      // Returning any non-null, non-undefined value will trigger the browser's
      // default confirmation dialogue (e.g., "Changes you made may not be saved.").
      $event.returnValue = true;
    }
  }


  @Output() toggleTicket = new EventEmitter<number>();
}
