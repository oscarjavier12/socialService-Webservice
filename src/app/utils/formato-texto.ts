/**
 * Formato de texto: negrita <b>, cursiva <i> y subrayado <u>.
 * En la base de datos se guarda el texto con esas tres etiquetas y los caracteres
 * &, < y > como &amp; &lt; &gt;. NUNCA se usa innerHTML: el texto se convierte en
 * segmentos y se dibuja con nodos de texto (Angular) o con createTextNode.
 */

export interface Segmento {
  texto: string;
  b: boolean;
  i: boolean;
  u: boolean;
  salto: boolean; // true = salto de línea (<br>)
}

const decodificar = (t: string) =>
  t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// Texto guardado -> lista de segmentos con su formato
export function parsear(texto: string | null | undefined): Segmento[] {
  const res: Segmento[] = [];
  if (!texto) return res;

  let b = 0, i = 0, u = 0;
  const empujar = (t: string) => {
    if (t) res.push({ texto: decodificar(t), b: b > 0, i: i > 0, u: u > 0, salto: false });
  };

  const re = /<(\/?)([biu])>|\r?\n/gi;
  let ultimo = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(texto))) {
    empujar(texto.slice(ultimo, m.index));
    if (m[2]) {
      const delta = m[1] === '' ? 1 : -1;
      const tag = m[2].toLowerCase();
      if (tag === 'b') b = Math.max(0, b + delta);
      else if (tag === 'i') i = Math.max(0, i + delta);
      else u = Math.max(0, u + delta);
    } else {
      res.push({ texto: '', b: b > 0, i: i > 0, u: u > 0, salto: true });
    }
    ultimo = re.lastIndex;
  }
  empujar(texto.slice(ultimo));
  return res;
}

// Dibuja el texto dentro del editor usando solo nodos de texto (sin innerHTML)
export function pintarEnDom(root: HTMLElement, texto: string | null | undefined): void {
  const doc = root.ownerDocument;
  root.replaceChildren();
  for (const s of parsear(texto)) {
    if (s.salto) {
      root.appendChild(doc.createElement('br'));
      continue;
    }
    let nodo: Node = doc.createTextNode(s.texto);
    for (const [activo, tag] of [[s.u, 'u'], [s.i, 'i'], [s.b, 'b']] as const) {
      if (!activo) continue;
      const el = doc.createElement(tag);
      el.appendChild(nodo);
      nodo = el;
    }
    root.appendChild(nodo);
  }
}

// Lee lo que hay dentro del editor (contenteditable) y lo convierte
// al texto con <b>, <i>, <u> que se guarda en la base de datos.
export function editorAMarcado(root: HTMLElement): string {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const BLOQUES = new Set(['div', 'p', 'li']);

  const recorrer = (nodo: Node): string => {
    if (nodo.nodeType === 3) {
      return esc((nodo.textContent ?? '').replace(/\u00a0/g, ' '));
    }
    if (nodo.nodeType !== 1) return '';

    const el = nodo as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (tag === 'br') return '\n';

    let interior = '';
    el.childNodes.forEach(h => (interior += recorrer(h)));

    if (BLOQUES.has(tag)) {
      if (interior === '\n') interior = ''; // <div><br></div> = una línea en blanco
      return '\n' + interior;
    }

    const st = el.style;
    const negrita = tag === 'b' || tag === 'strong' ||
      st.fontWeight === 'bold' || parseInt(st.fontWeight, 10) >= 600;
    const cursiva = tag === 'i' || tag === 'em' || st.fontStyle === 'italic';
    const subrayado = tag === 'u' ||
      (st.textDecorationLine ?? '').includes('underline') ||
      (st.textDecoration ?? '').includes('underline');

    if (interior.trim() === '') return interior;
    let r = interior;
    if (subrayado) r = `<u>${r}</u>`;
    if (cursiva) r = `<i>${r}</i>`;
    if (negrita) r = `<b>${r}</b>`;
    return r;
  };

  let salida = '';
  root.childNodes.forEach(n => (salida += recorrer(n)));
  salida = salida.replace(/^\n/, '').replace(/\n+$/, '');

  return salida.replace(/<[^>]*>/g, '').trim() === '' ? '' : salida;
}