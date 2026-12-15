import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { Verificar } from './verificar';

describe('Verificar', () => {
  let component: Verificar;
  let fixture: ComponentFixture<Verificar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Verificar],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ codigo: 'ABC123' })) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Verificar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
