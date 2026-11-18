import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Instancias } from './instancias';

describe('Instancias', () => {
  let component: Instancias;
  let fixture: ComponentFixture<Instancias>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Instancias],
    }).compileComponents();

    fixture = TestBed.createComponent(Instancias);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
