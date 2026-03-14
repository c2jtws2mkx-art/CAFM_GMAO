// src/pages/Assets.jsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { assetsService, propertiesService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const CRITICALITY_LABELS = { critical: '🔴 Crítico', high: '🟠 Alto', medium: '🟡 Medio', low: '🟢 Bajo' };
const STATUS_LABELS = { active: '✅ Activo', maintenance: '🔧 Mantenimiento', inactive: '⛔ Inactivo' };

function AssetTree({ nodes, level = 0, onSelect }) {
  if (!nodes || nodes.length === 0) return null;
  return (
    <div style={{ paddingLeft: level > 0 ? 20 : 0 }}>
      {nodes.map((node) => (
        <div key={node.id}>
          <div
            className="asset-tree-item"
            style={{ paddingLeft: 12 + level * 16 }}
            onClick={() => onSelect(node)}
          >
            <span className="asset-tree-icon">
              {node.children?.length > 0 ? '📁' : '🔩'}
            </span>
            <span className="asset-tree-name">{node.name}</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--gray-400)', marginLeft: 'auto', paddingRight: 12 }}>
              {node.asset_type}
            </span>
            <span className={`badge badge-${node.status}`} style={{ fontSize: '0.7rem' }}>
              {STATUS_LABELS[node.status]}
            </span>
          </div>
          {node.children?.length > 0 && <AssetTree nodes={node.children} level={level + 1} onSelect={onSelect} />}
        </div>
      ))}
    </div>
  );
}

export default function Assets() {
  const { isMinRole } = useAuth();
  const navigate = useNavigate();
  const [tree, setTree] = useState([]);
  const [flat, setFlat] = useState([]);
  const [properties, setProperties] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState(''); // '' means ALL
  const [viewMode, setViewMode] = useState('tree');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ property_id: '', name: '', asset_type: '', description: '', criticality: 'medium', status: 'active' });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    propertiesService.list({}).then(({ data }) => {
      setProperties(data.data);
    });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = selectedProperty ? { property_id: selectedProperty } : {};
      const [treeRes, flatRes] = await Promise.all([
        assetsService.tree(selectedProperty || ''),
        assetsService.list(q),
      ]);
      setTree(treeRes.data.data);
      setFlat(flatRes.data.data);
    } finally { setLoading(false); }
  }, [selectedProperty]);

  useEffect(() => { load(); }, [load]);

  const filteredFlat = flat.filter((a) => a.name.toLowerCase().includes(search.toLowerCase()) || a.asset_type?.toLowerCase().includes(search.toLowerCase()));

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await assetsService.create(form);
      toast.success('Activo creado');
      setShowModal(false);
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
    finally { setCreating(false); }
  };

  const openCreateModal = () => {
    // If viewing 'all', default to the first property in the form. If viewing a specific property, lock it.
    const defaultPropId = selectedProperty || (properties.length > 0 ? properties[0].id : '');
    setForm({ property_id: defaultPropId, name: '', asset_type: '', description: '', criticality: 'medium', status: 'active' });
    setShowModal(true);
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Activos</h1>
          <p className="page-subtitle">{selectedProperty ? 'Árbol jerárquico de activos por propiedad' : 'Todos los activos del sistema'}</p>
        </div>
        <div className="page-actions">
          <button className={`btn ${viewMode === 'tree' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setViewMode('tree')}>🌳 Árbol</button>
          <button className={`btn ${viewMode === 'list' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setViewMode('list')}>📋 Lista</button>
          {isMinRole('technician') && <button className="btn btn-primary" onClick={openCreateModal}>+ Nuevo Activo</button>}
        </div>
      </div>

      <div className="filters-bar">
        <select className="filter-select" value={selectedProperty} onChange={(e) => setSelectedProperty(e.target.value)}>
          <option value="">Todas las propiedades</option>
          {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>
          <input className="search-input" placeholder="Buscar activos..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <div className="loading-container"><div className="spinner" /></div>
      ) : viewMode === 'tree' ? (
        <div className="card" style={{ padding: 0 }}>
          <div className="card-header" style={{ padding: '16px 20px' }}>
            <h3 className="card-title">🏗️ Árbol de Activos</h3>
          </div>
          {tree.length === 0
            ? <div className="empty-state"><div className="empty-state-icon">🏗️</div><p className="empty-state-title">Sin activos</p></div>
            : <AssetTree nodes={tree} onSelect={(a) => navigate(`/assets/${a.id}`)} />
          }
        </div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-container">
            <table>
              <thead>
                <tr><th>Nombre</th><th>Tipo</th><th>Criticidad</th><th>Estado</th><th>Próximo Mant.</th></tr>
              </thead>
              <tbody>
                {filteredFlat.map((a) => (
                  <tr key={a.id} onClick={() => navigate(`/assets/${a.id}`)}>
                    <td><span style={{ fontWeight: 500 }}>{a.name}</span><br /><span style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>{a.brand} {a.model}</span></td>
                    <td style={{ color: 'var(--gray-600)', fontSize: '0.8125rem' }}>{a.asset_type}</td>
                    <td><span className={`badge badge-${a.criticality}`}>{CRITICALITY_LABELS[a.criticality]}</span></td>
                    <td><span className={`badge badge-${a.status}`}>{STATUS_LABELS[a.status]}</span></td>
                    <td style={{ fontSize: '0.8125rem', color: a.next_maintenance_date ? 'var(--gray-700)' : 'var(--gray-400)' }}>
                      {a.next_maintenance_date ? new Date(a.next_maintenance_date).toLocaleDateString('es-ES') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal modal-sm">
            <div className="modal-header">
              <h2 className="modal-title">🏗️ Nuevo Activo</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Propiedad <span className="required">*</span></label>
                  <select className="form-control" value={form.property_id} onChange={(e) => setForm((f) => ({ ...f, property_id: e.target.value }))} required>
                    {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Nombre <span className="required">*</span></label>
                  <input className="form-control" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Bomba de circulación" required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Tipo</label>
                    <input className="form-control" value={form.asset_type} onChange={(e) => setForm((f) => ({ ...f, asset_type: e.target.value }))} placeholder="hvac, pump, electrical..." />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Criticidad</label>
                    <select className="form-control" value={form.criticality} onChange={(e) => setForm((f) => ({ ...f, criticality: e.target.value }))}>
                      <option value="critical">🔴 Crítica</option>
                      <option value="high">🟠 Alta</option>
                      <option value="medium">🟡 Media</option>
                      <option value="low">🟢 Baja</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Descripción</label>
                  <textarea className="form-control" rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={creating}>{creating ? 'Creando...' : '✓ Crear'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .asset-tree-item { display: flex; align-items: center; gap: 10px; padding: 10px 12px; cursor: pointer; border-bottom: 1px solid var(--gray-50); transition: var(--transition); }
        .asset-tree-item:hover { background: var(--gray-50); }
        .asset-tree-icon { font-size: 1rem; flex-shrink: 0; }
        .asset-tree-name { font-size: 0.875rem; font-weight: 500; color: var(--gray-800); flex: 1; }
      `}</style>
    </div>
  );
}
