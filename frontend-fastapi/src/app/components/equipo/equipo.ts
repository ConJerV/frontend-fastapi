import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  ApiService,
  EquipoDTO,
  UsuarioLite,
} from '../../services/api';

type ID = number;

interface EquipoUI extends Omit<EquipoDTO, 'fecha_desde'|'fecha_hasta'> {
  fecha_desde: string;  // YYYY-MM-DD
  fecha_hasta: string;  // YYYY-MM-DD
  _isNew?: boolean;
  _saving?: boolean;
  _edit?: boolean;
  _error?: string | null;
  _snapshot?: EquipoUI;
}

@Component({
  selector: 'app-equipo',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './equipo.html',
  styleUrls: ['./equipo.css'],
})
export class Equipo implements OnInit {
  proyectoId!: number;
  equipos: EquipoUI[] = [];
  usuarios: UsuarioLite[] = [];

  errorMsg = '';
  loading = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private api: ApiService
  ) {}

  ngOnInit(): void {
    this.proyectoId = +(this.route.snapshot.paramMap.get('id') || 0);
    if (!this.proyectoId) {
      this.errorMsg = 'Proyecto no válido';
      return;
    }
    this.cargarDatos();
  }

  async cargarDatos() {
    this.loading = true; this.errorMsg = '';
    try {
      const [equipo, usuarios] = await Promise.all([
        this.api.getEquipos(this.proyectoId).toPromise(),
        this.api.getUsuarios().toPromise(),
      ]);
      this.usuarios = usuarios || [];
      this.equipos = (equipo || []).map(e => this.toUI(e));
    } catch (e: any) {
      console.error(e);
      this.errorMsg = e?.error?.detail || 'Error cargando equipo';
    } finally {
      this.loading = false;
    }
  }

  toUI(e: EquipoDTO): EquipoUI {
    const fmt = (v: string) => (v?.length >= 10 ? v.slice(0,10) : v);
    return {
      ...e,
      fecha_desde: fmt(e.fecha_desde),
      fecha_hasta: fmt(e.fecha_hasta),
      _isNew: false,
      _saving: false,
      _edit: false,
      _error: null,
    };
  }

  // -------- UI helpers --------
  usuarioLabel(id: number | null | undefined) {
    if (!id) return '—';
    const u = this.usuarios.find(x => x.id === id);
    return u?.username || `${id}`;
  }

  agregarFila() {
    const nuevo: EquipoUI = {
      id: this.tempId(),
      proyecto_id: this.proyectoId,
      usuario_id: this.usuarios[0]?.id || 0,
      usuario_nombre: undefined,
      rol: 'DEV',
      dedicacion: 50,
      fecha_desde: this.today(),
      fecha_hasta: this.today(),
      comentario: '',
      _isNew: true,
      _edit: true,
      _saving: false,
      _error: null,
    };
    this.equipos = [nuevo, ...this.equipos];
  }

  editarFila(r: EquipoUI) {
    if (r._isNew) return;
    r._snapshot = { ...r };
    r._edit = true;
  }

  cancelarFila(r: EquipoUI) {
    if (r._isNew) {
      this.equipos = this.equipos.filter(x => x.id !== r.id);
      return;
    }
    if (r._snapshot) {
      const i = this.equipos.findIndex(x => x.id === r.id);
      if (i >= 0) this.equipos[i] = { ...r._snapshot, _edit: false, _snapshot: undefined };
    } else {
      r._edit = false;
    }
  }

  async guardarNuevo(r: EquipoUI) {
    r._saving = true; r._error = null;
    try {
      if (!r.usuario_id) throw new Error('Seleccione usuario');
      if (r.dedicacion < 0 || r.dedicacion > 100) throw new Error('Dedicación 0..100');

      const payload = {
        proyecto_id: this.proyectoId,
        usuario_id: r.usuario_id,
        rol: (r.rol || '').toUpperCase(),
        dedicacion: +r.dedicacion,
        fecha_desde: r.fecha_desde,
        fecha_hasta: r.fecha_hasta,
        comentario: r.comentario || null,
      };
      const creado = await this.api.createEquipo(payload).toPromise();
      // reemplazar fila temporal por la real
      const idx = this.equipos.findIndex(x => x.id === r.id);
      if (idx >= 0) this.equipos[idx] = { ...this.toUI(creado!), _edit: false };
    } catch (e: any) {
      console.error(e);
      r._error = e?.error?.detail || 'No se pudo guardar el integrante';
    } finally {
      r._saving = false;
    }
  }

  async guardarFila(r: EquipoUI) {
    r._saving = true; r._error = null;
    try {
      const payload: any = {
        usuario_id: r.usuario_id,
        rol: (r.rol || '').toUpperCase(),
        dedicacion: +r.dedicacion,
        fecha_desde: r.fecha_desde,
        fecha_hasta: r.fecha_hasta,
        comentario: r.comentario || null,
      };
      const up = await this.api.patchEquipo(r.id, payload).toPromise();
      const idx = this.equipos.findIndex(x => x.id === r.id);
      if (idx >= 0) this.equipos[idx] = { ...this.toUI(up!), _edit: false };
    } catch (e: any) {
      console.error(e);
      r._error = e?.error?.detail || 'No se pudo actualizar';
    } finally {
      r._saving = false;
    }
  }

  async eliminarFila(r: EquipoUI) {
    if (r._isNew) {
      this.equipos = this.equipos.filter(x => x.id !== r.id);
      return;
    }
    r._saving = true; r._error = null;
    try {
      await this.api.deleteEquipo(r.id).toPromise();
      this.equipos = this.equipos.filter(x => x.id !== r.id);
    } catch (e: any) {
      console.error(e);
      r._error = e?.error?.detail || 'No se pudo eliminar';
    } finally {
      r._saving = false;
    }
  }

  volver() {
    this.router.navigate(['/proyectos']);
  }

  // -------- utils --------
  private today() {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }
  private tempId(): number {
    const min = this.equipos.reduce((acc, x) => Math.min(acc, x.id), 0);
    return Math.min(min - 1, -1);
  }
}
