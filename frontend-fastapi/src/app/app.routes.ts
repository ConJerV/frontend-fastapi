// src/app/app.routes.ts
import { Routes, provideRouter } from '@angular/router';
import { LoginComponent } from './components/login/login';
import { LayoutComponent } from './components/layout/layout';
import { DashboardComponent } from './components/dashboard/dashboard';
import { PropuestasComponent } from './components/propuestas/propuestas';
import { ProyectosComponent } from './components/proyectos/proyectos';
import { ReportesComponent } from './components/reportes/reportes';
import { ConfiguracionComponent } from './components/configuracion/configuracion';
import { authGuard } from './services/auth.guard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },

  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'propuestas', pathMatch: 'full' }, // ← inicio en Propuestas
      { path: 'dashboard', component: DashboardComponent },
      { path: 'propuestas', component: PropuestasComponent },
      { path: 'proyectos', component: ProyectosComponent },
      { path: 'reportes', component: ReportesComponent },
      { path: 'configuracion', component: ConfiguracionComponent },
      { path: 'avance',     loadComponent: () => import('./components/avance/avance').then(m => m.AvanceComponent) },
      { path: 'avance/:id', loadComponent: () => import('./components/avance/avance').then(m => m.AvanceComponent) },
      { path: 'equipo/:id', loadComponent: () => import('./components/equipo/equipo').then(m => m.Equipo) },
      { path: 'facturas',   loadComponent: () => import('./components/facturas/facturas').then(m => m.Facturas) },
    ],
  },

  { path: '**', redirectTo: '' },
];

export const AppRouting = provideRouter(routes);
