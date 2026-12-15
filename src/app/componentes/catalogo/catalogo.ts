import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin, catchError, of } from 'rxjs';
import { DatabaseService } from '../../servicios/conexiones';
import { TextoFormato } from '../../utils/texto-formato';

interface Responsable {
  id: string | null;
  nombre: string;
  correo?: string;
  telefono_contacto?: string;
  telefono_oficina?: string;
}

interface Programa {
  _id: string;
  clave: string;
  instancia_id: string;
  instancia: string;
  nombre: string;
  area?: string;
  carreras_requeridas?: string[];
  objetivo?: string;
  impacto_social?: string;
  responsable: Responsable | null;
  tipo_actividad: string;
  compensacion_economica?: string;
  beneficiarios_directos?: number;
  beneficiarios_indirectos?: number;
  fecha_solicitud?: string;
  fecha_inicio?: string;
  fecha_termino?: string | null;
}

@Component({
  selector: 'app-catalogo',
  standalone: true,
  imports: [CommonModule, TextoFormato],
  styleUrl: './catalogo.css',
  templateUrl: './catalogo.html',
})
export class Catalogo implements OnInit {
  private cdr = inject(ChangeDetectorRef);
   private meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  instanciasInternas: any[] = [];
  instanciasExternas: any[] = [];
  programasInternas: Programa[] = [];
  programasExternas: Programa[] = [];

  instanciasFiltradas: any[] = [];
  programas: Programa[] = [];
  programasFiltrados: Programa[] = [];
  programasMuestra: Programa[] = [];
  instancia: any = null;
  programaActivo = 0;

  tipoSeleccionado = 'Interno';
  tiposDisponibles: string[] = [];
  actividadSeleccionada = '';
  cargando = true;
  tipoAlerta: 'warning' | 'success' | 'danger' = 'warning';
  mensajeError = '';

  constructor(private dbService: DatabaseService) { }

  ngOnInit(): void {
    this.obtenerDatos();
  }

  obtenerDatos() {
    // Una falla parcial no tumba todo: esa lista queda vacía y se avisa
    const seguro = (obs: any, nombre: string) =>
      obs.pipe(
        catchError((err: any) => {
          this.tipoAlerta = 'danger';
          this.mensajeError = `Error al cargar ${nombre}: ${err?.message ?? 'desconocido'}`;
          return of([]);
        })
      );

    forkJoin({
      instInt: seguro(this.dbService.getInstancias('internas'), 'instancias internas'),
      instExt: seguro(this.dbService.getInstancias('externas'), 'instancias externas'),
      progInt: seguro(this.dbService.getProgramas('internas'), 'programas internos'),
      progExt: seguro(this.dbService.getProgramas('externas'), 'programas externos'),
    }).subscribe((r: any) => {
      this.instanciasInternas = r.instInt;
      this.instanciasExternas = r.instExt;
      this.programasInternas = r.progInt;
      this.programasExternas = r.progExt;
      this.cargando = false;
      this.actualizarVista();
      this.cdr.markForCheck();
    });
  }

  cambiarTipo(tipo: string) {
    this.tipoSeleccionado = tipo;
    this.actualizarVista();
  }

  private actualizarVista() {
    const interno = this.tipoSeleccionado === 'Interno';
    const instancias = interno ? this.instanciasInternas : this.instanciasExternas;

    this.instanciasFiltradas = [...instancias].sort((a, b) =>
      String(a.nombre).localeCompare(String(b.nombre), 'es', { sensitivity: 'base' })
    );
    this.programas = interno ? this.programasInternas : this.programasExternas;
    this.seleccionarInstancia(this.instanciasFiltradas[0]?.nombre ?? '');
  }

  seleccionarInstancia(nombre: string) {
    this.instancia =
      this.instanciasFiltradas.find((i) => String(i.nombre) === String(nombre)) ?? null;

    // Se enlaza por id, no por nombre
    this.programasFiltrados = this.instancia
      ? this.programas.filter((p) => String(p.instancia_id) === String(this.instancia.id))
      : [];

    // Solo tipos de actividad que tengan programas vigentes
    const vigentes = this.programasFiltrados.filter((p) => this.esVigente(p));
    this.tiposDisponibles = [...new Set(vigentes.map((p) => p.tipo_actividad))];
    this.seleccionarActividad(this.tiposDisponibles[0] ?? '');
  }

  seleccionarActividad(tipo: string) {
    this.actividadSeleccionada = tipo;
    this.programaActivo = 0; // siempre se reinicia
    this.programasMuestra = this.programasFiltrados.filter(
      (p) => p.tipo_actividad === tipo && this.esVigente(p)
    );
  }

  // "09/03/2027" -> 9 de marzo de 2027 (formato DD/MM/YYYY), al final del día
  private parseFecha(f?: string | null): Date | null {
    if (!f) return null;
    const [d, m, y] = f.split('/').map(Number);
    if (!d || !m || !y || m < 1 || m > 12) return null;
    return new Date(y, m - 1, d, 23, 59, 59);
  }

  // Sin fecha de término = indefinido = vigente
  private esVigente(p: Programa): boolean {
    const fin = this.parseFecha(p.fecha_termino);
    return !fin || fin >= new Date();
  }

  // "15/09/2026" -> "15 de septiembre del 2026"
  fechaLarga(f?: string | null): string {
    if (!f) return '—';
    const [d, m, y] = f.split('/').map(Number);
    const mes = m >= 1 && m <= 12 ? this.meses[m - 1] : undefined;
    if (!d || !y || !mes) return f;
    return `${d} de ${mes} del ${y}`;
  }
}