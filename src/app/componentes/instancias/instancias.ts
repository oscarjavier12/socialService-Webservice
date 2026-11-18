import { Component, OnInit, signal, computed } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { DatabaseService } from '../../servicios/conexiones';

@Component({
  imports: [CommonModule],
  standalone: true,
  selector: 'app-instancias',
  styleUrl: './instancias.css',
  templateUrl: './instancias.html',
})
export class Instancias implements OnInit {
  instanciasInternas = signal<any[]>([]);
  instanciasExternas = signal<any[]>([]);
  tipoActual = signal<string>('Interno');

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
    });
    this.obtenerDatos();
  }

  obtenerDatos(): void {
    this.cargar(this.dbService.getIntanciasInternas(), (r) => this.instanciasInternas.set(r));
    this.cargar(this.dbService.getIntanciasExternas(), (r) => this.instanciasExternas.set(r));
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

  eliminar(instancia: any): void {
    if (confirm('¿Seguro que deseas eliminar esta instancia?')) {
      console.log('Eliminar', instancia);
      // Aquí llamarías a tu servicio y luego this.obtenerDatos();
    }
  }
}