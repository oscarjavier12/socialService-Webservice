import { Component, OnInit, signal, computed } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DatabaseService } from '../../servicios/conexiones';

@Component({
  standalone: true,
  selector: 'app-programas',
  styleUrl: './programas.css',
  templateUrl: './programas.html',
})
export class Programas implements OnInit {
  programasInternos = signal<any[]>([]);
  programasExternos = signal<any[]>([]);
  tipoActual = signal<string>('Interno');

  // Programa seleccionado para eliminar (null = modal cerrado)
  programaAEliminar = signal<any | null>(null);

  programasActuales = computed(() =>
    this.tipoActual() === 'Externo' ? this.programasExternos() : this.programasInternos()
  );

  titulo = computed(() =>
    this.tipoActual() === 'Externo' ? 'PROGRAMAS EXTERNOS' : 'PROGRAMAS INTERNOS'
  );

  constructor(
    private dbService: DatabaseService,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.tipoActual.set(params['tipo'] || 'Interno');
      this.programaAEliminar.set(null); // cierra el modal al cambiar de tipo
    });
    this.obtenerDatos();
  }

  obtenerDatos(): void {
    this.cargar(this.dbService.getProgramas('internas'), (r) => this.programasInternos.set(r));
    this.cargar(this.dbService.getProgramas('externas'), (r) => this.programasExternos.set(r));
  }

  private cargar(obs: any, asignar: (res: any[]) => void): void {
    obs.subscribe({
      next: (res: any) => asignar(res),
      error: (err: any) => console.error('Error al cargar programas:', err),
    });
  }

  // La carrera puede venir como texto, arreglo o null
  formatCarreras(c: any): string {
    if (!c) return '—';
    return Array.isArray(c) ? c.join('  ') : c;
  }

  agregar(): void {
    console.log('Agregar programa', this.tipoActual());
  }

  editar(programa: any): void {
    console.log('Editar', programa);
  }

  verPdf(programa: any): void {
    console.log('Ver PDF', programa);
  }

  // --- Eliminar con modal ---
  eliminar(programa: any): void {
    this.programaAEliminar.set(programa);
  }

  cancelarEliminar(): void {
    this.programaAEliminar.set(null);
  }

  confirmarEliminar(): void {
    const programa = this.programaAEliminar();
    if (!programa) return;
    console.log('Eliminar', programa);
    // Aquí llamarías a tu servicio y, al terminar, this.obtenerDatos();
    this.programaAEliminar.set(null);
  }
}