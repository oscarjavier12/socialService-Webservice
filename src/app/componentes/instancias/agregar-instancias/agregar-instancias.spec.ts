import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { AgregarInstancias } from './agregar-instancias';

describe('AgregarInstancias', () => {
  let component: AgregarInstancias;
  let fixture: ComponentFixture<AgregarInstancias>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AgregarInstancias],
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

    fixture = TestBed.createComponent(AgregarInstancias);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
