import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DatabaseService } from '../../servicios/conexiones';

@Component({
  selector: 'app-catalogo',
  standalone: true,
  imports: [CommonModule],
  styleUrl: './catalogo.css',
  templateUrl: './catalogo.html',
})
export class Catalogo implements OnInit {
  instanciasInternas: any[] = [];
  instanciasExternas: any[] = [];
  programasInternas: any[] = [];
  programasExternas: any[] = [];

  instanciasFiltradas: any[] = [];

  programas: any[] = [];           // programas del tipo elegido (Interno/Externo)
  programasFiltrados: any[] = [];
  programasMuestra: any[] = [];  // programas de la instancia elegida
  instancia: any = null;
  programaActivo = 0;

  tipoSeleccionado = 'Interno';
  tiposDisponibles: string[] = [];
  tipoAlerta: 'warning' | 'success' | 'danger' = 'warning';
  mensajeError: string = '';


  constructor(private dbService: DatabaseService) { }

  ngOnInit(): void {
    this.obtenerDatos();
  }

  obtenerDatos() {
    this.cargar(this.dbService.getInstancias('internas'), (r) => (this.instanciasInternas = r));
    this.cargar(this.dbService.getInstancias('externas'), (r) => (this.instanciasExternas = r));
    this.cargar(this.dbService.getProgramas('internas'), (r) => (this.programasInternas = r));
    this.cargar(this.dbService.getProgramas('externas'), (r) => (this.programasExternas = r));
  }

  // Evita repetir los 4 subscribe iguales
  private cargar(obs: any, asignar: (res: any[]) => void) {
    obs.subscribe({
      next: (res: any) => {
        asignar(res);
        this.actualizarVista(); // se recalcula cada vez que llega algo
      },
      error: (err: any) => {
        this.tipoAlerta = 'danger';
        this.mensajeError = err.message || 'Error crítico en el clúster de base de datos.';
      },
    });
  }

  cambiarTipo(tipo: string) {
    this.tipoSeleccionado = tipo;
    this.actualizarVista();
  }

  // Elige las listas según el tipo y selecciona la primera instancia
  private actualizarVista() {
    const interno = this.tipoSeleccionado === 'Interno';
    const instancias = interno ? this.instanciasInternas : this.instanciasExternas;

    this.instanciasFiltradas = [...instancias].sort((a, b) =>
      String(a.nombre).localeCompare(String(b.nombre), 'es', { sensitivity: 'base' })
    );

    this.programas = interno ? this.programasInternas : this.programasExternas;
    this.seleccionarInstancia(this.instanciasFiltradas[0]?.nombre ?? '');
  }

  // El <option> manda i.nombre, así que se busca por nombre (no por id)
  seleccionarInstancia(nombre: string) {

    this.instancia = this.instanciasFiltradas.find((i) => String(i.nombre) === String(nombre)) ?? null;

    this.programasFiltrados = this.instancia
      ? this.programas.filter((p) => String(p.instancia) === String(this.instancia.nombre))
      : [];
    this.tiposDisponibles = [...new Set(this.programasFiltrados.map(p => p.tipo_actividad))];
    this.seleccionarActividad(this.tiposDisponibles[0] ?? '');
    this.programaActivo = 0;

  }
  seleccionarActividad(tipo: string) {
    const fechaActual = new Date();
    let unDiaEnMilisegundos = 24 * 60 * 60 * 1000;

    let programasporFecha = this.programasFiltrados.filter((p) => {
      let fechaFin = new Date(p.fecha_final ? p.fecha_final : fechaActual);
      // Sumamos un día usando milisegundos para evitar problemas con cambios de mes/año
      let fechaConUnDiaMas = new Date(fechaFin.getTime() + unDiaEnMilisegundos);

      return fechaConUnDiaMas >= fechaActual;
    });

    this.programasMuestra = programasporFecha.filter((p) => p.tipo_actividad === tipo);
  }



}