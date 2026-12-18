import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { routes } from './app.routes';
import { AuthService } from './servicios/auth';

describe('App Routes', () => {
  let router: Router;
  let estaLogueado = false;

  beforeEach(async () => {
    estaLogueado = false;
    await TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            estaLogueado: () => estaLogueado,
          },
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
  });

  it('redirecciona / hacia /login', async () => {
    await router.navigateByUrl('/');
    expect(router.url).toBe('/login');
  });

  it('redirecciona /catalogo a /login con returnUrl cuando no hay sesión', async () => {
    estaLogueado = false;
    await router.navigateByUrl('/catalogo');
    expect(router.url).toBe('/login?returnUrl=%2Fcatalogo');
  });

  it('permite acceder a /catalogo cuando hay sesión activa', async () => {
    estaLogueado = true;
    await router.navigateByUrl('/catalogo');
    expect(router.url).toBe('/catalogo');
  });

  it('permite acceder a /verificar/:codigo sin iniciar sesión', async () => {
    estaLogueado = false;
    await router.navigateByUrl('/verificar/TEST123');
    expect(router.url).toBe('/verificar/TEST123');
  });

  it('redirecciona rutas desconocidas hacia /login', async () => {
    await router.navigateByUrl('/ruta-inexistente');
    expect(router.url).toBe('/login');
  });
});

