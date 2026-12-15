import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../servicios/auth';

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './dashboard-layout.html',
  styleUrl: './dashboard-layout.css',
})
export class DashboardLayout implements OnInit {
  seccionSeleccionada = signal<string>('programas');
  tipoSeleccionado = signal<string>('Interno');
  mostrarFiltros = signal<boolean>(true);
  private auth = inject(AuthService);
  private destroyRef = inject(DestroyRef);
  salir(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
  constructor(private router: Router) { }

  ngOnInit(): void {
    this.sincronizar();
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => this.sincronizar());
  }

  private sincronizar(): void {
    const tree = this.router.parseUrl(this.router.url);
    const segmentos = tree.root.children['primary']?.segments ?? [];
    const primero = segmentos[0]?.path ?? '';

    // Oculta la barra en las pantallas de "agregar-..." y "editar-..."
    this.mostrarFiltros.set(!primero.startsWith('agregar-') && !primero.startsWith('editar-'));
    // Solo sincroniza sección/tipo cuando la barra es visible
    // (en /agregar-programas/internas el último segmento es "internas", no una sección)
    if (this.mostrarFiltros()) {
      const seccion = segmentos[segmentos.length - 1]?.path;
      if (seccion === 'instancias' || seccion === 'programas') {
        this.seccionSeleccionada.set(seccion);
      }
      this.tipoSeleccionado.set(tree.queryParams['tipo'] === 'Externo' ? 'Externo' : 'Interno');
    }
  }

  cambiarSeccion(valor: string): void {
    this.router.navigate(['/', valor], { queryParams: { tipo: this.tipoSeleccionado() } });
  }

  cambiarTipo(valor: string): void {
    this.router.navigate(['/', this.seccionSeleccionada()], { queryParams: { tipo: valor } });
  }
}