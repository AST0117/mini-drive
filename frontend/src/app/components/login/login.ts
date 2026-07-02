import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f0f2f5">
      <div style="background:white;padding:40px;border-radius:12px;width:360px;box-shadow:0 2px 16px rgba(0,0,0,0.08)">
        <h1 style="margin:0 0 8px;font-size:24px">📦 Mini Drive</h1>
        <p style="margin:0 0 24px;color:#666">Sign in to your account</p>

        <div *ngIf="error" style="background:#fff0f0;color:#cc0000;padding:10px;border-radius:6px;margin-bottom:16px">
          {{ error }}
        </div>

        <label style="display:block;margin-bottom:4px;font-size:14px;font-weight:500">Email</label>
        <input [(ngModel)]="email" type="email" placeholder="you@example.com"
          style="width:100%;padding:10px;border:1px solid #ddd;border-radius:6px;margin-bottom:16px;box-sizing:border-box;font-size:14px">

        <label style="display:block;margin-bottom:4px;font-size:14px;font-weight:500">Password</label>
        <input [(ngModel)]="password" type="password" placeholder="••••••••"
          style="width:100%;padding:10px;border:1px solid #ddd;border-radius:6px;margin-bottom:24px;box-sizing:border-box;font-size:14px">

        <button (click)="login()" [disabled]="loading"
          style="width:100%;padding:12px;background:#4f46e5;color:white;border:none;border-radius:6px;font-size:15px;cursor:pointer;font-weight:500">
          {{ loading ? 'Signing in...' : 'Sign in' }}
        </button>

        <p style="text-align:center;margin-top:16px;font-size:14px;color:#666">
          No account? <a routerLink="/register" style="color:#4f46e5">Create one</a>
        </p>
      </div>
    </div>
  `
})
export class LoginComponent {
  email = '';
  password = '';
  loading = false;
  error = '';

  constructor(private auth: AuthService, private router: Router) {}

  login() {
    this.loading = true;
    this.error = '';
    this.auth.login(this.email, this.password).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (e) => {
        this.loading = false;
        this.error = e.error?.detail || 'Login failed';
      }
    });
  }
}
