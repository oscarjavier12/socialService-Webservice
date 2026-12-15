import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { EMPTY } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { DatabaseService } from '../../servicios/conexiones';
import { TextoFormato } from '../../utils/texto-formato';

interface Constancia {
  codigo: string;
  vigente: boolean;
  fecha_subida: string;
  fecha_baja: string | null;
  sha256: string;
  nombre_archivo: string;
  programa: { clave: string; nombre: string; instancia: string };
}

@Component({
  selector: 'app-verificar',
  standalone: true,
  imports: [TextoFormato],
  templateUrl: './verificar.html',
  styleUrl: './verificar.css'
})

export class Verificar implements OnInit {
  private route = inject(ActivatedRoute);
  private db = inject(DatabaseService);
  private destroyRef = inject(DestroyRef);

  estado = signal<'cargando' | 'ok' | 'noexiste' | 'error'>('cargando');
  datos = signal<Constancia | null>(null);
  coincide = signal<boolean | null>(null);

  ngOnInit() {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const codigo = (params.get('codigo') ?? '').trim();
          this.datos.set(null);
          this.coincide.set(null);
          if (!codigo) {
            this.estado.set('noexiste');
            return EMPTY;
          }
          this.estado.set('cargando');
          return this.db.verificarCodigo(codigo);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (d: Constancia) => {
          this.datos.set(d);
          this.estado.set('ok');
        },
        error: (err) => this.estado.set(err?.status === 404 ? 'noexiste' : 'error')
      });
  }

  formatear(iso: string | null): string {
    if (!iso) return '-';
    return new Date(iso).toLocaleString('es-MX', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: 'America/Mexico_City'
    });
  }

  // Calcula la huella SHA-256 del archivo elegido y la compara con la registrada
  async comprobar(event: Event) {
    const archivo = (event.target as HTMLInputElement).files?.[0];
    this.coincide.set(null);
    if (!archivo || !this.datos() || !globalThis.crypto?.subtle) return;

    try {
      const hash = await crypto.subtle.digest('SHA-256', await archivo.arrayBuffer());
      const hex = Array.from(new Uint8Array(hash))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
      this.coincide.set(hex === this.datos()!.sha256.toLowerCase());
    } catch {
      this.coincide.set(null);
    }
  }
}