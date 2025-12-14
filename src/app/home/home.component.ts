import { ChangeDetectionStrategy, Component, EventEmitter, inject, OnInit, Output } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { User } from '../interfaces/User';

@Component({
  selector: 'app-home',
  imports: [],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HomeComponent implements OnInit{
    @Output() navigatePage = new EventEmitter<string>();
    public authService = inject(AuthService);

    user: User={
      name:'',
      username: ''
    }

  
    ngOnInit(): void {
        this.user = this.authService.getUsername();
    }
}
