import { Component, OnInit, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DatabaseService } from '../../../servicios/conexiones';
import { switchMap } from 'rxjs/operators';

type Origen = 'internas' | 'externas';

// Datos fijos de las instancias internas
const RFC_INTERNO = 'TNM140723GFA';
const DOMICILIO_INTERNO = 'Ex hacienda de Nazareno Xoxocotlán, Oaxaca.';

@Component({
  selector: 'app-agregar-instancias',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './agregar-instancias.html',
  styleUrl: './agregar-instancias.css',
})
export class AgregarInstancias implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private db = inject(DatabaseService);

  origen: Origen = 'internas';
  guardando = signal(false);
  errorServidor = signal('');

  // Modo edición: si la ruta trae :id, se edita en lugar de crear
  idEdicion: string | null = null;

  form!: ReturnType<typeof this.crearForm>;

  ngOnInit(): void {
    const param = this.route.snapshot.paramMap.get('origen');
    if (param !== 'internas' && param !== 'externas') {
      this.form = this.crearForm();
      this.router.navigate(['/']);
      return;
    }
    this.origen = param;
    this.idEdicion = this.route.snapshot.paramMap.get('id');
    this.form = this.crearForm();
    if (this.idEdicion) this.cargarInstancia(this.idEdicion);
  }

  get titulo(): string {
    const t = this.origen === 'internas' ? 'INTERNO' : 'EXTERNO';
    return this.idEdicion ? `EDITAR ${t}` : t;
  }

  get esInterno(): boolean {
    return this.origen === 'internas';
  }

  // Calcula el siguiente consecutivo: TNM140723GFA-03, EXT-02, etc.
  private siguienteId(lista: any[]): string {
    const prefijo = this.esInterno ? RFC_INTERNO : 'EXT';

    const maximo = lista
      .map(i => String(i.id ?? ''))
      .filter(id => id.startsWith(prefijo + '-'))
      .map(id => parseInt(id.slice(prefijo.length + 1), 10))
      .filter(n => !isNaN(n))
      .reduce((a, b) => Math.max(a, b), 0);

    return `${prefijo}-${String(maximo + 1).padStart(2, '0')}`;
  }

  // El _id puede llegar como texto, como { $oid } o como "id"
  private idDe(i: any): string {
    const id = i?._id ?? i?.id;
    return typeof id === 'object' && id !== null ? id.$oid : id;
  }

  private crearForm() {
    const interno = this.origen === 'internas';

    return this.fb.nonNullable.group({
      // Interno: valor fijo y deshabilitado. Externo: campo editable.
      rfc: [
        { value: interno ? RFC_INTERNO : '', disabled: interno },
        interno ? [] : [Validators.required, Validators.pattern(/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/i)],
      ],
      nombre: ['', Validators.required],
      responsable: ['', Validators.required],
      domicilio: [
        { value: interno ? DOMICILIO_INTERNO : '', disabled: interno },
        interno ? [] : [Validators.required],
      ],
      telefono: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
      correo: ['', [Validators.required, Validators.email]],
    });
  }

  // Busca la instancia y llena el formulario (modo edición)
  private cargarInstancia(id: string): void {
    this.db.getInstancias(this.origen).subscribe({
      next: (lista: any[]) => {
        const inst = lista.find(x => this.idDe(x) === id);
        if (!inst) {
          this.errorServidor.set('No se encontró la instancia');
          return;
        }
        // patchValue también llena los campos deshabilitados (rfc y domicilio internos)
        this.form.patchValue({
          rfc: inst.rfc ?? '',
          nombre: inst.nombre ?? '',
          responsable: inst.responsable ?? '',
          domicilio: inst.domicilio ?? '',
          telefono: inst.telefono ?? '',
          correo: inst.correo ?? '',
        });
      },
      error: () => this.errorServidor.set('No se pudo cargar la instancia'),
    });
  }

  guardar(): void {
    this.errorServidor.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.guardando.set(true);

    // getRawValue incluye rfc y domicilio aunque estén deshabilitados
    const datos = this.form.getRawValue();
    if (!this.esInterno) datos.rfc = datos.rfc.toUpperCase();

    // EDITAR: actualiza sin tocar el id consecutivo
    if (this.idEdicion) {
      this.db.actualizarInstancia(this.origen, this.idEdicion, datos).subscribe({
        next: () => this.volverAlListado(),
        error: (err) => this.mostrarError(err),
      });
      return;
    }

    // AGREGAR: calcula el siguiente id consecutivo
    // forzar = true: usa la lista más reciente para calcular el consecutivo
    this.db.getInstancias(this.origen, true).pipe(
      switchMap((lista: any[]) =>
        this.db.agregarInstancia(this.origen, { ...datos, id: this.siguienteId(lista) })
      )
    ).subscribe({
      next: () => this.volverAlListado(),
      error: (err) => this.mostrarError(err),
    });
  }

  private mostrarError(err: any): void {
    this.guardando.set(false);
    if (err?.status === 409) {
      this.errorServidor.set('Ya existe una instancia con ese nombre');
    } else {
      this.errorServidor.set(
        this.idEdicion
          ? 'No se pudo actualizar la instancia'
          : 'No se pudo guardar la instancia'
      );
    }
  }

  cancelar(): void {
    this.volverAlListado();
  }

  private volverAlListado(): void {
    this.router.navigate(['/instancias'], {
      queryParams: { tipo: this.origen === 'externas' ? 'Externo' : 'Interno' },
    });
  }

  // Ayuda para mostrar errores solo cuando el campo fue tocado
  invalido(campo: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[campo];
    return c.invalid && c.touched;
  }
}