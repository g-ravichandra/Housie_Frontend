import { ChangeDetectionStrategy, Component, computed, effect, signal } from '@angular/core';
import { WinnerComponent } from './winner/winner.component';
import { CommonModule } from '@angular/common';
import { AuthComponent } from './auth/auth.component';
import { HomeComponent } from './home/home.component';
import { RoomComponent } from './room/room.component';
import { GameComponent } from './game/game.component';
import { AddQuestionsComponent } from './add-questions/add-questions.component';
import { AuthService } from './services/auth.service';
import { TokenService } from './services/token.service';
import { RoomService } from './services/room.service';

@Component({
  selector: 'app-root',
  imports: [CommonModule,
        AuthComponent,
        HomeComponent,
        RoomComponent,
        GameComponent,
        AddQuestionsComponent,
        WinnerComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
   // --- State Signals ---
    
    isMenuOpen = signal<boolean>(false);
    
    // Game State
    currentQuestionIndex = signal<number>(0);
    totalQuestions = signal<number>(5);
    
    gamePhaseTitle = signal<string>('Waiting to Start...');
    questionDisplay = signal<string>('[Question will appear here]');
    answerDisplay = signal<string>('[Answer is hidden]');

    // --- Computed State (for Navigation/UI) ---
    isNavbarVisible = computed(() => 
        this.roomService.currentPage() !== 'login-page' && this.roomService.currentPage() !== 'register-page'
    );

    pageTitles: { [key: string]: string } = {
        'login-page': 'Login',
        'register-page': 'Register',
        'home-page': 'Home',
        'add-questions-page': 'Add Questions',
        'create-room-page': 'Create Room',
        'join-room-page': 'Join Room',
        'room-lobby-page': 'Room',
        'game-page': 'Game',
        'winner-page': 'Winner',
    };

    navTitle = computed(() => this.pageTitles[this.roomService.currentPage()] || 'App');

    constructor(private auth: AuthService, 
        private tokenService: TokenService,
        public roomService: RoomService) {
        
    }

    ngOnInit(): void {
        if (this.tokenService.getRefreshToken() && this.tokenService.getAccessToken()) {
            this.auth.refresh(this.tokenService.getRefreshToken()!).subscribe({
                next: () => {
                    console.log('Silent token refresh successful after page load.');
                    this.roomService.currentPage.set('home-page');
                },
                error: () => {
                    console.log('Silent token refresh failed, user must log in.');
                    this.roomService.currentPage.set('login-page');
                }
            });
        }
    }

    // --- Navigation and State Management ---
    showPage(pageId: string): void {
        this.roomService.currentPage.set(pageId);
        this.isMenuOpen.set(false);
        this.roomService.clearTimers(); 

    }

    logout(): void {
      this.auth.logout(this.tokenService.getRefreshToken() || '').subscribe({
          next: () => {
              this.tokenService.clear();
              this.showPage('login-page');
          },
          error: (err) => {
              console.error('Logout failed', err);
          }
      });
    }
}
