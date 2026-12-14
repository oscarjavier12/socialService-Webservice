import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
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

  estado = signal<'cargando' | 'ok' | 'noexiste' | 'error'>('cargando');
  datos = signal<Constancia | null>(null);
  coincide = signal<boolean | null>(null);

  ngOnInit() {
    const codigo = this.route.snapshot.paramMap.get('codigo') ?? '';
    this.db.verificarCodigo(codigo).subscribe({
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
    if (!archivo || !this.datos()) return;

    const hash = await crypto.subtle.digest('SHA-256', await archivo.arrayBuffer());
    const hex = Array.from(new Uint8Array(hash))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    this.coincide.set(hex === this.datos()!.sha256);
  }
}