import { Component, DestroyRef, ElementRef, OnDestroy, OnInit, PLATFORM_ID, inject, signal, viewChild } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import {
  AbstractControl, AsyncValidatorFn, FormBuilder, ReactiveFormsModule,
  ValidationErrors, ValidatorFn, Validators
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, of, timer } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { DatabaseService } from '../../../servicios/conexiones';
import { TextoEnriquecido } from '../../../utils/texto-enriquecido';
import { cargarPdfJs } from '../../../utils/pdf-visor';

type Origen = 'internas' | 'externas';
type CampoFechaBD = 'fecha_solicitud' | 'fecha_inicio' | 'fecha_termino';
type CampoFecha = 'fechaSolicitud' | 'fechaInicio' | 'fechaTermino';
type ResultadoGuardado = { id: string; pdfFallo: boolean; mensaje?: string };

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB (igual que en el back)

// Tamaño y margen del QR en puntos (deben coincidir con PdfSello.kt del back)
const QR_LADO = 58;
const QR_MARGEN = 10;

@Component({
  selector: 'app-agregar-programas',
  standalone: true,
  imports: [ReactiveFormsModule, TextoEnriquecido],
  templateUrl: './agregar-programas.html',
  styleUrl: './agregar-programas.css'
})
export class AgregarProgramas implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private db = inject(DatabaseService);
  private plataforma = inject(PLATFORM_ID);
  private destroyRef = inject(DestroyRef);

  origen: Origen = 'internas';
  instancias: any[] = [];
  cargandoInstancias = true;
  guardando = signal(false);
  errorServidor = signal('');
  archivoPdf: File | null = null;
  errorPdf = signal('');

  // ---- Vista previa y giro del PDF ----
  vistaPrevia = viewChild<ElementRef<HTMLCanvasElement>>('vistaPrevia');
  rotacion = signal(0); // 0, 90, 180 o 270 (se aplica a todas las páginas al subir)
  cargandoVista = signal(false);
  private pdfDoc: PDFDocumentProxy | null = null;
  private tareaRender: RenderTask | null = null;
  private turnoVista = 0;

  // Modo edición: si la ruta trae :id, se edita en lugar de crear
  idEdicion: string | null = null;
  private programaOriginal: any = null;

  // Fecha de hoy "YYYY-MM-DD" con la hora LOCAL
  // (toISOString() usa UTC y por la noche daría el día siguiente)
  hoy = (() => {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  })();

  tiposActividad = [
    'Apoyo a la Investigación',
    'Cuidado al Medio Ambiente',
    'Desarrollo Comunitario',
    'Mantenimiento de Equipo e Instalaciones',
    'Elaboración de Proyectos',
    'Apoyo Administrativo',
    'Apoyo a Laboratorio',
    'Otra'
  ];

  // En mayúsculas, como se guardan en la base de datos
  carrerasDisponibles = [
    'LIC. EN BIOLOGÍA', 'LIC. EN CIENCIA DE DATOS',
    'ING. FORESTAL', 'ING. AMBIENTAL',
    'ING. INFORMÁTICA', 'ING. EN GESTIÓN EMPRESARIAL (VIRTUAL)',
    'ING. EN TICS', 'ING. EN SISTEMAS COMPUTACIONALES (VIRTUAL)'
  ];

  form!: ReturnType<typeof this.crearForm>;

  ngOnInit() {
    const param = this.route.snapshot.paramMap.get('origen');
    if (param !== 'internas' && param !== 'externas') {
      this.form = this.crearForm();
      this.router.navigate(['/']);
      return;
    }
    this.origen = param;
    this.idEdicion = this.route.snapshot.paramMap.get('id');
    this.form = this.crearForm();
    this.form.controls.fechaInicio.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.form.controls.fechaTermino.updateValueAndValidity({ emitEvent: false }));
    this.cargarInstancias();
    if (this.idEdicion) this.cargarPrograma(this.idEdicion);
  }

  get titulo() {
    const t = this.origen === 'internas' ? 'INTERNO' : 'EXTERNO';
    return this.idEdicion ? `EDITAR ${t}` : t;
  }

  get tipoPrograma() {
    return this.origen === 'internas' ? 'Interno' : 'Externo';
  }

  // La fecha de término no puede ser antes del inicio (ni antes de hoy)
  get minTermino(): string {
    const ini = this.form.controls.fechaInicio.value;
    return ini && ini > this.hoy ? ini : this.hoy;
  }

  private crearForm() {
    return this.fb.nonNullable.group({
      clave: ['', [Validators.required], [this.claveUnica()]],
      instancia: ['', Validators.required],
      nombre: ['', Validators.required],
      tipoActividad: [this.tiposActividad[0], Validators.required],
      area: ['', Validators.required],
      carrerasRequeridas: [[] as string[], Validators.required],
      objetivo: ['', Validators.required],
      impactoSocial: ['', Validators.required],
      responsable: ['', Validators.required],
      correo: ['', [Validators.required, Validators.email]],
      telefonoContacto: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
      // Acepta "9515170788" o "9515170788 ext. 1013"
      telefonoOficina: ['', Validators.pattern(/^\d{10}( ext\. ?\d+)?$/i)],
      compensacionEconomica: ['NO', Validators.required],
      beneficiariosDirectos: [0, [Validators.required, Validators.min(0)]],
      beneficiariosIndirectos: [0, [Validators.required, Validators.min(0)]],
      cupos: [1, [Validators.required, Validators.min(1)]],
      fechaSolicitud: ['', [Validators.required, this.noPasada('fecha_solicitud')]],
      fechaInicio: ['', [Validators.required, this.noPasada('fecha_inicio')]],
      fechaTermino: ['', [this.noPasada('fecha_termino'), this.terminoValido()]],
    });
  }

  private cargarInstancias() {
    this.db.getInstancias(this.origen).subscribe({
      next: (lista: any[]) => {
        this.instancias = lista
          .filter(i => i.nombre)
          .sort((a, b) => a.nombre.localeCompare(b.nombre));
        this.cargandoInstancias = false;
      },
      error: () => {
        this.errorServidor.set('No se pudieron cargar las instancias');
        this.cargandoInstancias = false;
      }
    });
  }

  // El _id puede llegar como texto, como { $oid } o como "id"
  private idDe(p: any): string {
    const id = p?._id ?? p?.id;
    return typeof id === 'object' && id !== null ? id.$oid : id;
  }

  // Busca el programa y llena el formulario (modo edición)
  private cargarPrograma(id: string) {
    this.db.getProgramas(this.origen).subscribe({
      next: (lista: any[]) => {
        const p = lista.find(x => this.idDe(x) === id);
        if (!p) {
          this.errorServidor.set('No se encontró el programa');
          return;
        }
        this.programaOriginal = p;
        this.form.patchValue({
          clave: p.clave ?? '',
          instancia: p.instancia ?? '',
          nombre: p.nombre ?? '',
          tipoActividad: p.tipo_actividad ?? this.tiposActividad[0],
          area: p.area ?? '',
          carrerasRequeridas: p.carreras_requeridas ?? [],
          objetivo: p.objetivo ?? '',
          impactoSocial: p.impacto_social ?? '',
          responsable: p.responsable?.nombre ?? '',
          correo: p.responsable?.correo ?? '',
          telefonoContacto: p.responsable?.telefono_contacto ?? '',
          telefonoOficina: p.responsable?.telefono_oficina ?? '',
          compensacionEconomica: p.compensacion_economica ?? 'NO',
          beneficiariosDirectos: p.beneficiarios_directos ?? 0,
          beneficiariosIndirectos: p.beneficiarios_indirectos ?? 0,
          cupos: p.cupos ?? 1,
          fechaSolicitud: this.fechaAIso(p.fecha_solicitud),
          fechaInicio: this.fechaAIso(p.fecha_inicio),
          fechaTermino: this.fechaAIso(p.fecha_termino),
        });
      },
      error: () => this.errorServidor.set('No se pudo cargar el programa')
    });
  }

  private claveUnica(): AsyncValidatorFn {
    return (control: AbstractControl): Observable<ValidationErrors | null> => {
      const valor = (control.value ?? '').toString().trim().toLowerCase();
      if (!valor) return of(null);
      return timer(400).pipe(
        switchMap(() => this.db.getProgramas(this.origen, true)),
        map((programas: any[]) =>
          programas.some(p =>
            this.idDe(p) !== this.idEdicion && // ignora el propio programa al editar
            (p.clave ?? '').toString().trim().toLowerCase() === valor)
            ? { claveDuplicada: true }
            : null
        ),
        catchError(() => of(null))
      );
    };
  }

  // Rechaza fechas anteriores a hoy (el atributo [min] solo bloquea el calendario,
  // no lo que se teclea). Al editar, permite conservar la fecha que ya tenía el programa.
  private noPasada(campoBD: CampoFechaBD): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const valor = control.value as string;
      if (!valor || valor >= this.hoy) return null;
      const original = this.fechaAIso(this.programaOriginal?.[campoBD]);
      return valor === original ? null : { fechaPasada: true };
    };
  }

  private terminoValido(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const valor = control.value as string;
      const inicio = this.form?.controls.fechaInicio.value;
      if (!valor || !inicio || valor >= inicio) return null;
      return { terminoAntesInicio: true };
    };
  }

  fechaPasada(campo: CampoFecha): boolean {
    const c = this.form.controls[campo];
    return !!c.errors?.['fechaPasada'] && c.touched;
  }

  terminoAntesInicio(): boolean {
    const c = this.form.controls.fechaTermino;
    return !!c.errors?.['terminoAntesInicio'] && c.touched;
  }

  toggleCarrera(carrera: string, marcado: boolean) {
    const ctrl = this.form.controls.carrerasRequeridas;
    const actuales = ctrl.value;
    ctrl.setValue(marcado ? [...actuales, carrera] : actuales.filter(c => c !== carrera));
    ctrl.markAsTouched();
  }

  // ¿El programa que se edita ya tiene un PDF guardado?
  get tienePdfGuardado(): boolean {
    return !!this.programaOriginal?.tiene_pdf;
  }

  seleccionarPdf(event: Event) {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;
    this.errorPdf.set('');

    if (archivo && archivo.type !== 'application/pdf') {
      this.errorPdf.set('Solo se permiten archivos PDF');
      input.value = '';
      this.archivoPdf = null;
      return;
    }
    if (archivo && archivo.size > MAX_PDF_BYTES) {
      this.errorPdf.set('El PDF no puede pesar más de 10 MB');
      input.value = '';
      this.archivoPdf = null;
      return;
    }
    this.archivoPdf = archivo;
    this.rotacion.set(0);
    if (archivo) this.cargarVista(archivo);
    else this.limpiarVista();
  }

  girar(grados: 90 | -90) {
    this.rotacion.set((((this.rotacion() + grados) % 360) + 360) % 360);
    this.dibujarVista().catch(() => {});
  }

  private limpiarVista() {
    this.turnoVista++;
    this.tareaRender?.cancel();
    this.pdfDoc?.loadingTask.destroy();
    this.pdfDoc = null;
  }

  private async cargarVista(archivo: File) {
    if (!isPlatformBrowser(this.plataforma)) return;
    this.limpiarVista();
    this.cargandoVista.set(true);
    try {
      // La librería se descarga solo cuando se elige un PDF
      const pdfjs = await cargarPdfJs();
      const datos = new Uint8Array(await archivo.arrayBuffer());
      this.pdfDoc = await pdfjs.getDocument({ data: datos }).promise;
      await this.dibujarVista();
    } catch {
      this.pdfDoc = null;
      this.errorPdf.set('No se pudo mostrar la vista previa, pero el archivo se puede subir igual');
    } finally {
      this.cargandoVista.set(false);
    }
  }

  private async dibujarVista() {
    const canvas = this.vistaPrevia()?.nativeElement;
    const doc = this.pdfDoc;
    if (!canvas || !doc) return;

    const turno = ++this.turnoVista;
    this.tareaRender?.cancel();

    const pagina = await doc.getPage(1);
    if (turno !== this.turnoVista) return;

    const grados = (pagina.rotate + this.rotacion()) % 360;
    const medida = pagina.getViewport({ scale: 1, rotation: grados });

    // La miniatura cabe en un recuadro de 200 x 260 px
    const escala = Math.min(200 / medida.width, 260 / medida.height);
    const dpr = window.devicePixelRatio || 1;
    const viewport = pagina.getViewport({ scale: escala * dpr, rotation: grados });

    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.style.width = `${viewport.width / dpr}px`;
    canvas.style.height = `${viewport.height / dpr}px`;

    const tarea = pagina.render({ canvas, viewport });
    this.tareaRender = tarea;
    try {
      await tarea.promise;
    } catch {
      return; // se canceló porque hubo otro giro
    }
    if (turno !== this.turnoVista) return;

    // Marca dónde quedará el QR (esquina superior izquierda de lo que se ve)
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const k = escala * dpr;
      ctx.save();
      ctx.fillStyle = 'rgba(29, 75, 155, 0.15)';
      ctx.strokeStyle = '#1d4b9b';
      ctx.lineWidth = 1.5 * dpr;
      ctx.setLineDash([5 * dpr, 3 * dpr]);
      ctx.fillRect(QR_MARGEN * k, QR_MARGEN * k, QR_LADO * k, QR_LADO * k);
      ctx.strokeRect(QR_MARGEN * k, QR_MARGEN * k, QR_LADO * k, QR_LADO * k);
      ctx.restore();
    }
  }

  ngOnDestroy() {
    this.limpiarVista();
  }

  // "2026-09-04" -> "04/09/2026"
  private formatoFecha(iso: string): string {
    const [a, m, d] = iso.split('-');
    return a && m && d ? `${d}/${m}/${a}` : iso;
  }

  // "04/09/2026" -> "2026-09-04" (para <input type="date">)
  private fechaAIso(f: string): string {
    const [d, m, a] = (f ?? '').split('/');
    return d && m && a ? `${a}-${m}-${d}` : '';
  }

  // Arma el documento con la misma estructura que ya tienes en la base de datos
  private construirPayload() {
    const f = this.form.getRawValue();
    const inst = this.instancias.find(i => i.nombre === f.instancia);

    return {
      clave: f.clave.trim(),
      instancia_id: inst?.id ?? this.programaOriginal?.instancia_id ?? null,
      instancia: f.instancia,
      nombre: f.nombre.trim(),
      area: f.area.trim(),
      carreras_requeridas: f.carrerasRequeridas,
      objetivo: f.objetivo.trim(),
      impacto_social: f.impactoSocial.trim(),
      responsable: {
        id: this.programaOriginal?.responsable?.id ?? null,
        nombre: f.responsable.trim(),
        correo: f.correo.trim(),
        telefono_contacto: f.telefonoContacto,
        telefono_oficina: f.telefonoOficina.trim() || null,
      },
      tipo_actividad: f.tipoActividad,
      compensacion_economica: f.compensacionEconomica,
      beneficiarios_directos: Number(f.beneficiariosDirectos),
      beneficiarios_indirectos: Number(f.beneficiariosIndirectos),
      cupos: Number(f.cupos),
      fecha_solicitud: this.formatoFecha(f.fechaSolicitud),
      fecha_inicio: this.formatoFecha(f.fechaInicio),
      fecha_termino: f.fechaTermino ? this.formatoFecha(f.fechaTermino) : null,
    };
  }

  guardar() {
    this.errorServidor.set('');
    if (this.form.invalid || this.form.pending) {
      this.form.markAllAsTouched();
      return;
    }
    this.guardando.set(true);

    const payload = this.construirPayload();
    const guardarPrograma = this.idEdicion
      ? this.db.actualizarPrograma(this.origen, this.idEdicion, payload)
      : this.db.agregarPrograma(this.origen, payload);

    guardarPrograma.pipe(
      // 2º paso: si eligió un PDF, se sube cuando el programa ya existe
      switchMap((resp: any): Observable<ResultadoGuardado> => {
        const id = this.idEdicion ?? this.idDe(resp);
        if (!this.archivoPdf) return of({ id, pdfFallo: false });

        return this.db.subirPdf(this.origen, id, this.archivoPdf, this.rotacion()).pipe(
          map((): ResultadoGuardado => ({ id, pdfFallo: false })),
          catchError((err) => of<ResultadoGuardado>({
            id,
            pdfFallo: true,
            mensaje: err?.status === 413
              ? 'el archivo es demasiado grande'
              : (err?.error?.message ?? 'error al subir el archivo')
          }))
        );
      })
    ).subscribe({
      next: (r) => {
        if (r.pdfFallo) {
          // El programa SÍ se guardó. Pasamos a modo edición para que un reintento
          // actualice el programa en vez de intentar crearlo otra vez.
          this.idEdicion = r.id;
          this.guardando.set(false);
          this.errorServidor.set(`El programa se guardó, pero no se pudo subir el PDF (${r.mensaje}). Intenta de nuevo.`);
          return;
        }
        this.volverAlListado();
      },
      error: (err) => {
        this.guardando.set(false);
        if (err?.status === 409) {
          this.errorServidor.set('Ya existe un programa con esa clave');
        } else {
          this.errorServidor.set(
            this.idEdicion
              ? 'No se pudo actualizar el programa'
              : 'No se pudo guardar el programa'
          );
        }
      }
    });
  }

  cancelar() {
    this.volverAlListado();
  }

  private volverAlListado() {
    this.router.navigate(['/programas'], {
      queryParams: { tipo: this.origen === 'externas' ? 'Externo' : 'Interno' }
    });
  }

  invalido(campo: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[campo];
    return c.invalid && c.touched;
  }
}