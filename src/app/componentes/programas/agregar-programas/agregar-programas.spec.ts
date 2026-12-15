import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { AgregarProgramas } from './agregar-programas';

describe('AgregarProgramas', () => {
  let component: AgregarProgramas;
  let fixture: ComponentFixture<AgregarProgramas>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AgregarProgramas],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ origen: 'internas' }) } },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AgregarProgramas);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
