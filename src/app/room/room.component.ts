import { ChangeDetectionStrategy, ChangeDetectorRef, Component, effect, EventEmitter, Input, OnInit, Output, signal } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Category } from '../interfaces/Category';
import { RoomService } from '../services/room.service';
import { Room } from '../interfaces/Room';
import { AuthService } from '../services/auth.service';
import { IMessage } from '@stomp/stompjs';
import { MessageDTO } from '../interfaces/Message';
import { User } from '../interfaces/User';




@Component({
  selector: 'app-room',
  imports: [FormsModule, ReactiveFormsModule],
  templateUrl: './room.component.html',
  styleUrl: './room.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,

})
export class RoomComponent implements OnInit {
  @Input({ required: true }) view!: string;
  @Output() navigatePage = new EventEmitter<string>();

  createRoomForm: FormGroup;
  joinRoomForm: FormGroup;
  categories: Category[] = [];
  roomCode: string = '';
  user: User = {
    name: '',
    username: ''
  };

  playerCount = signal<number>(0);

  constructor(private fb: FormBuilder,
    public roomService: RoomService,
    private cdr: ChangeDetectorRef,
    private authService: AuthService) {
    // initialise the form with validators. noOfQuestions is disabled and defaulted to 25
    this.createRoomForm = this.fb.group({
      categoryName: ['', [Validators.required]],
      playerLimit: [5, [Validators.required, Validators.min(2), Validators.max(10)]],
      questionTimeInSecs: [20, [Validators.required, Validators.min(10), Validators.max(30)]],
      answerTimeInSecs: [5, [Validators.required, Validators.min(3), Validators.max(10)]],
      bufferTimeInSecs: [3, [Validators.required, Validators.min(2), Validators.max(5)]],
      noOfQuestions: [{ value: 25, disabled: true }, [Validators.required]]
    });

    this.joinRoomForm = this.fb.group({
      roomCode: ['', [Validators.required]]
    });

    this.user = this.authService.getUsername();

  }

  ngOnInit(): void {
    this.roomService.getCategories().subscribe(
      (res) => {
        if (res.success) {
          this.categories = res.data;
          this.cdr.markForCheck();
        }
      }
    );
  }

  // 2. Define the options for the dropdown


  onCreateRoom(): void {
    this.roomService.createRoom(
      this.createRoomForm.value.categoryName,
      this.createRoomForm.value.playerLimit,
      this.createRoomForm.value.noOfQuestions,
      this.createRoomForm.value.questionTimeInSecs,
      this.createRoomForm.value.answerTimeInSecs,
      this.createRoomForm.value.bufferTimeInSecs).subscribe(
        (res) => {
          this.roomService.connectToRoom(res);
          this.navigatePage.emit('room-lobby-page');
        },
        (error) => {
          console.error('Error creating room:', error);
        }
      );
  }

  onJoinRoom(): void {
    this.roomService.joinRoom(
      this.joinRoomForm.value.roomCode).subscribe(
        (res) => {
          this.roomService.connectToRoom(res);
          this.navigatePage.emit('room-lobby-page');
        },
        (error) => {
          console.error('Error joining room:', error);
        }
      );
  }

  onStartGame(): void {
    this.roomService.startGame(this.roomService.room().uniqueCode).subscribe(
      (res: any) => {
        this.roomService.isGameStarted.set(true);
        this.roomService.currentPage.set('game-page')
      },
      (error: any) => {
        console.log('Error starting game:', error);
      }
    );

  }



  // (click)="navigatePage.emit('room-lobby-page')"
}
