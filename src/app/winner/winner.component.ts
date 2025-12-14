import { ChangeDetectionStrategy, Component, EventEmitter, inject, Output } from '@angular/core';
import { RoomService } from '../services/room.service';

@Component({
  selector: 'app-winner',
  imports: [],
  templateUrl: './winner.component.html',
  styleUrl: './winner.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WinnerComponent {
  @Output() navigatePage = new EventEmitter<string>();
  public roomService = inject(RoomService);
}
