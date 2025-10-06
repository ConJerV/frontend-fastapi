import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { RouterModule } from '@angular/router';

import {
  ApiService,
  ProyectoDTO,
  ParamOpcion,
  PropuestaLite,
} from '../../services/api';

type ID = number;

/** Fila que usa la tabla (fechas como string YYYY-MM-DD y flags de UI) */
interface ProyectoUI {
  id: ID;
  propuesta_id: number | null;
  anio?: string | null;
  nombre_propuesta?: string | null;
  fecha_inicio: string | null;   // 'YYYY-MM-DD'
  fecha_termino: string | null;  // 'YYYY-MM-DD'
  tipo_facturacion: string;  // código (HITO, MENSUAL, …)
  estado: string;            // código (ANALI, DESAR, …) en MAYÚSCULAS
  fecha_estado: string | null;
  jp_cliente: string | null;
  nombre_auto?: string | null;

  _isNew?: boolean;
  _saving?: boolean;
  _error?: string | null;
  /** para edición inline */
  editing?: boolean;
  _snapshot?: ProyectoUI;
}

@Component({
  selector: 'app-proyectos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './proyectos.html',
  styleUrls: ['./proyectos.css'],
})
export class ProyectosComponent implements OnInit {
  // combos
  propuestasLite: PropuestaLite[] = [];
  tiposFact: ParamOpcion[] = [];
  estados: ParamOpcion[] = [];

  // datos
  proyectos: ProyectoUI[] = [];

  /** cambios por fila para PATCH */
  dirty: Record<ID, Partial<ProyectoDTO>> = {};

  loading = false;
  errorMsg = '';

  constructor(private api: ApiService) {}

  async ngOnInit() {
    this.loading = true;
    this.errorMsg = '';
    try {
      const [propuestas, tipos, ests] = await Promise.all([
        firstValueFrom(this.api.getPropuestasLite()),
        firstValueFrom(this.api.getParametros('tipo_fact')),
        // 🔁 Cambio importante: usar ESTADO_PROYECTO
        firstValueFrom(this.api.getParametros('ESTADO_PROYECTO')),
      ]);
      this.propuestasLite = propuestas;
      this.tiposFact = tipos;
      this.estados = ests;

      const rows = await firstValueFrom(this.api.getProyectos(false, true));
      this.proyectos = rows.map((r) => this.mapDtoToUi(r));
    } catch (e) {
      console.error(e);
      this.errorMsg = 'Error cargando proyectos';
    } finally {
      this.loading = false;
    }
  }

  // ========= Acciones UI =========

  /** Agrega una fila vacía al inicio */
  agregarFila() {
    const tempId = this.getTempId();
    const defTipo = (this.tiposFact[0]?.codigo || '').toUpperCase();
    const defEstado = (this.estados[0]?.codigo || '').toUpperCase();

    const nuevo: ProyectoUI = {
      id: tempId,
      propuesta_id: null,
      anio: null,
      nombre_propuesta: null,
      fecha_inicio: null,
      fecha_termino: null,
      tipo_facturacion: defTipo,
      estado: defEstado,
      fecha_estado: this.today(),
      jp_cliente: null,
      _isNew: true,
      _saving: false,
      _error: null,
      editing: true,
    };
    this.proyectos = [nuevo, ...this.proyectos];
  }

  editarFila(row: ProyectoUI) {
    if (row._isNew) return;
    row._snapshot = { ...row };
    row.editing = true;
  }

  cancelarFila(row: ProyectoUI) {
    if (row._isNew) {
      this.proyectos = this.proyectos.filter((p) => p.id !== row.id);
      return;
    }
    if (row._snapshot) {
      const idx = this.proyectos.findIndex((p) => p.id === row.id);
      if (idx >= 0) this.proyectos[idx] = { ...row._snapshot, editing: false, _snapshot: undefined };
    }
    delete this.dirty[row.id];
  }

  async eliminarFila(row: ProyectoUI) {
    await this.borrarFila(row);
  }

  onChange<K extends keyof ProyectoDTO>(row: ProyectoUI, field: K, value: ProyectoDTO[K]) {
    if (row._isNew) return; // los nuevos se guardan con POST
    if (!this.dirty[row.id]) this.dirty[row.id] = {};
    // Normaliza MAYÚSCULAS en códigos relevantes
    let val: any = value;
    if (field === 'estado' || field === 'tipo_facturacion') {
      val = (val || '').toString().toUpperCase();
      (row as any)[field] = val; // refleja en la UI
    }
    (this.dirty[row.id] as any)[field] = val;
  }

  async guardarNuevo(row: ProyectoUI) {
    if (!row._isNew) return;
    row._error = null;
    row._saving = true;
    try {
      if (!row.propuesta_id || !row.fecha_inicio || !row.fecha_termino) {
        throw new Error('Completa Propuesta, Fechas inicio/término');
      }

      const payload: Partial<ProyectoDTO> = {
        propuesta_id: row.propuesta_id!,
        fecha_inicio: row.fecha_inicio!,
        fecha_termino: row.fecha_termino!,
        tipo_facturacion: (row.tipo_facturacion || this.tiposFact[0]?.codigo || '').toUpperCase(),
        estado: (row.estado || this.estados[0]?.codigo || '').toUpperCase(),
        fecha_estado: row.fecha_estado || this.today(),
        jp_cliente: row.jp_cliente ?? null,
      };

      const creado = (await firstValueFrom(this.api.createProyecto(payload))) as ProyectoDTO;
      const idx = this.proyectos.findIndex((p) => p.id === row.id);
      if (idx >= 0) this.proyectos[idx] = { ...this.mapDtoToUi(creado), editing: false };
    } catch (err) {
      console.error(err);
      row._error = 'No se pudo guardar el proyecto';
    } finally {
      row._saving = false;
    }
  }

  async guardarFila(row: ProyectoUI) {
    row._error = null;
    const patch = this.dirty[row.id];
    if (!patch || Object.keys(patch).length === 0) {
      row.editing = false;
      return;
    }

    row._saving = true;
    try {
      const body: Partial<ProyectoDTO> = {};

      if (patch.propuesta_id !== undefined) body.propuesta_id = patch.propuesta_id;
      if (patch.fecha_inicio !== undefined) body.fecha_inicio = patch.fecha_inicio;
      if (patch.fecha_termino !== undefined) body.fecha_termino = patch.fecha_termino;
      if (patch.tipo_facturacion !== undefined) body.tipo_facturacion = (patch.tipo_facturacion || '').toString().toUpperCase();
      if (patch.estado !== undefined) body.estado = (patch.estado || '').toString().toUpperCase();
      if (patch.jp_cliente !== undefined) body.jp_cliente = patch.jp_cliente;

      const actualizado = (await firstValueFrom(this.api.patchProyecto(row.id, body))) as ProyectoDTO;

      const idx = this.proyectos.findIndex((p) => p.id === row.id);
      if (idx >= 0) this.proyectos[idx] = { ...this.mapDtoToUi(actualizado), editing: false };

      delete this.dirty[row.id];
    } catch (err) {
      console.error(err);
      row._error = 'No se pudo guardar el proyecto';
    } finally {
      row._saving = false;
    }
  }

  // ========= Backend helpers =========

  private async borrarFila(row: ProyectoUI) {
    if (row._isNew) {
      this.proyectos = this.proyectos.filter((p) => p.id !== row.id);
      return;
    }
    row._saving = true;
    row._error = null;
    try {
      await firstValueFrom(this.api.softDeleteProyecto(row.id));
      this.proyectos = this.proyectos.filter((p) => p.id !== row.id);
      delete this.dirty[row.id];
    } catch (err) {
      console.error(err);
      row._error = 'No se pudo eliminar el proyecto';
    } finally {
      row._saving = false;
    }
  }

  // ========= Mappers & util =========

  private mapDtoToUi(d: ProyectoDTO): ProyectoUI {
    return {
      id: d.id,
      propuesta_id: d.propuesta_id,
      anio: (d as any).anio ?? null,
      nombre_propuesta: (d as any).nombre_propuesta ?? null,
      nombre_auto: (d as any).nombre_auto ?? null,
      fecha_inicio: this.fmtDate(d.fecha_inicio),
      fecha_termino: this.fmtDate(d.fecha_termino),
      tipo_facturacion: (d.tipo_facturacion || '').toUpperCase(),
      estado: (d.estado || '').toUpperCase(),
      fecha_estado: this.fmtDate(d.fecha_estado),
      jp_cliente: d.jp_cliente ?? null,
      _isNew: false,
      _saving: false,
      _error: null,
      editing: false,
    };
  }

  private fmtDate(v: string | null | undefined): string | null {
    if (!v) return null;
    const t = v.toString();
    return t.length >= 10 ? t.slice(0, 10) : t;
  }

  private today(): string {
    const d = new Date();
    const mm = `${d.getMonth() + 1}`.padStart(2, '0');
    const dd = `${d.getDate()}`.padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  private getTempId(): number {
    const minNeg = this.proyectos.reduce((acc, p) => Math.min(acc, p.id), 0);
    return Math.min(minNeg - 1, -1);
  }

  // ========= Labels para el template =========

  propuestaLabel(id: number | null): string {
  if (!id) return '—';
  const p = this.propuestasLite.find(x => x.id === id);
  return (p?.nombre_auto || p?.nombre_propuesta || String(id));
  }


  tipoFactLabel(cod: string): string {
    const f = this.tiposFact.find((x) => x.codigo === cod);
    return f?.valor ?? cod;
  }

  estadoLabel(cod: string): string {
    const e = this.estados.find((x) => x.codigo === cod);
    return e?.valor ?? cod;
  }
}
