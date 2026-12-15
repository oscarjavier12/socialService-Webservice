import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'catalogo',
    renderMode: RenderMode.Client,
  },
  {
    path: 'programas',
    renderMode: RenderMode.Client,
  },
  {
    path: 'instancias',
    renderMode: RenderMode.Client,
  },
  {
    path: 'agregar-programas/:origen',
    renderMode: RenderMode.Client,
  },
  {
    path: 'agregar-instancias/:origen',
    renderMode: RenderMode.Client,
  },
  {
    path: 'editar-programas/:origen/:id',
    renderMode: RenderMode.Client,
  },
  {
    path: 'editar-instancias/:origen/:id',
    renderMode: RenderMode.Client,
  },
  { 
    path: 'verificar/:codigo', renderMode: RenderMode.Client 
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender // o RenderMode.Client para toda la app
  },

];
