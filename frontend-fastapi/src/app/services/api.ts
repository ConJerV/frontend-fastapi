// src/app/services/api.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

/* ===================== Tipos / Interfaces ===================== */

export interface TokenResponse {
  access_token: string;
  token_type: string;
}
export interface ParamOpcion { codigo: string; valor: string; }

/* --------- Propuestas --------- */
export interface PropuestaDTO {
  id: number;
  anio: string;
  tipo: string;
  correlativo: number;
  cod_cliente: string;
  nombre_propuesta: string;            // descripción libre
  sponsor?: string | null;
  tiempo_estimado?: number | null;
  estado: string;
  fecha_estado: string;
  usuario_id?: number | null;
  eliminado?: boolean;
  nombre_auto?: string | null;         // puede o no venir del backend
}

export type PropuestaCreate = Partial<
  Pick<
    PropuestaDTO,
    'anio' | 'tipo' | 'correlativo' | 'cod_cliente' |
    'nombre_propuesta' | 'estado' | 'sponsor' | 'tiempo_estimado'
  >
>;

export interface PropuestaLite {
  id: number;
  nombre_propuesta: string;
  cod_cliente?: string;
  nombre_auto?: string | null;
}

/* --------- Proyectos --------- */
export type EstadoProyecto =
  | 'ANÁLISIS'
  | 'DESARROLLO'
  | 'DOCUMENTACIÓN'
  | 'GARANTÍA'
  | 'QA';

export interface ProyectoDTO {
  id: number;
  propuesta_id: number | null;
  fecha_inicio: string | null;
  fecha_termino: string | null;
  tipo_facturacion: string;
  estado: EstadoProyecto | string;
  fecha_estado: string | null;
  jp_cliente?: string | null;
  usuario_id?: number | null;
  eliminado?: boolean;
  anio?: string | null;
  nombre_propuesta?: string | null;
  nombre_auto?: string | null;
}

/* --------- Avances --------- */
export interface AvanceDTO {
  id: number;
  proyecto_id: number;
  fecha: string;                         // YYYY-MM-DD
  comentario?: string | null;
  estado: EstadoProyecto | string;       // lo define el backend
  usuario_id?: number | null;
  hito?: number | null;                  // 0..4 o null
}

export interface AvanceCreate {
  proyecto_id: number;
  fecha: string;
  comentario?: string | null;
  hito?: number | null;
}

export type AvancePatch = Partial<Pick<AvanceCreate,'fecha' | 'comentario' | 'hito'>>;

/* --------- Usuarios --------- */
export interface UsuarioLite {
  id: number;
  username: string;
}

/* --------- Equipo --------- */
export interface EquipoDTO {
  id: number;
  proyecto_id: number;
  usuario_id: number;
  usuario_nombre?: string;
  rol: string;
  dedicacion: number;        // 0..100
  fecha_desde: string;       // YYYY-MM-DD
  fecha_hasta: string;       // YYYY-MM-DD
  comentario?: string | null;
}

/* --------- Facturas --------- */
export interface FacturaDTO {
  id: number;
  proyecto_id: number;
  fecha: string;        // YYYY-MM-DD
  hito: string;
  estado: string;
  fecha_estado: string; // YYYY-MM-DD
  usuario_id?: number | null;
  anio?: string | null;
  nombre_propuesta?: string | null;
  nombre_auto?: string | null;
}

export type FacturaCreate = Omit<FacturaDTO, 'id' | 'usuario_id'>;

/* ===================== Servicio ===================== */

@Injectable({ providedIn: 'root' })
export class ApiService {
  private baseUrl = this.resolveBaseUrl();

  constructor(private http: HttpClient) {}

  /** Detecta la base URL sin depender de environments. */
  private resolveBaseUrl(): string {
    try {
      const qs = new URLSearchParams(window.location.search);
      const fromQuery = qs.get('api') || undefined;
      const fromStorage =
        localStorage.getItem('apiBase') ||
        sessionStorage.getItem('apiBase') ||
        undefined;

      let base = fromQuery || fromStorage;
      if (!base) {
        const host = window.location.hostname;
        const LOCAL = 'http://localhost:8081';
        const PROD  = 'http://186.64.122.150:8081';
        base = (host === 'localhost' || host === '127.0.0.1') ? LOCAL : PROD;
      }
      return base.replace(/\/+$/, '');
    } catch {
      return 'http://localhost:8081';
    }
  }

  // ---------- AUTH ----------
  login(username: string, password: string): Observable<TokenResponse> {
    const body = new HttpParams().set('username', username).set('password', password);
    return this.http.post<TokenResponse>(`${this.baseUrl}/login`, body, {
      headers: new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' }),
    });
  }

  private authHeaders(): HttpHeaders {
    const token =
      localStorage.getItem('token') ||
      sessionStorage.getItem('token') ||
      '';
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }

  // ---------- Parámetros ----------
  getParametros(tipo: string): Observable<ParamOpcion[]> {
    return this.http.get<ParamOpcion[]>(
      `${this.baseUrl}/parametros/${encodeURIComponent(tipo)}`,
      { headers: this.authHeaders() }
    );
  }

  // ---------- Propuestas ----------
  getPropuestas(incluirEliminado = false): Observable<PropuestaDTO[]> {
    const params = new HttpParams().set('incluir_eliminado', String(incluirEliminado));
    return this.http.get<PropuestaDTO[]>(
      `${this.baseUrl}/propuestas/`,
      { headers: this.authHeaders(), params }
    );
  }

  /** Para pantallas que solo necesitan id/nombre */
  getPropuestasLite(incluirEliminado = false): Observable<PropuestaLite[]> {
    const params = new HttpParams().set('incluir_eliminado', String(incluirEliminado));
    return this.http.get<PropuestaDTO[]>(
      `${this.baseUrl}/propuestas/`,
      { headers: this.authHeaders(), params }
    ) as unknown as Observable<PropuestaLite[]>;
  }

  postPropuesta(body: PropuestaCreate): Observable<PropuestaDTO> {
    return this.http.post<PropuestaDTO>(
      `${this.baseUrl}/propuestas/`,
      body,
      { headers: this.authHeaders().set('Content-Type', 'application/json') }
    );
  }

  patchPropuesta(id: number, parciales: Partial<PropuestaDTO>): Observable<PropuestaDTO> {
    return this.http.patch<PropuestaDTO>(
      `${this.baseUrl}/propuestas/${id}`,
      parciales,
      { headers: this.authHeaders().set('Content-Type', 'application/json') }
    );
  }

  softDeletePropuesta(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/propuestas/${id}`,
      { headers: this.authHeaders() }
    );
  }

  // ---------- Proyectos ----------
  getProyectos(incluirEliminado = false, soloMios = false): Observable<ProyectoDTO[]> {
    let params = new HttpParams().set('incluir_eliminado', String(incluirEliminado));
    if (soloMios) params = params.set('solo_mios', 'true');

    return this.http.get<ProyectoDTO[]>(
      `${this.baseUrl}/proyectos/`,
      { headers: this.authHeaders(), params }
    );
  }

  getMisProyectos(incluirEliminado = false): Observable<ProyectoDTO[]> {
    return this.getProyectos(incluirEliminado, true);
  }

  getProyecto(id: number): Observable<ProyectoDTO> {
    return this.http.get<ProyectoDTO>(
      `${this.baseUrl}/proyectos/${id}`,
      { headers: this.authHeaders() }
    );
  }

  createProyecto(p: Partial<ProyectoDTO>): Observable<ProyectoDTO> {
    return this.http.post<ProyectoDTO>(
      `${this.baseUrl}/proyectos/`,
      p,
      { headers: this.authHeaders().set('Content-Type', 'application/json') }
    );
  }

  patchProyecto(id: number, parciales: Partial<ProyectoDTO>): Observable<ProyectoDTO> {
    return this.http.patch<ProyectoDTO>(
      `${this.baseUrl}/proyectos/${id}`,
      parciales,
      { headers: this.authHeaders().set('Content-Type', 'application/json') }
    );
  }

  softDeleteProyecto(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/proyectos/${id}`,
      { headers: this.authHeaders() }
    );
  }

  // ---------- Avances ----------
  listarAvances(proyecto_id: number): Observable<AvanceDTO[]> {
    const params = new HttpParams().set('proyecto_id', String(proyecto_id));
    return this.http.get<AvanceDTO[]>(
      `${this.baseUrl}/avances/`,
      { headers: this.authHeaders(), params }
    );
  }

  crearAvance(body: AvanceCreate): Observable<AvanceDTO> {
    return this.http.post<AvanceDTO>(
      `${this.baseUrl}/avances/`,
      body,
      { headers: this.authHeaders().set('Content-Type', 'application/json') }
    );
  }

  patchAvance(id: number, parciales: AvancePatch): Observable<AvanceDTO> {
    const payload: any = {};
    if (parciales.fecha !== undefined) payload.fecha = parciales.fecha;
    if (parciales.comentario !== undefined) payload.comentario = parciales.comentario;
    if (parciales.hito !== undefined) payload.hito = parciales.hito;
    return this.http.patch<AvanceDTO>(
      `${this.baseUrl}/avances/${id}`,
      payload,
      { headers: this.authHeaders().set('Content-Type', 'application/json') }
    );
  }

  deleteAvance(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/avances/${id}`,
      { headers: this.authHeaders() }
    );
  }

  // ---------- Usuarios ----------
  getUsuarios(): Observable<UsuarioLite[]> {
    return this.http.get<UsuarioLite[]>(
      `${this.baseUrl}/usuarios/`,
      { headers: this.authHeaders() }
    );
  }

  // ---------- Equipo ----------
  getEquipos(proyectoId: number): Observable<EquipoDTO[]> {
    const params = new HttpParams().set('proyecto_id', String(proyectoId));
    return this.http.get<EquipoDTO[]>(
      `${this.baseUrl}/equipos/`,
      { headers: this.authHeaders(), params }
    );
  }

  createEquipo(payload: Partial<EquipoDTO>): Observable<EquipoDTO> {
    return this.http.post<EquipoDTO>(
      `${this.baseUrl}/equipos/`,
      payload,
      { headers: this.authHeaders().set('Content-Type', 'application/json') }
    );
  }

  patchEquipo(id: number, payload: Partial<EquipoDTO>): Observable<EquipoDTO> {
    return this.http.patch<EquipoDTO>(
      `${this.baseUrl}/equipos/${id}`,
      payload,
      { headers: this.authHeaders().set('Content-Type', 'application/json') }
    );
  }

  deleteEquipo(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/equipos/${id}`,
      { headers: this.authHeaders() }
    );
  }

  // ---------- Facturas ----------
  listarFacturas(proyectoId?: number): Observable<FacturaDTO[]> {
    let params: HttpParams | undefined = undefined;
    if (proyectoId != null) {
      params = new HttpParams().set('proyecto_id', String(proyectoId));
    }
    return this.http.get<FacturaDTO[]>(`${this.baseUrl}/facturas/`, {
      headers: this.authHeaders(),
      params
    });
  }

  crearFactura(body: FacturaCreate): Observable<FacturaDTO> {
    return this.http.post<FacturaDTO>(
      `${this.baseUrl}/facturas/`,
      body,
      { headers: this.authHeaders().set('Content-Type', 'application/json') }
    );
  }

  eliminarFactura(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/facturas/${id}`,
      { headers: this.authHeaders() }
    );
  }
}
