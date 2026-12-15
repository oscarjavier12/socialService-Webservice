import { Component, DestroyRef, OnInit, PLATFORM_ID, signal, computed, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, fromEvent, interval } from 'rxjs';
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
  private destroyRef = inject(DestroyRef);
  private esBrowser = isPlatformBrowser(inject(PLATFORM_ID));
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
    this.route.queryParams
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        this.tipoActual.set(params['tipo'] === 'Externo' ? 'Externo' : 'Interno');
        this.instanciaAEliminar.set(null);
        this.obtenerDatos();
      });

    this.iniciarRefrescoAutomatico();
  }

  obtenerDatos(forzar = false): void {
    if (this.tipoActual() === 'Externo') {
      this.cargar(this.dbService.getInstancias('externas', forzar), (r) => this.instanciasExternas.set(r));
    } else {
      this.cargar(this.dbService.getInstancias('internas', forzar), (r) => this.instanciasInternas.set(r));
    }
  }

  private cargar(obs: any, asignar: (res: any[]) => void): void {
    obs.subscribe({
      next: (res: any) => asignar(res),
      error: (err: any) => console.error('Error al cargar instancias:', err),
    });
  }

  // Refresca cada 20 s y al volver a la pestaña, para ver lo que agregan otros
  private iniciarRefrescoAutomatico(): void {
    if (!this.esBrowser) return; // no durante SSR / prerender
    interval(20000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!document.hidden && !this.instanciaAEliminar()) this.obtenerDatos(true);
      });
    fromEvent(document, 'visibilitychange')
      .pipe(filter(() => !document.hidden), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.obtenerDatos(true));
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
    if (!instancia || this.eliminando()) return;

    this.eliminando.set(true);
    this.dbService.eliminarInstancia(this.origen, this.idDe(instancia)).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.instanciaAEliminar.set(null);
        this.obtenerDatos();
      },
      error: (err) => {
        console.error('Error al eliminar:', err);
        this.eliminando.set(false);
        this.instanciaAEliminar.set(null);
      },
    });
  }

}