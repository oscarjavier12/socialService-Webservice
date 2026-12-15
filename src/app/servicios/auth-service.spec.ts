import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth';

function crearJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.firma`;
}

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('manda a /programas cuando el rol en el token es admin', () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;

    sessionStorage.setItem('token', crearJwt({ exp, rol: 'admin' }));
    expect(service.rutaPorRol()).toBe('/programas');

    sessionStorage.setItem('token', crearJwt({ exp, role: 'Admin' }));
    expect(service.rutaPorRol()).toBe('/programas');
  });

  it('manda a /catalogo cuando el rol es usuario, distinto o no viene', () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;

    sessionStorage.setItem('token', crearJwt({ exp, rol: 'usuario' }));
    expect(service.rutaPorRol()).toBe('/catalogo');

    sessionStorage.setItem('token', crearJwt({ exp, rol: 'coordinador' }));
    expect(service.rutaPorRol()).toBe('/catalogo');

    sessionStorage.setItem('token', crearJwt({ exp }));
    expect(service.rutaPorRol()).toBe('/catalogo');
  });

  it('guarda y limpia el rol si viene en la respuesta del login', () => {
    const token = crearJwt({ exp: Math.floor(Date.now() / 1000) + 3600 });

    service.login('user@itvo.mx', '1234').subscribe();
    const req = httpMock.expectOne('https://api.mireparto.online/auth/login');
    req.flush({ token, rol: 'usuario' });

    expect(service.rol).toBe('usuario');
    expect(service.rutaPorRol()).toBe('/catalogo');

    service.logout();
    expect(service.token).toBeNull();
    expect(service.rol).toBeNull();
  });
});