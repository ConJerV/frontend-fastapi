import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  ApiService,
  AvanceDTO,
  AvanceCreate,
  AvancePatch,
  ProyectoDTO,
} from '../../services/api';

type AvanceRow = AvanceDTO & {
  hito?: number | null;           // 0..4 o null
  _edit?: boolean;
  _saving?: boolean;
};

@Component({
  selector: 'app-avance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './avance.html',
  styleUrls: ['./avance.css'],
})
export class AvanceComponent implements OnInit {
  // lista de proyectos cuando entras sin :id
  proyectos: ProyectoDTO[] = [];

  // id de proyecto si viene por ruta o por selector
  proyectoId: number | null = null;

  // grilla
  avances: AvanceRow[] = [];
  desdeRuta = false;

  // datos del proyecto (para validar fechas/estado)
  private proyInicio?: string;
  private proyTermino?: string;
  estadoProyectoActual = '';         // ← ahora solo string (ANALI, DESAR, QA, ...)

  // catálogo para mostrar label del estado
  estados: { codigo: string; valor: string }[] = [];

  // UI
  errorMsg = '';
  cargando = false;

  // Hitos de pago
  HITO_OPCIONES = [
    { codigo: 0, valor: 'Término Análisis (DDT)' },
    { codigo: 1, valor: 'Término Desarrollo' },
    { codigo: 2, valor: 'Término QA' },
    { codigo: 3, valor: 'Garantía' },
    { codigo: 4, valor: 'Documentación' },
  ];

  constructor(
    private api: ApiService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  async ngOnInit() {
    // carga catálogo de estados para mostrar label
    try {
      this.estados = await firstValueFrom(this.api.getParametros('proy_estado'));
    } catch { this.estados = []; }

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam && !isNaN(Number(idParam))) {
      this.proyectoId = Number(idParam);
      this.desdeRuta = true;
      this.cargarProyectoYAvances();
    } else {
      this.cargarProyectos();
    }
  }

  /* ===== Helpers ===== */
  estadoLabel(cod?: string | null) {
    const c = (cod || '').toString().toUpperCase();
    const e = this.estados.find(x => x.codigo === c);
    return (e?.valor ?? c) || '—';
  }

  private defaultFechaDentroDeRango(): string {
    const hoy = new Date();
    const toDate = (s?: string) => (s ? new Date(s) : hoy);
    const inicio  = toDate(this.proyInicio);
    const termino = toDate(this.proyTermino);
    const clampMs = Math.max(inicio.getTime(), Math.min(termino.getTime(), hoy.getTime()));
    return new Date(clampMs).toISOString().slice(0, 10);
  }

  volver(): void { this.router.navigate(['/proyectos']); }

  /* ===== Carga inicial ===== */
  private cargarProyectos(): void {
    this.api.getProyectos().subscribe({
      next: (ps) => (this.proyectos = ps || []),
      error: () => (this.errorMsg = 'No se pudieron cargar los proyectos.'),
    });
  }

  private cargarProyectoYAvances(): void {
    if (!this.proyectoId) return;
    this.cargando = true;
    this.api.getProyecto(this.proyectoId).subscribe({
      next: (p) => {
        this.proyInicio  = p?.fecha_inicio || undefined;
        this.proyTermino = p?.fecha_termino || undefined;
        this.estadoProyectoActual = (p?.estado || '').toString().toUpperCase(); // ← tal cual
        this.cargarAvances();
      },
      error: () => { this.cargando = false; this.errorMsg = 'No se pudo obtener el proyecto.'; }
    });
  }

  onProyectoChange(): void { this.cargarProyectoYAvances(); }

  cargarAvances(): void {
    if (!this.proyectoId) { this.avances = []; return; }
    this.api.listarAvances(this.proyectoId).subscribe({
      next: (data) => {
        this.avances = (data || []).map(a => ({
          ...a,
          estado: (a.estado || '').toString().toUpperCase(),  // ← sin normalizar
          _edit: false,
          _saving: false
        }));
        this.cargando = false;
      },
      error: (e) => {
        this.cargando = false;
        this.errorMsg = e?.error?.detail || 'No se pudieron cargar los avances.';
        this.avances = [];
      },
    });
  }

  /* ===== Edición ===== */
  activarEdicion(a: AvanceRow): void { a._edit = true; }
  desactivarEdicion(a: AvanceRow): void { a._edit = false; }

  autoGuardar(a: AvanceRow): void {
    if (!this.proyectoId) { this.errorMsg = 'Selecciona un proyecto primero.'; return; }

    // CREAR
    if (!a.id) {
      const body: AvanceCreate = {
        proyecto_id: this.proyectoId,
        fecha: a.fecha || this.defaultFechaDentroDeRango(),
        comentario: a.comentario || '',
        // estado NO se envía; lo pone el backend igual al del proyecto
        hito: a.hito ?? null,                 // si lo manejas desde avances
      };
      a._saving = true;
      this.api.crearAvance(body).subscribe({
        next: (created) => {
          Object.assign(a, {
            ...created,
            estado: (created.estado || '').toString().toUpperCase()
          });
          a._edit = false; a._saving = false;
          this.cargarAvances(); // refresco para ver facturas/hitos generados
        },
        error: (e) => {
          a._saving = false;
          this.errorMsg = e?.error?.detail || 'No se pudo crear el avance.';
        },
      });
      return;
    }

    // EDITAR
    const parcial: AvancePatch = {
      comentario: a.comentario,
      fecha: a.fecha,
      hito: a.hito ?? null,
    };

    a._saving = true;
    this.api.patchAvance(a.id, parcial).subscribe({
      next: (updated) => {
        Object.assign(a, {
          ...updated,
          estado: (updated.estado || '').toString().toUpperCase()
        });
        a._edit = false; a._saving = false;
      },
      error: (e) => {
        a._saving = false;
        this.errorMsg = e?.error?.detail || 'No se pudo guardar los cambios.';
      },
    });
  }

  eliminar(a: AvanceRow): void {
    if (!a.id) {
      this.avances = this.avances.filter((x) => x !== a);
      return;
    }
    if (!confirm('¿Eliminar avance?')) return;
    a._saving = true;
    this.api.deleteAvance(a.id).subscribe({
      next: () => this.cargarAvances(),
      error: () => { a._saving = false; this.errorMsg = 'No se pudo eliminar el avance.'; },
    });
  }

  agregarAvance(): void {
    if (!this.proyectoId) { this.errorMsg = 'Selecciona un proyecto primero.'; return; }
    const fecha = this.defaultFechaDentroDeRango();
    this.avances = [
      ...this.avances,
      {
        id: 0 as any, // temporal
        proyecto_id: this.proyectoId,
        fecha,
        comentario: '',
        hito: null,
        estado: this.estadoProyectoActual, // informativo (el back lo fijará igual)
        usuario_id: null,
        _edit: true,
        _saving: false,
      },
    ];
  }
}
