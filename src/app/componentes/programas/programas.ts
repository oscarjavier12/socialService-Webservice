import { Component, DestroyRef, OnInit, PLATFORM_ID, signal, computed, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, fromEvent, interval } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { DatabaseService } from '../../servicios/conexiones';
import { TextoFormato } from '../../utils/texto-formato';

@Component({
  standalone: true,
  imports: [TextoFormato],
  selector: 'app-programas',
  styleUrl: './programas.css',
  templateUrl: './programas.html',
})
export class Programas implements OnInit {
  private router = inject(Router);
  private dbService = inject(DatabaseService);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);
  private esBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  programasInternos = signal<any[]>([]);
  programasExternos = signal<any[]>([]);
  tipoActual = signal<string>('Interno');
  programaAEliminar = signal<any | null>(null);
  eliminando = signal(false);

  programasActuales = computed(() =>
    this.tipoActual() === 'Externo' ? this.programasExternos() : this.programasInternos()
  );
  titulo = computed(() =>
    this.tipoActual() === 'Externo' ? 'PROGRAMAS EXTERNOS' : 'PROGRAMAS INTERNOS'
  );

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.tipoActual.set(params['tipo'] === 'Externo' ? 'Externo' : 'Interno');
      this.programaAEliminar.set(null); // cierra el modal al cambiar de tipo
      this.obtenerDatos();
    });

    // Precarga: cuando abras "Agregar nuevo", las instancias ya estarán en caché
    this.dbService.getInstancias('internas').subscribe({ error: () => { } });
    this.dbService.getInstancias('externas').subscribe({ error: () => { } });

    this.iniciarRefrescoAutomatico();
  }

  private get origen(): 'internas' | 'externas' {
    return this.tipoActual() === 'Externo' ? 'externas' : 'internas';
  }

  obtenerDatos(forzar = false): void {
    this.dbService.getProgramas(this.origen, forzar).subscribe({
      next: (res) => {
        if (this.origen === 'externas') this.programasExternos.set(res);
        else this.programasInternos.set(res);
      },
      error: (err) => console.error('Error al cargar programas:', err),
    });
  }

  // El _id puede llegar como texto, como { $oid } o como "id"
  idDe(p: any): string {
    const id = p?._id ?? p?.id;
    return typeof id === 'object' && id !== null ? id.$oid : id;
  }

  // La carrera puede venir como texto, arreglo o null
  formatCarreras(c: any): string {
    if (!c) return '—';
    return Array.isArray(c) ? c.join(', ') : c;
  }

  // Refresca cada 20 s y al volver a la pestaña, para ver lo que agregan otros
  private iniciarRefrescoAutomatico(): void {
    if (!this.esBrowser) return; // no durante SSR / prerender
    interval(20000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!document.hidden && !this.eliminando()) this.obtenerDatos(true);
      });
    fromEvent(document, 'visibilitychange')
      .pipe(filter(() => !document.hidden), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.obtenerDatos(true));
  }

  agregar(): void {
    this.router.navigate(['/agregar-programas', this.origen]);
  }

  editar(programa: any): void {
    this.router.navigate(['/editar-programas', this.origen, this.idDe(programa)]);
  }

  verPdf(programa: any): void {
    if (!programa.tiene_pdf) return;

    // Se abre la pestaña de inmediato para que el navegador no la bloquee como popup
    const ventana = window.open('', '_blank');
    this.dbService.descargarPdf(this.origen, this.idDe(programa)).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        if (ventana) ventana.location.href = url;
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      error: () => {
        ventana?.close();
        alert('No se pudo abrir el PDF');
      }
    });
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
    if (!programa || this.eliminando()) return;

    this.eliminando.set(true);
    this.dbService.eliminarPrograma(this.origen, this.idDe(programa)).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.programaAEliminar.set(null);
        this.obtenerDatos(); // el caché ya se invalidó en el servicio
      },
      error: (err) => {
        console.error('Error al eliminar el programa:', err);
        this.eliminando.set(false);
        this.programaAEliminar.set(null);
      },
    });
  }
  // "15/06/2027" -> Date (a las 00:00). Devuelve null si el formato no es válido
  private parseFecha(texto: string | null | undefined): Date | null {
    if (!texto) return null;
    const [d, m, a] = texto.split('/').map(Number);
    if (!d || !m || !a) return null;
    return new Date(a, m - 1, d);
  }


  // Vencido = la fecha de término ya pasó (el mismo día de término todavía no cuenta)
  esVencido(p: any): boolean {
    const termino = this.parseFecha(p?.fecha_termino);
    if (!termino) return false;
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    return termino < hoy;
  }
}