// src/app/components/facturas/facturas.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService, FacturaDTO, ProyectoDTO } from '../../services/api';

type NuevaFactura = {
  _isNew: true;
  _saving?: boolean;
  proyecto_id: number | null;
  fecha: string;        // YYYY-MM-DD
  hito: string;
  estado: string;
  fecha_estado: string; // YYYY-MM-DD
};

type ProyectoLiteForFact = Pick<ProyectoDTO, 'id' | 'nombre_propuesta' | 'nombre_auto'>;

@Component({
  selector: 'app-facturas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './facturas.html',
  styleUrls: ['./facturas.css'],
})
export class Facturas {
  // combos / datos
  proyectos: ProyectoLiteForFact[] = [];
  facturas: (FacturaDTO & { _saving?: boolean })[] = [];

  // filtro y fila nueva
  filtroProyectoId: number | null = null;
  nueva: NuevaFactura | null = null;

  // estados posibles (si los quieres fijos, cámbialos acá)
  estados: string[] = ['PENDIENTE', 'EMITIDA', 'PAGADA', 'ANULADA'];

  // ui
  loading = false;
  errorMsg = '';

  constructor(private api: ApiService) {}

  async ngOnInit() {
    this.loading = true;
    this.errorMsg = '';
    try {
      await this.cargarProyectos();
      await this.cargarFacturas();
    } catch (e) {
      console.error(e);
      this.errorMsg = 'Error cargando facturas';
    } finally {
      this.loading = false;
    }
  }

  // ========== CARGAS ==========
  private async cargarProyectos() {
    // Traemos proyectos (puedes decidir incluirEliminado = false / soloMios = false/true)
    const rows = await firstValueFrom(this.api.getProyectos(false, false));
    // Nos quedamos solo con lo que usamos en el selector/label
    this.proyectos = rows.map(p => ({
      id: p.id,
      nombre_propuesta: p.nombre_propuesta ?? null,
      nombre_auto: (p as any).nombre_auto ?? null,
    }));
  }

  async cargarFacturas() {
    const proyectoId = this.filtroProyectoId ?? undefined;
    const rows = await firstValueFrom(this.api.listarFacturas(proyectoId));
    this.facturas = rows.map(r => ({ ...r, _saving: false }));
  }

  // ========== LABELS ==========
  proyectoLabel(id: number | null): string {
    if (!id) return '—';
    const p = this.proyectos.find(x => x.id === id);
    return (p?.nombre_auto || p?.nombre_propuesta || `Proyecto ${id}`);
  }

  // ========== FILTRO ==========
  onFiltroProyectoChange() {
    this.cargarFacturas();
    // si el usuario crea una nueva y hay filtro, preselecciona ese proyecto
    if (this.nueva && !this.nueva.proyecto_id && this.filtroProyectoId) {
      this.nueva.proyecto_id = this.filtroProyectoId;
    }
  }

  // ========== CRUD NUEVA ==========
  agregarFila() {
    if (this.nueva) return; // evita 2 filas nuevas
    const hoy = new Date().toISOString().slice(0, 10);
    this.nueva = {
      _isNew: true,
      proyecto_id: this.filtroProyectoId ?? null!,
      fecha: hoy,
      hito: '',
      estado: 'PENDIENTE',
      fecha_estado: hoy,
    };
  }

  guardarNueva() {
    if (!this.nueva) return;

    // Validaciones mínimas
    if (!this.nueva.proyecto_id) {
      this.errorMsg = 'Selecciona un proyecto';
      return;
    }
    if (!this.nueva.fecha) {
      this.errorMsg = 'Selecciona la fecha';
      return;
    }

    const payload = {
      proyecto_id: Number(this.nueva.proyecto_id),
      fecha: this.nueva.fecha!,
      hito: (this.nueva.hito || '').toString().toUpperCase(),
      estado: (this.nueva.estado || '').toString().toUpperCase(),
      fecha_estado: this.nueva.fecha_estado!,
    };

    (this.nueva as any)._saving = true;
    this.api.crearFactura(payload).subscribe({
      next: () => {
        this.nueva = null;
        this.cargarFacturas();
      },
      error: (e) => {
        (this.nueva as any)._saving = false;
        this.errorMsg = e?.error?.detail || 'No se pudo crear la factura';
      },
    });
  }

  cancelarNueva() {
    this.nueva = null;
  }

  // ========== CRUD EXISTENTES ==========
  eliminarFila(row: FacturaDTO & { _saving?: boolean }) {
    if (!confirm('¿Eliminar factura?')) return;
    row._saving = true;
    this.api.eliminarFactura(row.id).subscribe({
      next: () => this.cargarFacturas(),
      error: (e) => {
        row._saving = false;
        this.errorMsg = e?.error?.detail || 'No se pudo eliminar';
      },
    });
  }
}
