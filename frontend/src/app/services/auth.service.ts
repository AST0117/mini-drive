import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

const API = 'https://verbose-happiness-x5xq6g655pqjc9qgp-8000.app.github.dev';

@Injectable({ providedIn: 'root' })
export class AuthService {
  constructor(private http: HttpClient, private router: Router) {}

  register(email: string, fullName: string, password: string): Observable<any> {
    return this.http.post(`${API}/auth/register`, {
      email, full_name: fullName, password
    });
  }

  login(email: string, password: string): Observable<any> {
    const body = new URLSearchParams();
    body.set('username', email);
    body.set('password', password);
    return this.http.post<any>(`${API}/auth/login`, body.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    }).pipe(
      tap(res => {
        console.log('Login response:', res);
        if (res && res.access_token) {
          localStorage.setItem('token', res.access_token);
          console.log('Token saved:', localStorage.getItem('token')?.substring(0, 20) + '...');
        } else {
          console.error('No access_token in response!', res);
        }
      })
    );
  }

  logout() {
    localStorage.removeItem('token');
    this.router.navigate(['/login']);
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('token');
  }
}
