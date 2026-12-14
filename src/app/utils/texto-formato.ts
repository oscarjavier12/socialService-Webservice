import { Component, computed, input } from '@angular/core';
import { parsear } from './formato-texto';

/**
 * Muestra texto con negrita/cursiva/subrayado SIN usar innerHTML.
 * Uso: <app-texto-formato [texto]="p.nombre" />
 */
@Component({
  selector: 'app-texto-formato',
  standalone: true,
  template: `@for (s of segmentos(); track $index) {@if (s.salto) {<br />} @else {<span [class.b]="s.b" [class.i]="s.i" [class.u]="s.u">{{ s.texto }}</span>}}`,
  styles: [`
    :host { display: inline; }
    .b { font-weight: 700; }
    .i { font-style: italic; }
    .u { text-decoration: underline; }
  `]
})
export class TextoFormato {
  texto = input<string | null | undefined>('');
  segmentos = computed(() => parsear(this.texto()));
}
