import { Component, DestroyRef, ElementRef, HostListener, OnInit, PLATFORM_ID, signal, computed, inject, viewChild } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, filter, fromEvent, interval } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { DatabaseService } from '../../servicios/conexiones';
import { TextoFormato } from '../../utils/texto-formato';
import { cargarPdfJs } from '../../utils/pdf-visor';

interface PdfModalEstado {
  titulo: string;
  archivo: string;
  cargando: boolean;
  error: string;
  paginas: number;
  url: string | null;
}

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
  private pdfContenedor = viewChild<ElementRef<HTMLDivElement>>('pdfContenedor');

  programasInternos = signal<any[]>([]);
  programasExternos = signal<any[]>([]);
  tipoActual = signal<string>('Interno');
  programaAEliminar = signal<any | null>(null);
  eliminando = signal(false);
  pdfModal = signal<PdfModalEstado | null>(null);

  private pdfSub: Subscription | null = null;
  private pdfDoc: PDFDocumentProxy | null = null;
  private pdfTareas: RenderTask[] = [];
  private pdfTurno = 0;

  programasActuales = computed(() =>
    this.tipoActual() === 'Externo' ? this.programasExternos() : this.programasInternos()
  );
  titulo = computed(() =>
    this.tipoActual() === 'Externo' ? 'PROGRAMAS EXTERNOS' : 'PROGRAMAS INTERNOS'
  );

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.limpiarPdf());

    this.route.queryParams
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        this.tipoActual.set(params['tipo'] === 'Externo' ? 'Externo' : 'Interno');
        this.programaAEliminar.set(null); // cierra el modal al cambiar de tipo
        this.cerrarPdf();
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
        if (!document.hidden && !this.eliminando() && !this.programaAEliminar() && !this.pdfModal()) {
          this.obtenerDatos(true);
        }
      });
    fromEvent(document, 'visibilitychange')
      .pipe(
        filter(() => !document.hidden && !this.pdfModal()),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => this.obtenerDatos(true));
  }

  agregar(): void {
    this.router.navigate(['/agregar-programas', this.origen]);
  }

  editar(programa: any): void {
    this.router.navigate(['/editar-programas', this.origen, this.idDe(programa)]);
  }

  verPdf(programa: any): void {
    if (!programa.tiene_pdf || !this.esBrowser) return;

    this.limpiarPdf();
    const turno = this.pdfTurno;
    const clave = (programa.clave ?? 'programa').toString().trim() || 'programa';

    this.pdfModal.set({
      titulo: `PDF — ${clave}`,
      archivo: `${clave}.pdf`,
      cargando: true,
      error: '',
      paginas: 0,
      url: null,
    });

    this.pdfSub = this.dbService.descargarPdf(this.origen, this.idDe(programa)).subscribe({
      next: (blob) => {
        if (turno !== this.pdfTurno) return;
        const url = URL.createObjectURL(blob);
        this.pdfModal.update((m) => (m ? { ...m, url } : m));
        void this.renderizarPdf(blob, turno);
      },
      error: (err) => {
        if (turno !== this.pdfTurno) return;
        const mensaje = err?.status === 401
          ? 'El servidor rechazó la autorización para descargar este PDF (401).'
          : err?.status === 404
            ? 'No se encontró el archivo PDF en el servidor (404).'
            : 'No se pudo cargar el PDF.';
        this.pdfModal.update((m) =>
          m ? { ...m, cargando: false, error: mensaje } : m
        );
      }
    });
  }

  cerrarPdf(): void {
    this.limpiarPdf();
    this.pdfModal.set(null);
  }

  descargarPdfModal(): void {
    const modal = this.pdfModal();
    if (!modal?.url || !this.esBrowser) return;
    const enlace = document.createElement('a');
    enlace.href = modal.url;
    enlace.download = modal.archivo;
    enlace.click();
  }

  @HostListener('document:keydown.escape')
  alPresionarEscape(): void {
    if (this.pdfModal()) this.cerrarPdf();
    else if (this.programaAEliminar() && !this.eliminando()) this.cancelarEliminar();
  }

  private limpiarPdf(): void {
    this.pdfTurno++;
    this.pdfSub?.unsubscribe();
    this.pdfSub = null;
    for (const tarea of this.pdfTareas) tarea.cancel();
    this.pdfTareas = [];
    this.pdfDoc?.loadingTask.destroy();
    this.pdfDoc = null;
    const url = this.pdfModal()?.url;
    if (url) URL.revokeObjectURL(url);
    const cont = this.pdfContenedor()?.nativeElement;
    if (cont) cont.replaceChildren();
  }

  private async renderizarPdf(blob: Blob, turno: number): Promise<void> {
    try {
      const pdfjs = await cargarPdfJs();
      const datos = new Uint8Array(await blob.arrayBuffer());
      const doc = await pdfjs.getDocument({ data: datos }).promise;
      if (turno !== this.pdfTurno) {
        await doc.loadingTask.destroy();
        return;
      }
      this.pdfDoc = doc;

      const cont = this.pdfContenedor()?.nativeElement;
      if (!cont) return;
      cont.replaceChildren();

      this.pdfModal.update((m) => (m ? { ...m, paginas: doc.numPages } : m));

      const anchoContenedor = Math.max(300, Math.min(cont.clientWidth - 24, 820));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      for (let num = 1; num <= doc.numPages; num++) {
        if (turno !== this.pdfTurno) return;
        const pagina = await doc.getPage(num);
        if (turno !== this.pdfTurno) return;

        const base = pagina.getViewport({ scale: 1 });
        const escala = anchoContenedor / base.width;
        const viewport = pagina.getViewport({ scale: escala * dpr });

        const canvas = document.createElement('canvas');
        canvas.className = 'pdf-pagina';
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${viewport.width / dpr}px`;
        canvas.style.height = `${viewport.height / dpr}px`;
        canvas.style.display = 'block';
        canvas.style.maxWidth = '100%';
        canvas.style.background = '#fff';
        canvas.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.2)';
        cont.appendChild(canvas);

        const tarea = pagina.render({ canvas, viewport });
        this.pdfTareas.push(tarea);
        await tarea.promise;
      }

      if (turno === this.pdfTurno) {
        this.pdfModal.update((m) => (m ? { ...m, cargando: false } : m));
      }
    } catch {
      if (turno !== this.pdfTurno) return;
      this.pdfModal.update((m) =>
        m ? { ...m, cargando: false, error: 'No se pudo mostrar la vista previa del PDF.' } : m
      );
    }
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
    if (!d || !m || !a || m < 1 || m > 12) return null;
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