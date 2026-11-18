import { Component } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './dashboard-layout.html',
  styleUrl: './dashboard-layout.css',
})
export class DashboardLayout {
  // Variables para almacenar las selecciones actuales
  public seccionSeleccionada: string = 'programas'; // 'programas' o 'instancias'
  public tipoSeleccionado: string = 'Interno';       // 'Interno' o 'Externo'

  constructor(private router: Router) { }

  // Se ejecuta cuando cambia el selector de Programa / Instancia
  public cambiarSeccion(valor: string) {
    this.seccionSeleccionada = valor; // 'programas' o 'instancias'
    this.navegar();
  }

  // Se ejecuta cuando cambia el selector de Interno / Externo
  public cambiarTipo(valor: string) {
    this.tipoSeleccionado = valor; // 'Interno' o 'Externo'
    this.navegar();
  }

  // Método que realiza la navegación y manda el parámetro por URL
  private navegar() {
    this.router.navigate([`/${this.seccionSeleccionada}`], {
      queryParams: { tipo: this.tipoSeleccionado }
    });
  }
}