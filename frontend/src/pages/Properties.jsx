// src/pages/Properties.jsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { propertiesService } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Properties() {
  const { isMinRole } = useAuth();
  const navigate = useNavigate();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', address: '', city: '', country: 'Spain', description: '', bedrooms: '', bathrooms: '', surface_m2: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await propertiesService.list({ search });
      setProperties(data.data);
    } finally { setLoading(false); }
  }, [search]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('El nombre es obligatorio');
    setSaving(true);
    try {
      await propertiesService.create({ ...form, bedrooms: parseInt(form.bedrooms) || 0, bathrooms: parseInt(form.bathrooms) || 0, surface_m2: parseFloat(form.surface_m2) || null });
      toast.success('Propiedad creada');
      setShowModal(false);
      setForm({ name: '', address: '', city: '', country: 'Spain', description: '', bedrooms: '', bathrooms: '', surface_m2: '' });
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
    finally { setSaving(false); }
  };

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Propiedades</h1>
          <p className="page-subtitle">{properties.length} propiedades registradas</p>
        </div>
        <div className="page-actions">
          {isMinRole('facility_manager') && <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Nueva Propiedad</button>}
        </div>
      </div>

      <div className="filters-bar">
        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>
          <input className="search-input" placeholder="Buscar propiedades..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <div className="loading-container"><div className="spinner" /></div>
      ) : properties.length === 0 ? (
        <div className="empty-state"><div className="empty-state-icon">🏡</div><p className="empty-state-title">Sin propiedades</p><p className="empty-state-text">Crea tu primera propiedad.</p></div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 20 }}>
          {properties.map((p) => (
            <div key={p.id} className="card property-card" onClick={() => navigate(`/properties/${p.id}`)} style={{ cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--gray-900)', marginBottom: 4 }}>{p.name}</h3>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--gray-500)' }}>📍 {[p.address, p.city].filter(Boolean).join(', ')}</p>
                </div>
                <span className={`badge badge-${p.status}`}>{p.status === 'active' ? '✅ Activa' : '⛔ Inactiva'}</span>
              </div>

              {p.description && <p style={{ fontSize: '0.875rem', color: 'var(--gray-600)', marginBottom: 16, lineHeight: 1.5 }}>{p.description}</p>}

              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 16 }}>
                {p.bedrooms > 0 && <span style={{ fontSize: '0.8125rem', color: 'var(--gray-500)' }}>🛏️ {p.bedrooms} hab.</span>}
                {p.bathrooms > 0 && <span style={{ fontSize: '0.8125rem', color: 'var(--gray-500)' }}>🚿 {p.bathrooms} baños</span>}
                {p.surface_m2 && <span style={{ fontSize: '0.8125rem', color: 'var(--gray-500)' }}>📐 {p.surface_m2}m²</span>}
              </div>

              <div style={{ display: 'flex', gap: 16, paddingTop: 14, borderTop: '1px solid var(--gray-100)' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--primary)' }}>{p.asset_count || 0}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>Activos</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: p.open_work_orders > 0 ? 'var(--danger)' : 'var(--success)' }}>{p.open_work_orders || 0}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>OTs Abiertas</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">🏡 Nueva Propiedad</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Nombre <span className="required">*</span></label>
                  <input name="name" className="form-control" value={form.name} onChange={handleChange} placeholder="Villa Casa Azul" required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Dirección</label>
                    <input name="address" className="form-control" value={form.address} onChange={handleChange} placeholder="Calle del Mar, 12" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Ciudad</label>
                    <input name="city" className="form-control" value={form.city} onChange={handleChange} placeholder="Marbella" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Dormitorios</label>
                    <input name="bedrooms" type="number" className="form-control" value={form.bedrooms} onChange={handleChange} min="0" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Baños</label>
                    <input name="bathrooms" type="number" className="form-control" value={form.bathrooms} onChange={handleChange} min="0" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Superficie (m²)</label>
                    <input name="surface_m2" type="number" className="form-control" value={form.surface_m2} onChange={handleChange} step="0.01" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Descripción</label>
                  <textarea name="description" className="form-control" rows={3} value={form.description} onChange={handleChange} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creando...' : '✓ Crear Propiedad'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
