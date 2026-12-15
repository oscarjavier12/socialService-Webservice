import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Login } from './login';

function crearJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.firma`;
}

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let router: Router;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([
          { path: 'catalogo', component: Login },
          { path: 'programas', component: Login },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    httpMock = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('redirige a /catalogo tras login cuando el rol es admin o usuario', () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const navSpy = vi.spyOn(router, 'navigateByUrl');

    component.form.setValue({ correo: 'admin@itvo.mx', password: 'secret' });
    component.entrar();

    const req = httpMock.expectOne('https://api.mireparto.online/auth/login');
    req.flush({ token: crearJwt({ exp, rol: 'admin' }) });

    expect(navSpy).toHaveBeenCalledWith('/catalogo');
  });

  it('redirige a /programas tras login cuando el rol es distinto de admin y usuario', () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const navSpy = vi.spyOn(router, 'navigateByUrl');

    component.form.setValue({ correo: 'otro@itvo.mx', password: 'secret' });
    component.entrar();

    const req = httpMock.expectOne('https://api.mireparto.online/auth/login');
    req.flush({ token: crearJwt({ exp, rol: 'departamento' }) });

    expect(navSpy).toHaveBeenCalledWith('/programas');
  });
});
