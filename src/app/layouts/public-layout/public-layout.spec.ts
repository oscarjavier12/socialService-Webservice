import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { PublicLayout } from './public-layout';
import { AuthService } from '../../servicios/auth';

describe('PublicLayout', () => {
  let component: PublicLayout;
  let fixture: ComponentFixture<PublicLayout>;
  let estaLogueado = false;
  let logoutSpy: ReturnType<typeof vi.fn>;
  let router: Router;

  beforeEach(async () => {
    estaLogueado = false;
    logoutSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [PublicLayout],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            estaLogueado: () => estaLogueado,
            logout: logoutSpy,
          },
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(PublicLayout);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('oculta el botón de salir cuando no hay sesión', () => {
    const btn = fixture.nativeElement.querySelector('.btn-salir');
    expect(btn).toBeNull();
  });

  it('muestra el botón de salir cuando hay sesión y cierra sesión al hacer clic', async () => {
    estaLogueado = true;
    component.ngOnInit();
    await fixture.whenStable();

    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const btn: HTMLButtonElement | null = fixture.nativeElement.querySelector('.btn-salir');
    expect(btn).not.toBeNull();

    btn!.click();

    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});
