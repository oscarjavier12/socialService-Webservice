import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface LoginResponse {
  token: string;
  rol?: string;
  role?: string;
  usuario?: { rol?: string; role?: string };
  user?: { rol?: string; role?: string };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private esBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private baseUrl = 'https://api.mireparto.online/';
  private clave = 'token';
  private claveRol = 'rol';

  login(correo: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.baseUrl}auth/login`, { correo, password })
      .pipe(tap((r) => {
        if (!this.esBrowser) return;
        sessionStorage.setItem(this.clave, r.token);
        const rolRespuesta = this.extraerRolRespuesta(r);
        if (rolRespuesta) {
          sessionStorage.setItem(this.claveRol, rolRespuesta);
        } else {
          sessionStorage.removeItem(this.claveRol);
        }
      }));
  }

  logout(): void {
    if (!this.esBrowser) return;
    sessionStorage.removeItem(this.clave);
    sessionStorage.removeItem(this.claveRol);
  }

  get token(): string | null {
    return this.esBrowser ? sessionStorage.getItem(this.clave) : null;
  }

  get rol(): string | null {
    const payload = this.leerPayload();
    const rolToken = payload?.['rol'] ?? payload?.['role'];
    if (typeof rolToken === 'string' && rolToken.trim()) {
      return rolToken.trim();
    }
    return this.esBrowser ? sessionStorage.getItem(this.claveRol) : null;
  }

  rutaPorRol(): string {
    const r = (this.rol ?? '').trim().toLowerCase();
    // admin -> panel de gestión; usuario (o cualquier otro rol) -> catálogo
    return r === 'admin' ? '/programas' : '/catalogo';
  }

  // Hay token y no ha expirado
  estaLogueado(): boolean {
    const payload = this.leerPayload();
    return !!payload && typeof payload['exp'] === 'number' && payload['exp'] * 1000 > Date.now();
  }

  private extraerRolRespuesta(r: LoginResponse): string | null {
    const rol = r.rol ?? r.role ?? r.usuario?.rol ?? r.usuario?.role ?? r.user?.rol ?? r.user?.role;
    return typeof rol === 'string' && rol.trim() ? rol.trim() : null;
  }

  private leerPayload(t: string | null = this.token): Record<string, unknown> | null {
    if (!t) return null;
    try {
      const parte = t.split('.')[1];
      if (!parte) return null;
      const base64 = parte.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      return JSON.parse(atob(padded));
    } catch {
      return null;
    }
  }
}