import { Component, OnInit, signal, computed } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DatabaseService } from '../../servicios/conexiones';

@Component({
  standalone: true,
  selector: 'app-instancias',
  styleUrl: './instancias.css',
  templateUrl: './instancias.html',
})
export class Instancias implements OnInit {
  instanciasInternas = signal<any[]>([]);
  instanciasExternas = signal<any[]>([]);
  tipoActual = signal<string>('Interno');

  // Instancia seleccionada para eliminar (null = modal cerrado)
  instanciaAEliminar = signal<any | null>(null);

  instanciasActuales = computed(() =>
    this.tipoActual() === 'Externo' ? this.instanciasExternas() : this.instanciasInternas()
  );

  titulo = computed(() =>
    this.tipoActual() === 'Externo' ? 'INSTANCIAS EXTERNAS' : 'INSTANCIAS INTERNAS'
  );

  constructor(
    private dbService: DatabaseService,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.tipoActual.set(params['tipo'] || 'Interno');
      this.instanciaAEliminar.set(null); // cierra el modal al cambiar de tipo
    });
    this.obtenerDatos();
  }

  obtenerDatos(): void {
    this.cargar(this.dbService.getInstancias('internas'), (r) => this.instanciasInternas.set(r));
    this.cargar(this.dbService.getInstancias('externas'), (r) => this.instanciasExternas.set(r));
  }

  private cargar(obs: any, asignar: (res: any[]) => void): void {
    obs.subscribe({
      next: (res: any) => asignar(res),
      error: (err: any) => console.error('Error al cargar instancias:', err),
    });
  }

  agregar(): void {
    console.log('Agregar instancia', this.tipoActual());
  }

  editar(instancia: any): void {
    console.log('Editar', instancia);
  }

  // --- Eliminar con modal ---
  eliminar(instancia: any): void {
    this.instanciaAEliminar.set(instancia);
  }

  cancelarEliminar(): void {
    this.instanciaAEliminar.set(null);
  }

  confirmarEliminar(): void {
    const instancia = this.instanciaAEliminar();
    if (!instancia) return;
    console.log('Eliminar', instancia);
    // Aquí llamarías a tu servicio y, al terminar, this.obtenerDatos();
    this.instanciaAEliminar.set(null);
  }
}