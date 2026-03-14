/**
 * JWT Token storage service.
 *
 * Best-practice approach:
 *  - Access token is kept **in memory** (a private class field) to protect it
 *    from XSS attacks that can read localStorage / sessionStorage.
 *  - The server should issue the refresh token as an **httpOnly cookie** so
 *    JavaScript can never read it at all.
 *  - If you need the access token to survive a hard page-reload, set
 *    `rememberMe = true` when calling login(); the token is then written to
 *    localStorage as well.  Be aware that this trades XSS protection for
 *    persistence convenience – evaluate the risk for your app.
 */
import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse, User } from '../models/user.model';

const TOKEN_KEY = 'access_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private _token: string | null = null;

  readonly currentUser = signal<User | null>(null);

  constructor(
    private readonly http: HttpClient,
    private readonly router: Router,
  ) {
    // Restore a previously persisted token on startup (rememberMe path).
    const stored = localStorage.getItem(TOKEN_KEY);
    if (stored) {
      this._token = stored;
    }
  }

  login(credentials: LoginRequest, rememberMe = false): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, credentials)
      .pipe(
        tap((response) => {
          this.storeToken(response.token, rememberMe);
          this.currentUser.set(response.user);
        }),
      );
  }

  logout(): void {
    this._token = null;
    this.currentUser.set(null);
    localStorage.removeItem(TOKEN_KEY);
    this.router.navigate(['/auth/login']);
  }

  getToken(): string | null {
    return this._token;
  }

  isLoggedIn(): boolean {
    return !!this._token;
  }

  private storeToken(token: string, persist: boolean): void {
    this._token = token;
    if (persist) {
      localStorage.setItem(TOKEN_KEY, token);
    }
  }
}
