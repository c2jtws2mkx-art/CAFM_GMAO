// src/pages/AssetDetail.jsx
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { assetsService, workOrdersService, propertiesService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './AssetDetail.css';

const STATUS_LABELS = {
  active: 'Activo',
  inactive: 'Inactivo',
  maintenance: 'En Mantenimiento',
};

const CRITICALITY_LABELS = {
  high: '🔴 Alta',
  medium: '🟡 Media',
  low: '🟢 Baja',
};

export default function AssetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  
  const [asset, setAsset] = useState(null);
  const [workOrders, setWorkOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('info'); // info | history | files
  
  const [properties, setProperties] = useState([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef(null);

  const loadData = async () => {
    try {
      const [assetRes, woRes, propRes] = await Promise.all([
        assetsService.get(id),
        workOrdersService.list({ asset_id: id, limit: 100 }), // fetch up to 100 WOs for history
        propertiesService.list({})
      ]);
      setAsset(assetRes.data.data);
      setWorkOrders(woRes.data.data);
      setProperties(propRes.data.data);
    } catch (err) {
      toast.error('Error al cargar el activo');
      navigate('/assets');
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = () => {
    setEditForm({
      name: asset.name || '',
      description: asset.description || '',
      property_id: asset.property_id || '',
      asset_type: asset.asset_type || '',
      brand: asset.brand || '',
      model: asset.model || '',
      serial_number: asset.serial_number || '',
      location_description: asset.location_description || '',
      status: asset.status || 'active',
      criticality: asset.criticality || 'medium',
      installation_date: asset.installation_date ? asset.installation_date.substring(0, 10) : '',
      warranty_expiry_date: asset.warranty_expiry_date ? asset.warranty_expiry_date.substring(0, 10) : '',
      purchase_cost: asset.purchase_cost || '',
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await assetsService.update(id, editForm);
      toast.success('Activo actualizado');
      setShowEditModal(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al actualizar');
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleManualUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const loadingToast = toast.loading('Subiendo archivo...');
    try {
      await assetsService.uploadManual(id, file);
      toast.success('Manual subido correctamente', { id: loadingToast });
      loadData();
    } catch (err) {
      toast.error('Error al subir manual', { id: loadingToast });
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (loading) return <div className="loading-container"><div className="spinner"></div></div>;
  if (!asset) return null;

  // Render helpers
  const renderAttr = (label, value) => (
    <div className="attr-item">
      <span className="attr-label">{label}</span>
      <span className="attr-value">{value || '—'}</span>
    </div>
  );

  return (
    <div className="asset-detail-wrapper">
      <div className="page-header" style={{ marginBottom: 16 }}>
        <div className="page-header-left">
          <button className="btn btn-ghost" onClick={() => navigate('/assets')} style={{ marginRight: 16, padding: '0 8px' }}>
            ← Volver
          </button>
          <h1 className="page-title">{asset.name}</h1>
          <span className={`badge badge-${asset.status === 'active' ? 'low' : asset.status === 'inactive' ? 'critical' : 'medium'}`} style={{ marginLeft: 16, fontSize: '0.9rem' }}>
            {STATUS_LABELS[asset.status]}
          </span>
          <span className={`badge badge-${asset.criticality}`} style={{ marginLeft: 8, fontSize: '0.9rem' }}>
            {CRITICALITY_LABELS[asset.criticality]}
          </span>
        </div>
        <div className="page-actions">
           {hasRole('admin', 'facility_manager', 'technician') && (
             <button className="btn btn-secondary" onClick={handleEditClick} style={{ marginRight: 8 }}>
               ✏️ Editar
             </button>
           )}
           <button className="btn btn-primary" onClick={() => navigate(`/work-orders?new=1&asset_id=${asset.id}`)}>
             + Crear OT
           </button>
        </div>
      </div>

      <div className="layout-grid">
        {/* === MAIN COLUMN === */}
        <div className="main-col">
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-body">
              <h2 style={{ marginTop: 0, marginBottom: 8, fontSize: '1.25rem', color: 'var(--gray-900)' }}>
                Información General
              </h2>
              <p style={{ color: 'var(--gray-600)', whiteSpace: 'pre-wrap', marginBottom: 20 }}>
                {asset.description || 'Sin descripción detallada.'}
              </p>

              <div className="attributes-grid">
                {renderAttr('Tipo', asset.asset_type)}
                {renderAttr('Marca', asset.brand)}
                {renderAttr('Modelo', asset.model)}
                {renderAttr('Nº Serie', asset.serial_number)}
              </div>
            </div>
          </div>

          {/* TABS COMPONENT */}
          <div className="card">
            <div className="tabs-header">
              <button className={`tab-btn ${activeTab === 'info' ? 'active' : ''}`} onClick={() => setActiveTab('info')}>
                📑 Detalles Técnicos
              </button>
              <button className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>
                🛠️ Historial OTs ({workOrders.length})
              </button>
              <button className={`tab-btn ${activeTab === 'files' ? 'active' : ''}`} onClick={() => setActiveTab('files')}>
                📁 Archivos
              </button>
            </div>

            <div className="card-body">
              {/* TAB: INFO */}
              {activeTab === 'info' && (
                <div className="tab-pane-info">
                  <h3 className="pane-title">Ciclo de Vida y Garantía</h3>
                  <div className="attributes-grid" style={{ marginBottom: 24 }}>
                    {renderAttr('Instalación', asset.installation_date ? format(new Date(asset.installation_date), 'dd/MM/yyyy') : null)}
                    {renderAttr('Fin de Garantía', asset.warranty_expiry_date ? format(new Date(asset.warranty_expiry_date), 'dd/MM/yyyy') : null)}
                    {renderAttr('Último Mantenimiento', asset.last_maintenance_date ? format(new Date(asset.last_maintenance_date), 'dd/MM/yyyy') : null)}
                    {renderAttr('Próximo Mantenimiento', asset.next_maintenance_date ? format(new Date(asset.next_maintenance_date), 'dd/MM/yyyy') : null)}
                    {renderAttr('Costo de Compra', asset.purchase_cost ? `€ ${Number(asset.purchase_cost).toFixed(2)}` : null)}
                  </div>
                </div>
              )}

              {/* TAB: HISTORY */}
              {activeTab === 'history' && (
                <div className="tab-pane-history">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 className="pane-title" style={{ margin: 0 }}>Órdenes de Trabajo</h3>
                  </div>

                  {workOrders.length > 0 ? (
                    <div className="table-container" style={{ margin: '0 -20px' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ background: 'var(--gray-50)', borderBottom: '1px solid var(--gray-200)' }}>
                            <th style={{ padding: '12px 20px' }}>OT</th>
                            <th style={{ padding: '12px 20px' }}>Tipo</th>
                            <th style={{ padding: '12px 20px' }}>Estado</th>
                            <th style={{ padding: '12px 20px' }}>Fecha</th>
                          </tr>
                        </thead>
                        <tbody>
                          {workOrders.map(wo => (
                            <tr key={wo.id} onClick={() => navigate(`/work-orders/${wo.id}`)} style={{ borderBottom: '1px solid var(--gray-100)', cursor: 'pointer' }} className="table-row-hover">
                              <td style={{ padding: '12px 20px', fontWeight: 500, color: 'var(--indigo-600)' }}>OT-{wo.id.toString().padStart(4, '0')}</td>
                              <td style={{ padding: '12px 20px' }}>{wo.work_type}</td>
                              <td style={{ padding: '12px 20px' }}>
                                <span className={`badge badge-${wo.status}`} style={{ fontSize: '0.75rem' }}>{wo.status}</span>
                              </td>
                              <td style={{ padding: '12px 20px', color: 'var(--gray-500)', fontSize: '0.85rem' }}>
                                {format(new Date(wo.created_at), 'dd/MM/yyyy')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="empty-state">
                      <p>No hay historial de mantenimiento para este activo.</p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB: FILES */}
              {activeTab === 'files' && (
                <div className="tab-pane-files">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 className="pane-title" style={{ margin: 0 }}>Documentación Técnica</h3>
                    {hasRole('admin', 'facility_manager', 'technician') && (
                      <div>
                        <input type="file" accept=".pdf,image/*" style={{ display: 'none' }} ref={fileInputRef} onChange={handleManualUpload} />
                        <button className="btn btn-outline" onClick={() => fileInputRef.current?.click()}>
                          + Subir Archivo
                        </button>
                      </div>
                    )}
                  </div>

                  {asset.manual_url ? (
                    <div className="file-card">
                      <div className="file-icon">📄</div>
                      <div className="file-info">
                        <div className="file-name">Manual del Equipo</div>
                        <a href={`http://localhost:3001${asset.manual_url}`} target="_blank" rel="noreferrer" className="file-link">Ver/Descargar PDF</a>
                      </div>
                    </div>
                  ) : (
                     <div className="empty-state">
                       <p>Sin documentación técnica subida.</p>
                     </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* === SIDEBAR COLUMN === */}
        <div className="side-col">
          {/* PARENT INFO */}
          {asset.parent && (
            <div className="card" style={{ marginBottom: 24, padding: '20px', background: 'var(--indigo-50)', borderColor: 'var(--indigo-100)' }}>
              <h3 className="sidebar-title" style={{ color: 'var(--indigo-900)', marginTop: 0 }}>Depende de</h3>
              <div className="list-meta-info" style={{ cursor: 'pointer' }} onClick={() => navigate(`/assets/${asset.parent.id}`)}>
                <span className="icon">⇧</span>
                <div>
                  <div className="meta-value" style={{ fontWeight: 600, color: 'var(--indigo-700)' }}>{asset.parent.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--indigo-600)' }}>{asset.parent.asset_type}</div>
                </div>
              </div>
            </div>
          )}

          {/* ASSET LOCATION INFO */}
          <div className="card" style={{ marginBottom: 24 }}>
            <h3 className="sidebar-title" style={{ padding: '16px 20px 0', margin: 0 }}>Ubicación</h3>
            <div className="card-body">
              <div className="list-meta-info" style={{ marginBottom: 16 }}>
                <span className="icon">📍</span>
                <div>
                  <div className="meta-label">Propiedad Asignada</div>
                  <div className="meta-value" style={{ fontWeight: 500, color: 'var(--gray-900)' }}>
                    {asset.property_name || 'Propiedad Desconocida'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>
                    Ref: {asset.property_id}
                  </div>
                </div>
              </div>

              {asset.location_description && (
                <div className="list-meta-info">
                  <span className="icon">📐</span>
                  <div>
                    <div className="meta-label">Detalle Ubicación</div>
                    <div className="meta-value" style={{ fontSize: '0.85rem', color: 'var(--gray-600)' }}>{asset.location_description}</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* CHILDREN ASSETS */}
          {asset.children && asset.children.length > 0 && (
            <div className="card">
              <h3 className="sidebar-title" style={{ padding: '16px 20px 0', margin: 0 }}>Sub-Activos ({asset.children.length})</h3>
              <div className="card-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {asset.children.map(child => (
                    <div key={child.id} className="list-meta-info hover-bg-gray" style={{ cursor: 'pointer', padding: '8px', borderRadius: '8px' }} onClick={() => navigate(`/assets/${child.id}`)}>
                      <span className="icon">↳</span>
                      <div>
                        <div className="meta-value" style={{ fontWeight: 500, color: 'var(--gray-900)' }}>{child.name}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--gray-500)' }}>
                          <span className={`badge badge-${child.status === 'active' ? 'low' : 'critical'}`} style={{ padding: '2px 6px', fontSize: '0.7rem' }}>
                            {child.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* EDIT MODAL */}
      {showEditModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowEditModal(false)}>
          <div className="modal modal-md">
            <div className="modal-header">
              <h2 className="modal-title">✏️ Editar Activo</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body" style={{ maxHeight: 'calc(100vh - 200px)', overflowY: 'auto' }}>
                <div className="form-group">
                  <label className="form-label">Propiedad Asignada <span className="required">*</span></label>
                  <select className="form-control" value={editForm.property_id} onChange={(e) => setEditForm(f => ({ ...f, property_id: e.target.value }))} required>
                    {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Nombre del Activo <span className="required">*</span></label>
                  <input className="form-control" value={editForm.name} onChange={(e) => setEditForm(f => ({ ...f, name: e.target.value }))} required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Tipo o Categoría</label>
                    <input className="form-control" value={editForm.asset_type} onChange={(e) => setEditForm(f => ({ ...f, asset_type: e.target.value }))} placeholder="Ej: hvac, pump, general..." />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Estado Operativo</label>
                    <select className="form-control" value={editForm.status} onChange={(e) => setEditForm(f => ({ ...f, status: e.target.value }))}>
                      <option value="active">Activo</option>
                      <option value="maintenance">En Mantenimiento</option>
                      <option value="inactive">Inactivo</option>
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Criticidad</label>
                    <select className="form-control" value={editForm.criticality} onChange={(e) => setEditForm(f => ({ ...f, criticality: e.target.value }))}>
                      <option value="critical">🔴 Crítica</option>
                      <option value="high">🟠 Alta</option>
                      <option value="medium">🟡 Media</option>
                      <option value="low">🟢 Baja</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Ubicación Física</label>
                    <input className="form-control" value={editForm.location_description} onChange={(e) => setEditForm(f => ({ ...f, location_description: e.target.value }))} placeholder="Ej: Piso 2, Cuarto de máquinas" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Descripción general</label>
                  <textarea className="form-control" rows={3} value={editForm.description} onChange={(e) => setEditForm(f => ({ ...f, description: e.target.value }))} />
                </div>

                <h3 style={{ fontSize: '1rem', margin: '24px 0 12px', borderBottom: '1px solid #eee', paddingBottom: 4 }}>Detalles Técnicos (Opcional)</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Marca</label>
                    <input className="form-control" value={editForm.brand} onChange={(e) => setEditForm(f => ({ ...f, brand: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Modelo</label>
                    <input className="form-control" value={editForm.model} onChange={(e) => setEditForm(f => ({ ...f, model: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Nº Serie</label>
                    <input className="form-control" value={editForm.serial_number} onChange={(e) => setEditForm(f => ({ ...f, serial_number: e.target.value }))} />
                  </div>
                </div>

                <h3 style={{ fontSize: '1rem', margin: '24px 0 12px', borderBottom: '1px solid #eee', paddingBottom: 4 }}>Ciclo de Vida (Opcional)</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Instalación</label>
                    <input type="date" className="form-control" value={editForm.installation_date} onChange={(e) => setEditForm(f => ({ ...f, installation_date: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Fin Garantía</label>
                    <input type="date" className="form-control" value={editForm.warranty_expiry_date} onChange={(e) => setEditForm(f => ({ ...f, warranty_expiry_date: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Costo ($ / €)</label>
                    <input type="number" step="0.01" className="form-control" value={editForm.purchase_cost} onChange={(e) => setEditForm(f => ({ ...f, purchase_cost: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Guardando...' : '✓ Guardar Cambios'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
