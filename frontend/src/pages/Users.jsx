// src/pages/Users.jsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { usersService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const ROLE_LABELS  = { admin: '🔑 Admin', facility_manager: '👔 Manager', technician: '🔧 Técnico', cleaner: '🧹 Limpieza', guest: '👤 Huésped' };
const ROLE_COLORS  = { admin: 'danger', facility_manager: 'primary', technician: 'warning', cleaner: 'success', guest: '' };

export default function Users() {
  const { user: me, hasRole } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', role: '', is_active: '' });
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', password: '', role: 'technician', phone_number: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { ...filters };
      Object.keys(params).forEach((k) => { if (!params[k] && params[k] !== false) delete params[k]; });
      const { data } = await usersService.list(params);
      setUsers(data.data);
      setTotal(data.total);
    } catch { toast.error('Error al cargar usuarios'); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return toast.error('Email y contraseña obligatorios');
    setSaving(true);
    try {
      await usersService.create(form);
      toast.success('Usuario creado');
      setShowModal(false);
      setForm({ first_name: '', last_name: '', email: '', password: '', role: 'technician', phone_number: '' });
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Error al crear usuario'); }
    finally { setSaving(false); }
  };

  const handleDeactivate = async (userId, userName) => {
    if (!confirm(`¿Desactivar al usuario ${userName}?`)) return;
    try {
      await usersService.deactivate(userId);
      toast.success('Usuario desactivado');
      load();
    } catch { toast.error('Error al desactivar usuario'); }
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Usuarios</h1>
          <p className="page-subtitle">{total} usuarios registrados</p>
        </div>
        <div className="page-actions">
          {hasRole('admin', 'facility_manager') && (
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Nuevo Usuario</button>
          )}
        </div>
      </div>

      <div className="filters-bar">
        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>
          <input className="search-input" placeholder="Buscar usuarios..." value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} />
        </div>
        <select className="filter-select" value={filters.role} onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value }))}>
          <option value="">Todos los roles</option>
          {Object.entries(ROLE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select className="filter-select" value={filters.is_active} onChange={(e) => setFilters((f) => ({ ...f, is_active: e.target.value }))}>
          <option value="">Todos</option>
          <option value="true">Activos</option>
          <option value="false">Inactivos</option>
        </select>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div className="loading-container"><div className="spinner" /></div>
        ) : users.length === 0 ? (
          <div className="empty-state"><div className="empty-state-icon">👥</div><p className="empty-state-title">Sin usuarios</p></div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr><th>Usuario</th><th>Rol</th><th>Email</th><th>Teléfono</th><th>Estado</th><th>Acciones</th></tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/users/${u.id}`)} className="table-row-hover">
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '0.75rem', fontWeight: 700, flexShrink: 0 }}>
                          {u.first_name?.[0]}{u.last_name?.[0]}
                        </div>
                        <div>
                          <div style={{ fontWeight: 500, color: 'var(--gray-900)' }}>{u.first_name} {u.last_name}</div>
                          {u.id === me?.id && <span style={{ fontSize: '0.7rem', color: 'var(--primary)' }}>Tú</span>}
                        </div>
                      </div>
                    </td>
                    <td><span className={`badge badge-${ROLE_COLORS[u.role] || ''}`}>{ROLE_LABELS[u.role]}</span></td>
                    <td style={{ color: 'var(--gray-600)', fontSize: '0.875rem' }}>{u.email}</td>
                    <td style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>{u.phone_number || '—'}</td>
                    <td>
                      <span className={`badge ${u.is_active ? 'badge-completed' : 'badge-cancelled'}`}>
                        {u.is_active ? '✅ Activo' : '⛔ Inactivo'}
                      </span>
                    </td>
                    <td>
                      {hasRole('admin') && u.id !== me?.id && u.is_active && (
                        <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }}
                          onClick={(e) => { e.stopPropagation(); handleDeactivate(u.id, `${u.first_name} ${u.last_name}`); }}>
                          Desactivar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal modal-sm">
            <div className="modal-header">
              <h2 className="modal-title">👤 Nuevo Usuario</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Nombre <span className="required">*</span></label>
                    <input className="form-control" value={form.first_name} onChange={(e) => setForm((f) => ({ ...f, first_name: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Apellido <span className="required">*</span></label>
                    <input className="form-control" value={form.last_name} onChange={(e) => setForm((f) => ({ ...f, last_name: e.target.value }))} required />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input type="email" className="form-control" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Contraseña <span className="required">*</span></label>
                  <input type="password" className="form-control" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} required minLength={6} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Rol</label>
                    <select className="form-control" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
                      {Object.entries(ROLE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Teléfono</label>
                    <input className="form-control" value={form.phone_number} onChange={(e) => setForm((f) => ({ ...f, phone_number: e.target.value }))} placeholder="+34 600 000 000" />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creando...' : '✓ Crear Usuario'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
