import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private esBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private baseUrl = 'https://api.mireparto.online/';
  private clave = 'token';

  login(correo: string, password: string): Observable<{ token: string }> {
    return this.http
      .post<{ token: string }>(`${this.baseUrl}auth/login`, { correo, password })
      .pipe(tap((r) => {
        if (this.esBrowser) sessionStorage.setItem(this.clave, r.token);
      }));
  }

  logout(): void {
    if (this.esBrowser) sessionStorage.removeItem(this.clave);
  }

  get token(): string | null {
    return this.esBrowser ? sessionStorage.getItem(this.clave) : null;
  }

  // Hay token y no ha expirado
  estaLogueado(): boolean {
    const t = this.token;
    if (!t) return false;
    try {
      const payload = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return payload.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }
}
