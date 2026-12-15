import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../servicios/auth';

@Component({
  imports: [RouterOutlet],
  selector: 'app-public-layout',
  styleUrl: './public-layout.css',
  templateUrl: './public-layout.html',
})
export class PublicLayout implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  estaLogueado = signal<boolean>(false);

  ngOnInit(): void {
    this.estaLogueado.set(this.auth.estaLogueado());
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => this.estaLogueado.set(this.auth.estaLogueado()));
  }

  salir(): void {
    this.auth.logout();
    this.estaLogueado.set(false);
    this.router.navigate(['/login']);
  }
}
