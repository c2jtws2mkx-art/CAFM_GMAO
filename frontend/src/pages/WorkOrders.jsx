// src/pages/WorkOrders.jsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { workOrdersService, propertiesService, usersService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import WorkOrderModal from '../components/WorkOrderModal';

const STATUS_LABELS   = { open: 'Abierta', assigned: 'Asignada', in_progress: 'En Progreso', completed: 'Completada', closed: 'Cerrada', cancelled: 'Cancelada' };
const PRIORITY_LABELS = { critical: '🔴 Crítica', high: '🟠 Alta', medium: '🟡 Media', low: '🟢 Baja' };
const TYPE_LABELS     = { corrective: '🔨 Correctiva', preventive: '🛡️ Preventiva', cleaning: '🧹 Limpieza', inspection: '🔍 Inspección' };

export default function WorkOrders() {
  const { isMinRole } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [workOrders, setWorkOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', work_type: '' });
  const [showModal, setShowModal] = useState(searchParams.get('new') === '1');
  const [properties, setProperties] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15, ...filters };
      Object.keys(params).forEach((k) => { if (!params[k]) delete params[k]; });
      const { data } = await workOrdersService.list(params);
      setWorkOrders(data.data);
      setTotal(data.total);
    } catch { toast.error('Error al cargar órdenes de trabajo'); }
    finally { setLoading(false); }
  }, [page, filters]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    propertiesService.list({}).then(({ data }) => setProperties(data.data));
  }, []);

  const handleFilter = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1); };

  const handleCreated = () => { setShowModal(false); load(); toast.success('Orden de trabajo creada'); };

  const totalPages = Math.ceil(total / 15);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Órdenes de Trabajo</h1>
          <p className="page-subtitle">{total} órdenes en total</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Nueva OT</button>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>
          <input
            className="search-input"
            placeholder="Buscar OTs..."
            value={filters.search}
            onChange={(e) => handleFilter('search', e.target.value)}
          />
        </div>
        <select className="filter-select" value={filters.status} onChange={(e) => handleFilter('status', e.target.value)}>
          <option value="">Todos los estados</option>
          {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select className="filter-select" value={filters.priority} onChange={(e) => handleFilter('priority', e.target.value)}>
          <option value="">Todas las prioridades</option>
          {Object.entries(PRIORITY_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select className="filter-select" value={filters.work_type} onChange={(e) => handleFilter('work_type', e.target.value)}>
          <option value="">Todos los tipos</option>
          {Object.entries(TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div className="loading-container"><div className="spinner" /></div>
        ) : workOrders.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <p className="empty-state-title">Sin órdenes de trabajo</p>
            <p className="empty-state-text">Usa los filtros o crea una nueva OT.</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Título</th>
                  <th>Propiedad</th>
                  <th>Tipo</th>
                  <th>Prioridad</th>
                  <th>Estado</th>
                  <th>Asignado a</th>
                  <th>Creada</th>
                </tr>
              </thead>
              <tbody>
                {workOrders.map((ot) => (
                  <tr key={ot.id} onClick={() => navigate(`/work-orders/${ot.id}`)}>
                    <td>
                      <div style={{ fontWeight: 500, color: 'var(--gray-900)', maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {ot.title}
                      </div>
                      {ot.asset_name && <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>🏗️ {ot.asset_name}</div>}
                    </td>
                    <td style={{ color: 'var(--gray-600)', fontSize: '0.8125rem' }}>{ot.property_name}</td>
                    <td><span style={{ fontSize: '0.8125rem' }}>{TYPE_LABELS[ot.work_type]}</span></td>
                    <td><span className={`badge badge-${ot.priority}`}>{PRIORITY_LABELS[ot.priority]}</span></td>
                    <td><span className={`badge badge-${ot.status}`}>{STATUS_LABELS[ot.status]}</span></td>
                    <td style={{ color: 'var(--gray-600)', fontSize: '0.8125rem' }}>{ot.assignee_name || '—'}</td>
                    <td style={{ color: 'var(--gray-500)', fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                      {format(new Date(ot.created_at), 'dd/MM/yy')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ padding: '16px 20px' }}>
            <div className="pagination">
              <span className="pagination-info">Mostrando {Math.min(15, total - (page-1)*15)} de {total}</span>
              <div className="pagination-controls">
                <button className="pagination-btn" onClick={() => setPage(p => p-1)} disabled={page === 1}>←</button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
                  <button key={p} className={`pagination-btn ${page === p ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
                ))}
                <button className="pagination-btn" onClick={() => setPage(p => p+1)} disabled={page === totalPages}>→</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <WorkOrderModal
          properties={properties}
          onClose={() => setShowModal(false)}
          onCreated={handleCreated}
        />
      )}
    </div>
  );
}
