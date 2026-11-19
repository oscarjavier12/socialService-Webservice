import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AgregarProgramas } from './agregar-programas';

describe('AgregarProgramas', () => {
  let component: AgregarProgramas;
  let fixture: ComponentFixture<AgregarProgramas>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AgregarProgramas],
    }).compileComponents();

    fixture = TestBed.createComponent(AgregarProgramas);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
