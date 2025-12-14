import { effect, Injectable, signal, Signal } from '@angular/core';
import { environment } from '../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { Category } from '../interfaces/Category';
import { JsonResponse } from '../interfaces/JsonResponse';
import { Observable } from 'rxjs';
import { Room } from '../interfaces/Room';
import { StompService } from './stomp.service';
import { AuthService } from './auth.service';
import { IMessage } from '@stomp/stompjs';
import { QuestionPayload } from '../interfaces/QuestionPayload';
import { AnswerPayload } from '../interfaces/AnswerPayload';
import { Ticket } from '../interfaces/Ticket';
import { Option } from '../interfaces/Option';
import { GameOver } from '../interfaces/GameOver';

// Helper function to create an empty Question/Answer payload
const createEmptyPayload = (duration: number = 0) => ({
  questionId: 0,
  questionText: "",
  durationSeconds: duration
});

@Injectable({
  providedIn: 'root'
})
export class RoomService {
  private readonly api = environment.apiUrl;
  private timerInterval?: number; // Use number type for window.setInterval return
  
  // --- State Signals (Readability and Type Safety) ---

  // Room State
  public readonly room = signal<Room>({
    uniqueCode: "",
    playerLimit: 0,
    players: [],
    owner: "",
    status: "",
    creationDttm: ""
  });
  
  // Game Payloads
  public readonly questionPayload = signal<QuestionPayload>(createEmptyPayload());
  public readonly answerPayload = signal<AnswerPayload>({
    questionId: 0,
    answerText: "",
    durationSeconds: 0
  });

  // UI/Game Flow State
  public readonly bufferTime = signal<number>(0);
  public readonly isGameStarted = signal<boolean>(false);
  public readonly currentPage = signal<string>('login-page');

  // Ticket State
  public readonly ticket = signal<Ticket>({ name: "", options: [] });
  public readonly options = signal<Option[]>([]);
  public readonly ticketFreezed = signal<boolean>(true);
  public readonly selectedOption = signal<Option>({
    id: 0,
    answer: '',
    isActive: false,
    isCorrect: false,
    isWrong: false,
    isSelectedWhenAnswerReveal: false,
    isBlocked: false
  });

  // Timer/Progress Bar State
  public readonly timerSeconds = signal<number>(0);
  public readonly progressBarClass = signal<string>('bg-info');
  public readonly progressBarWidth = signal<string>('100%');
  public readonly progressBarAnimation = signal<string>('none');
  public readonly poistion = signal<Number>(1)

  public readonly gameOver = signal<GameOver>({
    isGameOver: false,
    winner: ''
  })

  constructor(
    private http: HttpClient, 
    private stomClient: StompService, 
    private authService: AuthService
  ) {
    // The commented-out effect was unnecessary and is removed for cleaner code.
  }

  // --- API Methods ---

  getCategories(): Observable<JsonResponse<Category[]>> {
    return this.http.get<JsonResponse<Category[]>>(`${this.api}/questions/categories`);
  }

  createRoom(categoryName: string, playerLimit: number,
    noOfQuestions: number,
    questionTimeInSecs: number,
    answerTimeInSecs: number,
    bufferTimeInSecs: number
  ): Observable<Room> {
    return this.http.post<Room>(`${this.api}/rooms/create`, { categoryName, playerLimit,noOfQuestions,questionTimeInSecs,answerTimeInSecs,bufferTimeInSecs });
  }

  joinRoom(roomCode: string): Observable<Room> {
    return this.http.post<Room>(`${this.api}/rooms/join`, { roomCode });
  }

  startGame(roomCode: string): Observable<any> {
    return this.http.post(`${this.api}/rooms/${roomCode}/start`, null);
  }

  uploadQuestions(formData:any):Observable<any>{
    return this.http.post<Room>(`${this.api}/questions/upload`, formData, { observe: 'response' });
  }


  // --- STOMP/WebSocket Logic ---

  /**
   * Connects to the room's public topic for general game updates
   * and the user's private topic for ticket updates.
   */
  connectToRoom(room: Room): void {
    this.room.set(room);
    
    this.stomClient.connect().then(
      () => {
        // 1. Subscribe to Public Room Topic
        this.stomClient.subscribeToTopic(
          `/topic/rooms/${room.uniqueCode}`, 
          this.handleRoomMessage.bind(this) // Use bind to maintain 'this' context
        );

        // 2. Subscribe to Private User Ticket Topic
        this.stomClient.subscribeToTopic(
          `/topic/rooms/${room.uniqueCode}/${this.authService.getUsername().username}`,
          this.handleTicketMessage.bind(this)
        );
      },
      (error) => {
        console.error("STOMP connection error:", error);
      }
    );
  }

  private handleRoomMessage(message: IMessage): void {
    try {
      const msg = JSON.parse(message.body);
      const durationMs = msg.payload?.durationSeconds * 1000 || 0; // Pre-calculate duration in ms

      switch (msg.type) {
        case "ROOM_UPDATE":
          this.room.set(msg.payload);
          break;

        case "QUESTION":
          this.questionPayload.set(msg.payload);
          this.answerPayload.set({ ...this.answerPayload(), questionId: 0, answerText: "", durationSeconds: msg.payload.durationSeconds });
          this.startTimerAndProgressBar(durationMs, 'bg-info');
          this.ticketFreezed.set(false);
          break;

        case "ANSWER":
          this.answerPayload.set(msg.payload);
          this.startTimerAndProgressBar(durationMs, 'bg-success');
          this.ticketFreezed.set(true);
          break;

        case "BUFFER":
          this.bufferTime.set(msg.payload);
          const bufferDurationMs = msg.payload * 1000;
          // Reset payloads to display "buffer" state cleanly
          this.questionPayload.set(createEmptyPayload(msg.payload));
          this.answerPayload.set({ ...this.answerPayload(), questionId: 0, answerText: "", durationSeconds: msg.payload });
          this.startTimerAndProgressBar(bufferDurationMs, 'bg-secondary');
          this.ticketFreezed.set(true);
          break;

        case "GAME_OVER":
          this.gameOver.set(msg.payload);
          this.currentPage.set('winner-page');
          this.stomClient.disconnect();
          break;

      }
    } catch (e) {
      console.error("Error processing room message:", e);
    }
  }

  private handleTicketMessage(message: IMessage): void {
    try {
      const msg = JSON.parse(message.body);
      
      if (msg.type === "TICKET") {
        this.ticket.set(msg.payload);
        this.options.set(this.ticket().options);
        this.currentPage.set('game-page');
      }else if(msg.type === "UPDATED_OPTION"){
        this.ticket.set(msg.payload);
        this.options.set(this.ticket().options);
      }else if(msg.type === "POSITION"){
        this.poistion.set(msg.payload);
      }

    } catch (e) {
      console.error("Error processing ticket message:", e);
    }
  }
  
 

  // --- Timer/UI Logic ---

  /**
   * Starts the countdown timer.
   * PERFORMANCE: Changed interval to 1000ms (1s) instead of 100ms for better performance, 
   * as the timer only needs to update integer seconds.
   */
  startTimer(durationMs: number): void {
    this.clearTimers();
    let remainingTimeMs = durationMs;
    this.timerSeconds.set(Math.ceil(remainingTimeMs / 1000));

    // Use window.setInterval to ensure correct TypeScript typing
    this.timerInterval = window.setInterval(() => {
      remainingTimeMs -= 1000; // Decrement by 1 second
      let seconds = Math.ceil(remainingTimeMs / 1000);
      
      this.timerSeconds.set(Math.max(0, seconds));

      if (remainingTimeMs <= 0) {
        this.clearTimers();
        this.timerSeconds.set(0);
      }
    }, 1000); // Update every 1 second
  }

  /**
   * Helper to start both the timer and the progress bar animation together.
   */
  private startTimerAndProgressBar(durationMs: number, colorClass: string): void {
    this.startTimer(durationMs);
    this.updateProgressBar(durationMs, colorClass);
  }
  
  /**
   * Handles the CSS transition for the progress bar.
   * CLARITY: Removed the phaseTimeout which was commented out and unused.
   * PERFORMANCE: Retained the setTimeout trick which is often necessary to force
   * a re-render and start the CSS animation from 100%.
   */
  updateProgressBar(durationMs: number, colorClass: string): void {
    const durationSeconds = durationMs / 1000;
    
    // 1. Reset state to allow re-triggering animation
    this.progressBarAnimation.set('none');
    this.progressBarWidth.set('100%');
    this.progressBarClass.set(colorClass);

    // 2. Schedule the animation start
    // The short delay allows the DOM to register the 'none' animation reset
    setTimeout(() => {
      // 3. Apply the animation property, which triggers the CSS transition
      this.progressBarAnimation.set(`progress-animation ${durationSeconds}s linear forwards`);
    }, 50); 
  }

  clearTimers(): void {
    if (this.timerInterval !== undefined) {
      window.clearInterval(this.timerInterval);
      this.timerInterval = undefined;
    }
  }

  // --- Ticket Interaction Logic ---
  
  /**
   * Toggles the selection of a ticket block.
   * PERFORMANCE: Uses a single `this.ticketBlocks.update` call.
   */
  toggleTicket(id: number): void {
    this.options.update(prevOptions =>
      prevOptions.map(option => {
        const ticketToggleCheck = option.id === id
        && !option.isActive
        && !option.isCorrect
        && !option.isWrong
        && !option.isBlocked
        && !option.isSelectedWhenAnswerReveal
        if (ticketToggleCheck && this.answerPayload().answerText === option.answer){
          this.stomClient.send(`/app/room/${this.room().uniqueCode}/${this.authService.getUsername().username}/option`, {...option, isSelectedWhenAnswerReveal:true});
          return {...option, isSelectedWhenAnswerReveal:true}
        }else if (ticketToggleCheck && !this.ticketFreezed()){
          this.ticketFreezed.set(true);
          this.stomClient.send(`/app/room/${this.room().uniqueCode}/${this.authService.getUsername().username}/option`, {...option, isActive:true});
          return {...option, isActive:true}
        }
        return option;
      })
    )
  }
}