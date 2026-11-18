import { Routes } from '@angular/router';
import { Catalogo } from './componentes/catalogo/catalogo';
import { PublicLayout } from './layouts/public-layout/public-layout';
import { DashboardLayout } from './layouts/dashboard-layout/dashboard-layout';
import { Programas as ProgramasComponent } from './componentes/programas/programas';
import { Instancias as InstanciasComponent } from './componentes/instancias/instancias';


export const routes: Routes = [
    // Ruta por defecto: catálogo público
    {
        path: '',
        component: PublicLayout,
        children: [
            { path: '', component: Catalogo },
        ]
    },
    // Layout del Dashboard directo en la raíz de las secciones
    {
        path: '',
        component: DashboardLayout,
        children: [
            { path: 'programas', component: ProgramasComponent },
            { path: 'instancias', component: InstanciasComponent },
        ]
    }
];