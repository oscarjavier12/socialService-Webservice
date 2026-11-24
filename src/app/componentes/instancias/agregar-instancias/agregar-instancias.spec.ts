import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AgregarInstancias } from './agregar-instancias';

describe('AgregarInstancias', () => {
  let component: AgregarInstancias;
  let fixture: ComponentFixture<AgregarInstancias>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AgregarInstancias],
    }).compileComponents();

    fixture = TestBed.createComponent(AgregarInstancias);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
