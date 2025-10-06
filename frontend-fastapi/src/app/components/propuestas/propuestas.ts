import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService, ParamOpcion, PropuestaDTO, PropuestaCreate } from '../../services/api';

type ID = number;

type PropuestaUI = {
  id?: ID;
  anio?: string | null;
  correlativo?: number | null;
  cod_cliente: string | null;
  nombre_propuesta: string;   // descripción libre
  tipo: string | null;        // PROY / CON / ASE (catálogo prop_tipo)
  estado: string | null;      // catálogo prop_estado (guardamos código tal cual)
  sponsor?: string | null;
  tiempo_estimado?: number | null;

  // visual
  nombre_auto?: string | null;

  // flags UI
  editing?: boolean;
  _saving?: boolean;
};

@Component({
  selector: 'app-propuestas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './propuestas.html',
  styleUrls: ['./propuestas.css'],
})
export class PropuestasComponent implements OnInit {
  private api = inject(ApiService);

  // combos
  clientes: ParamOpcion[] = [];
  estados: ParamOpcion[] = [];   // prop_estado
  propTipos: ParamOpcion[] = []; // prop_tipo (PROY, CON, ASE)

  // datos
  propuestas: PropuestaUI[] = [];

  // ui
  filtro = '';
  cargando = false;
  errorMsg = '';

  async ngOnInit() {
    this.cargando = true;
    this.errorMsg = '';
    try {
      const [clientes, estados, tipos, rows] = await Promise.all([
        firstValueFrom(this.api.getParametros('cliente')),
        firstValueFrom(this.api.getParametros('prop_estado')),
        firstValueFrom(this.api.getParametros('prop_tipo')),
        firstValueFrom(this.api.getPropuestas(false)),
      ]);
      this.clientes = clientes;
      this.estados = estados;
      this.propTipos = tipos;

      this.propuestas = rows.map((r) => this.mapDtoToUi(r));
    } catch (e: any) {
      console.error(e);
      this.errorMsg = 'Error cargando propuestas';
    } finally {
      this.cargando = false;
    }
  }

  // ========= Mappers =========
  private mapDtoToUi(r: PropuestaDTO): PropuestaUI {
    return {
      id: r.id,
      anio: r.anio ?? null,
      correlativo: r.correlativo ?? null,
      cod_cliente: r.cod_cliente ?? null,
      nombre_propuesta: r.nombre_propuesta ?? '',
      tipo: (r.tipo ?? '').toString().toUpperCase() || null, // PROY/CON/ASE
      estado: (r.estado ?? '').toString(),                   // código tal cual
      sponsor: r.sponsor ?? null,
      tiempo_estimado: r.tiempo_estimado ?? null,
      nombre_auto: (r as any).nombre_auto ?? null,
      editing: false,
      _saving: false,
    };
  }

  // ========= Helpers visuales =========
  /** público para usar en el template */
  buildNombreAuto(p: Partial<PropuestaUI>): string {
    const anio = (p.anio ?? '').toString();
    const tipo = (p.tipo ?? this.propTipos[0]?.codigo ?? 'PROY').toString().toUpperCase();
    const corr = String(p.correlativo ?? 0).padStart(4, '0');
    const cli  = (p.cod_cliente ?? '').toString().toUpperCase();
    return `PROP_${anio}_${tipo}_${corr}_${cli}`;
  }

  clienteLabel(cod: string | null): string {
    if (!cod) return '—';
    return this.clientes.find(c => c.codigo === cod)?.valor ?? cod;
  }

  tipoLabel(cod: string | null): string {
    if (!cod) return '—';
    return this.propTipos.find(t => t.codigo === cod)?.valor ?? cod;
  }

  estadoLabel(cod: string | null): string {
    if (!cod) return '—';
    return this.estados.find(e => e.codigo === cod)?.valor ?? cod;
  }

  // ========= Acciones UI =========
  agregarFila() {
    const anioDef = String(new Date().getFullYear());
    const tipoDef = this.propTipos[0]?.codigo ?? 'PROY';

    const nuevo: PropuestaUI = {
      anio: anioDef,
      correlativo: 0,                 // el back recalcula si aplica
      cod_cliente: null,
      nombre_propuesta: '',
      tipo: tipoDef,
      estado: this.estados[0]?.codigo ?? '',
      sponsor: null,
      tiempo_estimado: null,
      nombre_auto: this.buildNombreAuto({ anio: anioDef, tipo: tipoDef, correlativo: 0, cod_cliente: null }),
      editing: true,
      _saving: false,
    };
    this.propuestas = [nuevo, ...this.propuestas];
  }

  editarFila(row: PropuestaUI) {
    row.editing = true;
  }

  cancelarFila(row: PropuestaUI) {
    if (!row.id) {
      // descartar la fila nueva
      this.propuestas = this.propuestas.filter(p => p !== row);
      return;
    }
    // recargar desde API esta fila para “volver atrás”
    this.api.getPropuestas().subscribe({
      next: (list) => {
        const f = list.find(x => x.id === row.id);
        if (!f) return;
        const idx = this.propuestas.findIndex(p => p.id === row.id);
        if (idx >= 0) this.propuestas[idx] = { ...this.mapDtoToUi(f), editing: false };
      },
      error: () => { row.editing = false; },
    });
  }

  onChange<K extends keyof PropuestaUI>(row: PropuestaUI, field: K, value: PropuestaUI[K]) {
    (row as any)[field] = value;
  }

  // ========= Guardar =========
  guardarFila(row: PropuestaUI) {
    row._saving = true;
    this.errorMsg = '';

    // normalizaciones
    const anio = (row.anio ?? String(new Date().getFullYear())).toString();
    const tipo = (row.tipo ?? this.propTipos[0]?.codigo ?? 'PROY').toString().toUpperCase(); // PROY/CON/ASE
    const bodyBase = {
      anio,
      tipo,
      correlativo: row.correlativo ?? 0,
      cod_cliente: row.cod_cliente ?? null,
      nombre_propuesta: (row.nombre_propuesta || '').trim(),
      estado: (row.estado || '').toString(),
      sponsor: (row.sponsor || null) as any,
      tiempo_estimado: (row.tiempo_estimado ?? null) as any,
    };

    if (!row.id) {
      // CREATE
      const payload: PropuestaCreate = bodyBase as PropuestaCreate;
      this.api.postPropuesta(payload).subscribe({
        next: (creado) => {
          const idx = this.propuestas.findIndex(p => p === row);
          if (idx >= 0) this.propuestas[idx] = { ...this.mapDtoToUi(creado), editing: false };
          row._saving = false;
        },
        error: (e) => {
          row._saving = false;
          this.errorMsg = e?.error?.detail || 'No se pudo crear la propuesta';
        }
      });
      return;
    }

    // PATCH
    const payload: Partial<PropuestaDTO> = bodyBase as Partial<PropuestaDTO>;
    this.api.patchPropuesta(row.id!, payload).subscribe({
      next: (act) => {
        const i = this.propuestas.findIndex(x => x.id === row.id);
        if (i >= 0) this.propuestas[i] = { ...this.mapDtoToUi(act), editing: false };
        row._saving = false;
      },
      error: (e) => {
        row._saving = false;
        this.errorMsg = e?.error?.detail || 'No se pudo guardar la propuesta';
      }
    });
  }

  eliminarFila(row: PropuestaUI) {
    if (!row.id) {
      this.propuestas = this.propuestas.filter(p => p !== row);
      return;
    }
    if (!confirm('¿Eliminar propuesta?')) return;

    row._saving = true;
    this.api.softDeletePropuesta(row.id).subscribe({
      next: () => {
        this.propuestas = this.propuestas.filter(p => p.id !== row.id);
      },
      error: (e) => {
        row._saving = false;
        this.errorMsg = e?.error?.detail || 'No se pudo eliminar';
      }
    });
  }

  // ========= Filtro =========
  get lista(): PropuestaUI[] {
    const f = this.filtro.trim().toLowerCase();
    if (!f) return this.propuestas;

    const cli = (c: string | null) => this.clientes.find(x => x.codigo === c)?.valor?.toLowerCase() ?? '';
    const tip = (t: string | null) => this.propTipos.find(x => x.codigo === t)?.valor?.toLowerCase() ?? '';
    const est = (e: string | null) => this.estados.find(x => x.codigo === e)?.valor?.toLowerCase() ?? '';

    return this.propuestas.filter(p =>
      (p.nombre_propuesta || '').toLowerCase().includes(f) ||
      cli(p.cod_cliente).includes(f) ||
      tip(p.tipo).includes(f) ||
      est(p.estado).includes(f) ||
      String(p.tiempo_estimado ?? '').includes(f)
    );
  }
}
