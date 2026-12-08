import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DatabaseService } from '../../servicios/conexiones';

@Component({
  standalone: true,
  selector: 'app-instancias',
  styleUrl: './instancias.css',
  templateUrl: './instancias.html',
})
export class Instancias implements OnInit {
  private router = inject(Router);
  instanciasInternas = signal<any[]>([]);
  instanciasExternas = signal<any[]>([]);
  tipoActual = signal<string>('Interno');
  eliminando = signal(false);
  private get origen(): 'internas' | 'externas' {
    return this.tipoActual() === 'Externo' ? 'externas' : 'internas';
  }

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
      this.tipoActual.set(params['tipo'] === 'Externo' ? 'Externo' : 'Interno');
      this.instanciaAEliminar.set(null);
      this.obtenerDatos();
    });
    // en ngOnInit
    interval(20000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.obtenerDatos(true));
    fromEvent(document, 'visibilitychange').pipe(
      filter(() => !document.hidden), takeUntilDestroyed(this.destroyRef)
    ).subscribe(() => this.obtenerDatos(true));
  }

  obtenerDatos(): void {
    if (this.tipoActual() === 'Externo') {
      this.cargar(this.dbService.getInstancias('externas'), (r) => this.instanciasExternas.set(r));
    } else {
      this.cargar(this.dbService.getInstancias('internas'), (r) => this.instanciasInternas.set(r));
    }
  }

  private cargar(obs: any, asignar: (res: any[]) => void): void {
    obs.subscribe({
      next: (res: any) => asignar(res),
      error: (err: any) => console.error('Error al cargar instancias:', err),
    });
  }

  agregar() {
    this.router.navigate(['/agregar-instancias', this.tipoActual() === 'Externo' ? 'externas' : 'internas']);
  }

  idDe(i: any): string {
    const id = i?._id ?? i?.id;
    return typeof id === 'object' && id !== null ? id.$oid : id;
  }

  editar(instancia: any): void {
    this.router.navigate(['/editar-instancias', this.origen, this.idDe(instancia)]);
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

    const origen = this.tipoActual() === 'Externo' ? 'externas' : 'internas';
    this.dbService.eliminarInstancia(origen, instancia._id).subscribe({
      next: () => { this.instanciaAEliminar.set(null); this.obtenerDatos(); },
      error: (err) => { console.error('Error al eliminar:', err); this.instanciaAEliminar.set(null); },
    });
  }

}