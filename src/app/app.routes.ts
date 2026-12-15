import { Routes } from '@angular/router';
import { Catalogo } from './componentes/catalogo/catalogo';
import { PublicLayout } from './layouts/public-layout/public-layout';
import { DashboardLayout } from './layouts/dashboard-layout/dashboard-layout';
import { Programas } from './componentes/programas/programas';
import { Instancias } from './componentes/instancias/instancias';
import { AgregarProgramas } from './componentes/programas/agregar-programas/agregar-programas';
import { AgregarInstancias } from './componentes/instancias/agregar-instancias/agregar-instancias';
import { Login } from './componentes/login/login';
import { authGuard } from './servicios/auth.guard';
import { Verificar } from './componentes/verificar/verificar';


export const routes: Routes = [
    { path: '', redirectTo: 'login', pathMatch: 'full' },
    { path: 'login', component: Login },
    {
        path: '',
        component: PublicLayout,
        children: [
            { path: 'catalogo', component: Catalogo, canActivate: [authGuard] },
            { path: 'verificar/:codigo', component: Verificar },
        ]
    },
    // Layout del Dashboard directo en la raíz de las secciones
    {
        path: '',
        component: DashboardLayout,
        canActivate: [authGuard], 
        children: [
            { path: 'programas', component: Programas },
            { path: 'instancias', component: Instancias },
            { path: 'agregar-programas/:origen', component: AgregarProgramas },
            { path: 'agregar-instancias/:origen', component: AgregarInstancias },
            { path: 'editar-programas/:origen/:id', component: AgregarProgramas },
            { path: 'editar-instancias/:origen/:id', component: AgregarInstancias },
        ],
    },
    { path: '**', redirectTo: 'login' },
];