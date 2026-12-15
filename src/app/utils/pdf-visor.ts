let moduloPdf: Promise<typeof import('pdfjs-dist')> | null = null;
let workerUrl: string | null = null;

/**
 * Carga `pdfjs-dist` una sola vez y configura el worker usando un Blob JS
 * para evitar errores de MIME (`application/octet-stream`) con archivos `.mjs`.
 */
export async function cargarPdfJs(): Promise<typeof import('pdfjs-dist')> {
  if (!moduloPdf) {
    moduloPdf = (async () => {
      const pdfjs = await import('pdfjs-dist');
      if (!workerUrl) {
        try {
          const resp = await fetch('/pdf.worker.min.mjs');
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          const codigo = await resp.text();
          workerUrl = URL.createObjectURL(
            new Blob([codigo], { type: 'application/javascript; charset=utf-8' })
          );
        } catch {
          workerUrl = '/pdf.worker.min.mjs';
        }
      }
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
      return pdfjs;
    })();
  }
  return moduloPdf;
}
