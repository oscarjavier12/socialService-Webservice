import { Component, OnInit, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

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

  constructor(private router: Router) { }

  ngOnInit(): void {
    this.sincronizar();
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => this.sincronizar());
  }

  // Lee sección y tipo desde la URL actual
  private sincronizar(): void {
    const tree = this.router.parseUrl(this.router.url);
    const segmentos = tree.root.children['primary']?.segments ?? [];
    const seccion = segmentos[segmentos.length - 1]?.path;

    if (seccion === 'instancias' || seccion === 'programas') {
      this.seccionSeleccionada.set(seccion);
    }
    this.tipoSeleccionado.set(tree.queryParams['tipo'] === 'Externo' ? 'Externo' : 'Interno');
  }

  cambiarSeccion(valor: string): void {
    this.router.navigate(['/', valor], { queryParams: { tipo: this.tipoSeleccionado() } });
  }

  cambiarTipo(valor: string): void {
    this.router.navigate(['/', this.seccionSeleccionada()], { queryParams: { tipo: valor } });
  }
}