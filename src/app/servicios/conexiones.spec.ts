import { TestBed } from '@angular/core/testing';
import { DatabaseService } from './conexiones';
import { provideHttpClientTesting } from '@angular/common/http/testing';


describe('Conexiones', () => {
  let service: DatabaseService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClientTesting()],
    });
    service = TestBed.inject(DatabaseService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
