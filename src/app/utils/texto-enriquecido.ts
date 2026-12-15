import {
  AfterViewInit, Component, ElementRef, HostListener, PLATFORM_ID,
  forwardRef, inject, input, signal, viewChild
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { editorAMarcado, pintarEnDom } from './formato-texto';

/**
 * Campo de texto con barra flotante (negrita, cursiva, subrayado) al seleccionar texto,
 * como en Google Docs. Funciona con formControlName.
 *
 * <app-texto-enriquecido formControlName="nombre" [invalido]="invalido('nombre')" />
 * <app-texto-enriquecido formControlName="objetivo" [multilinea]="true" [filas]="3" />
 */
@Component({
  selector: 'app-texto-enriquecido',
  standalone: true,
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => TextoEnriquecido),
    multi: true
  }],
  template: `
    @if (barra().visible) {
      <div class="barra" [style.left.px]="barra().x" [style.top.px]="barra().y"
        (mousedown)="$event.preventDefault()">
        <button type="button" title="Negrita (Ctrl+B)" [class.activo]="barra().negrita"
          (click)="aplicar('bold')"><b>B</b></button>
        <button type="button" title="Cursiva (Ctrl+I)" [class.activo]="barra().cursiva"
          (click)="aplicar('italic')"><i>I</i></button>
        <button type="button" title="Subrayado (Ctrl+U)" [class.activo]="barra().subrayado"
          (click)="aplicar('underline')"><u>U</u></button>
      </div>
    }
    <div #editor class="editor"
      [class.invalido]="invalido()"
      [class.deshabilitado]="deshabilitado()"
      [attr.contenteditable]="deshabilitado() ? 'false' : 'true'"
      [attr.id]="inputId() || null"
      [attr.data-placeholder]="placeholder()"
      [style.min-height.px]="multilinea() ? filas() * 20 + 16 : null"
      role="textbox"
      [attr.aria-multiline]="multilinea()"
      (input)="alEscribir()"
      (blur)="alSalir()"
      (keydown.enter)="alEnter($event)"
      (paste)="alPegar($event)"></div>
  `,
  styles: [`
    :host { display: block; position: relative; }

    .editor {
      box-sizing: border-box;
      width: 100%;
      padding: 7px 10px;
      font-size: 13px;
      line-height: 20px;
      border: 2px solid #8a8fa8;
      border-radius: 8px;
      background: #fff;
      outline: none;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
    .editor:focus { border-color: #1d4b9b; }
    .editor.invalido { border-color: #c62828; }
    .editor.deshabilitado { background: #eee; color: #777; }
    .editor:empty::before {
      content: attr(data-placeholder);
      color: #999;
      pointer-events: none;
    }
    :host(.multi) .editor { resize: vertical; overflow: auto; }

    /* Barra flotante */
    .barra {
      position: fixed;
      z-index: 1000;
      display: flex;
      gap: 2px;
      padding: 4px;
      background: #fff;
      border-radius: 8px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, .25);
      transform: translateX(-50%);
    }
    .barra button {
      width: 30px;
      height: 28px;
      padding: 0;
      border: none;
      border-radius: 6px;
      background: transparent;
      color: #222;
      font-size: 15px;
      cursor: pointer;
    }
    .barra button:hover { background: #eef1f6; }
    .barra button.activo { background: #d3e3fd; color: #002e6e; }
  `],
  host: { '[class.multi]': 'multilinea()' }
})
export class TextoEnriquecido implements ControlValueAccessor, AfterViewInit {
  private esBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private editorRef = viewChild<ElementRef<HTMLDivElement>>('editor');

  multilinea = input(false);
  filas = input(2);
  placeholder = input('');
  invalido = input(false);
  inputId = input('');

  deshabilitado = signal(false);
  barra = signal({ visible: false, x: 0, y: 0, negrita: false, cursiva: false, subrayado: false });

  private valor = '';
  private vistaLista = false;
  private onChange: (v: string) => void = () => { };
  private onTouched: () => void = () => { };

  // ---------- ControlValueAccessor ----------
  writeValue(v: string | null): void {
    this.valor = v ?? '';
    if (this.vistaLista) this.pintar();
  }
  registerOnChange(fn: (v: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void { this.deshabilitado.set(d); }

  ngAfterViewInit(): void {
    this.vistaLista = true;
    this.pintar();
  }

  private pintar() {
    const ed = this.editorRef()?.nativeElement;
    if (!ed) return;
    if (editorAMarcado(ed) !== this.valor) pintarEnDom(ed, this.valor); // sin innerHTML
  }

  // ---------- Eventos del editor ----------
  alEscribir() {
    const ed = this.editorRef()?.nativeElement;
    if (!ed) return;
    const v = editorAMarcado(ed);
    if (v === '' && ed.firstChild) ed.replaceChildren(); // para que vuelva el placeholder
    this.valor = v;
    this.onChange(v);
  }

  alSalir() {
    this.onTouched();
    this.barra.update(b => ({ ...b, visible: false }));
  }

  alEnter(e: Event) {
    if (!this.multilinea()) e.preventDefault();
  }

  // Pega siempre como texto plano (evita traer estilos de Word, páginas web, etc.)
  alPegar(e: ClipboardEvent) {
    e.preventDefault();
    let t = e.clipboardData?.getData('text/plain') ?? '';
    if (!this.multilinea()) t = t.replace(/\s*\r?\n\s*/g, ' ');
    document.execCommand('insertText', false, t);
  }

  // ---------- Barra flotante ----------
  aplicar(comando: 'bold' | 'italic' | 'underline') {
    document.execCommand(comando);
    this.alEscribir();
    this.actualizarBarra();
  }

  @HostListener('document:selectionchange')
  @HostListener('window:scroll')
  @HostListener('window:resize')
  actualizarBarra() {
    if (!this.esBrowser || this.deshabilitado()) return;
    const ed = this.editorRef()?.nativeElement;
    const sel = document.getSelection();

    if (!ed || !sel || sel.rangeCount === 0 || sel.isCollapsed ||
      !ed.contains(sel.anchorNode) || !ed.contains(sel.focusNode)) {
      if (this.barra().visible) this.barra.update(b => ({ ...b, visible: false }));
      return;
    }

    const rect = sel.getRangeAt(0).getBoundingClientRect();
    if (!rect.width && !rect.height) {
      this.barra.update(b => ({ ...b, visible: false }));
      return;
    }

    // Arriba de la selección; si no cabe, abajo
    const y = rect.top > 56 ? rect.top - 44 : rect.bottom + 8;
    this.barra.set({
      visible: true,
      x: rect.left + rect.width / 2,
      y,
      negrita: document.queryCommandState('bold'),
      cursiva: document.queryCommandState('italic'),
      subrayado: document.queryCommandState('underline'),
    });
  }
}