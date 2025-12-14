import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { AbstractControl, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';

@Component({
  selector: 'app-auth',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthComponent {
  @Input({ required: true }) view!: string;
  @Output() navigatePage = new EventEmitter<string>();

  loginform: FormGroup;
  registerform: FormGroup;

  // UI state
  isSubmitting = false;
  loginError: string | null = null;
  registerError: string | null = null;
  registerSuccess: string | null = null;

  constructor(private auth: AuthService, private fb: FormBuilder) {
    this.loginform = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });

    this.registerform = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      username: ['', [Validators.required, Validators.minLength(3)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: AuthComponent.passwordsMatchValidator });
  }

  static passwordsMatchValidator(control: AbstractControl): ValidationErrors | null {
    const pw = control.get('password')?.value;
    const cpw = control.get('confirmPassword')?.value;
    return pw && cpw && pw !== cpw ? { passwordMismatch: true } : null;
  }

  // convenience getters for template (indexable)
  get loginControls(): { [key: string]: AbstractControl } { return this.loginform.controls as { [key: string]: AbstractControl }; }
  get registerControls(): { [key: string]: AbstractControl } { return this.registerform.controls as { [key: string]: AbstractControl }; }

  onLogin(): void {
    this.loginError = null;
    if (this.loginform.invalid) {
      this.loginform.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const { username, password } = this.loginform.value;

    this.auth.login(username, password).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.loginError = null;
        this.navigatePage.emit('home-page');
      },
      error: (err) => {
        this.isSubmitting = false;
        // prefer server-provided message, fallback to 'Invalid credentials'
        const serverMsg = err?.error?.message || err?.message;
        this.loginError = serverMsg ? serverMsg : 'Invalid credentials.';
        // keep form touched so errors show
        this.loginform.markAllAsTouched();
      }
    });
  }

  onRegister(): void {
    this.registerError = null;
    this.registerSuccess = null;

    if (this.registerform.invalid) {
      this.registerform.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const { name, username, password } = this.registerform.value;

    this.auth.register(name, username, password).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.registerError = null;
        this.registerSuccess = 'Registration successful. Redirecting to login...';

        // show message briefly and redirect to login page
        setTimeout(() => {
          this.registerSuccess = null;
          this.navigatePage.emit('login-page');
        }, 700);
      },
      error: (err) => {
        this.isSubmitting = false;
        const serverMsg = err?.error?.message || err?.message;
        this.registerError = serverMsg ? serverMsg : 'Registration failed. Please try again.';
        this.registerform.markAllAsTouched();
      }
    });
  }
}
