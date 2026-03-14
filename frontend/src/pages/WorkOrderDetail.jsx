// src/pages/WorkOrderDetail.jsx
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { workOrdersService, usersService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './WorkOrderDetail.css';

const STATUS_LABELS = {
  open: 'Abierta',
  assigned: 'Asignada',
  in_progress: 'En Progreso',
  completed: 'Completada',
  closed: 'Cerrada',
  cancelled: 'Cancelada',
};

const PRIORITY_LABELS = {
  critical: '🔴 Crítica',
  high: '🟠 Alta',
  medium: '🟡 Media',
  low: '🟢 Baja',
};

const TYPE_LABELS = {
  corrective: '🔧 Correctiva',
  preventive: '🛡️ Preventiva',
  cleaning: '🧹 Limpieza',
  inspection: '🔍 Inspección',
};

export default function WorkOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  
  const [wo, setWo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('details'); // details | photos | materials
  const fileInputRef = useRef(null);
  
  // Materials Form State
  const [matForm, setMatForm] = useState({ name: '', quantity: 1, unit: 'unidades', unit_cost: '' });
  const [technicians, setTechnicians] = useState([]); // For assignment dropdown
  const [assigningTo, setAssigningTo] = useState('');

  const loadWorkOrder = async () => {
    try {
      const res = await workOrdersService.get(id);
      setWo(res.data.data);
    } catch (err) {
      toast.error('Error al cargar la OT');
      navigate('/work-orders');
    } finally {
      setLoading(false);
    }
  };

  const loadTechnicians = async () => {
    if (!hasRole('admin', 'facility_manager')) return;
    try {
      const { data } = await usersService.list({ limit: 50, is_active: true });
      setTechnicians(data.data.filter(u => ['technician', 'cleaner'].includes(u.role)));
    } catch (err) {
      console.error('Error loading techs', err);
    }
  };

  useEffect(() => {
    loadWorkOrder();
    loadTechnicians();
  }, [id]);

  // Action Modals State
  const [activeModal, setActiveModal] = useState(null); // 'complete' | 'close' | 'cancel' | null
  const [modalInput, setModalInput] = useState(''); // text input for notes or reason
  const [modalRating, setModalRating] = useState(5); // rating for close
  const [actionLoading, setActionLoading] = useState(false);

  // Trigger modal or direct action
  const requestAction = async (actionStr) => {
    if (actionStr === 'assign') {
      if (!assigningTo) return toast.error('Selecciona un técnico primero');
      setActionLoading(true);
      try {
        await workOrdersService.assign(id, assigningTo);
        toast.success('OT Asignada correctamente');
        loadWorkOrder();
      } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
      finally { setActionLoading(false); }
    } else if (actionStr === 'start') {
      setActionLoading(true);
      try {
        await workOrdersService.start(id);
        toast.success('Trabajo iniciado');
        loadWorkOrder();
      } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
      finally { setActionLoading(false); }
    } else {
      // For complete, close, cancel -> Open modal
      setModalInput('');
      setModalRating(5);
      setActiveModal(actionStr);
    }
  };

  // Execute modal action
  const confirmModalAction = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      if (activeModal === 'complete') {
        await workOrdersService.complete(id, { resolution_notes: modalInput });
        toast.success('Servicio completado');
      } else if (activeModal === 'close') {
        await workOrdersService.close(id, { rating: modalRating, close_notes: modalInput });
        toast.success('OT Cerrada definitivamente');
      } else if (activeModal === 'cancel') {
        if (!modalInput.trim()) return toast.error('Debes indicar un motivo de cancelación');
        await workOrdersService.cancel(id, modalInput);
        toast.success('Orden cancelada');
      }
      setActiveModal(null);
      loadWorkOrder();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error en la acción');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    
    const loadingToast = toast.loading('Subiendo fotos...');
    try {
      await workOrdersService.uploadPhotos(id, files, 'progress');
      toast.success('Fotos subidas correctamente', { id: loadingToast });
      loadWorkOrder();
    } catch (err) {
      toast.error('Error al subir fotos', { id: loadingToast });
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAddMaterial = async (e) => {
    e.preventDefault();
    if (!matForm.name) return toast.error('El nombre es requerido');
    
    try {
      await workOrdersService.addMaterial(id, {
        name: matForm.name,
        quantity: parseFloat(matForm.quantity),
        unit: matForm.unit,
        unit_cost: matForm.unit_cost ? parseFloat(matForm.unit_cost) : null,
      });
      toast.success('Material registrado');
      setMatForm({ name: '', quantity: 1, unit: 'unidades', unit_cost: '' });
      loadWorkOrder();
    } catch (err) {
      toast.error('Error al registrar material');
    }
  };

  if (loading) return <div className="loading-container"><div className="spinner"></div></div>;
  if (!wo) return null;

  return (
    <div className="wo-detail-wrapper">
      <div className="page-header" style={{ marginBottom: 16 }}>
        <div className="page-header-left">
          <button className="btn btn-ghost" onClick={() => navigate(-1)} style={{ marginRight: 16, padding: '0 8px' }}>
            ← Volver
          </button>
          <h1 className="page-title">OT-{wo.id.toString().padStart(4, '0')}</h1>
          <span className={`badge badge-${wo.status}`} style={{ marginLeft: 16, fontSize: '0.9rem' }}>
            {STATUS_LABELS[wo.status]}
          </span>
        </div>
      </div>

      <div className="layout-grid">
        {/* === LEFT COLUMN: MAIN CONTENT === */}
        <div className="main-col">
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-body">
              <h2 style={{ marginTop: 0, marginBottom: 8, fontSize: '1.25rem', color: 'var(--gray-900)' }}>
                {wo.title}
              </h2>
              <p style={{ color: 'var(--gray-600)', whiteSpace: 'pre-wrap', marginBottom: 20 }}>
                {wo.description || 'Sin descripción detallada.'}
              </p>

              <div className="attributes-grid">
                <div className="attr-item">
                  <span className="attr-label">Prioridad</span>
                  <span className="attr-value">{PRIORITY_LABELS[wo.priority]}</span>
                </div>
                <div className="attr-item">
                  <span className="attr-label">Tipo de Trabajo</span>
                  <span className="attr-value">{TYPE_LABELS[wo.work_type]}</span>
                </div>
                <div className="attr-item">
                  <span className="attr-label">Fecha Creación</span>
                  <span className="attr-value">{format(new Date(wo.created_at), 'dd/MM/yyyy HH:mm')}</span>
                </div>
                <div className="attr-item">
                  <span className="attr-label">Reportado por</span>
                  <span className="attr-value">{wo.reporter_name || 'Sistema'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* TABS COMPONENT */}
          <div className="card">
            <div className="tabs-header">
              <button 
                className={`tab-btn ${activeTab === 'details' ? 'active' : ''}`} 
                onClick={() => setActiveTab('details')}
              >
                📋 Detalles
              </button>
              <button 
                className={`tab-btn ${activeTab === 'photos' ? 'active' : ''}`} 
                onClick={() => setActiveTab('photos')}
              >
                📸 Fotos ({wo.photos?.length || 0})
              </button>
              <button 
                className={`tab-btn ${activeTab === 'materials' ? 'active' : ''}`} 
                onClick={() => setActiveTab('materials')}
              >
                🛠️ Materiales ({wo.materials?.length || 0})
              </button>
            </div>

            <div className="card-body">
              {/* TAB: DETAILS */}
              {activeTab === 'details' && (
                <div className="tab-pane-details">
                  <h3 className="pane-title">Tiempos y Resolución</h3>
                  <div className="times-list">
                    <div className="time-row">
                      <span>Iniciado:</span>
                      <strong>{wo.started_at ? format(new Date(wo.started_at), 'dd/MM/yy HH:mm') : '—'}</strong>
                    </div>
                    <div className="time-row">
                      <span>Completado:</span>
                      <strong>{wo.completed_at ? format(new Date(wo.completed_at), 'dd/MM/yy HH:mm') : '—'}</strong>
                    </div>
                    <div className="time-row">
                      <span>Cerrado/Cancelado:</span>
                      <strong>{wo.closed_at ? format(new Date(wo.closed_at), 'dd/MM/yy HH:mm') : '—'}</strong>
                    </div>
                    <div className="time-row">
                      <span>Duración estimada:</span>
                      <strong>{wo.estimated_duration_minutes ? `${wo.estimated_duration_minutes} min` : '—'}</strong>
                    </div>
                    <div className="time-row highlight">
                      <span>Duración real (MTTR):</span>
                      <strong>{wo.actual_duration_minutes ? `${wo.actual_duration_minutes} min` : '—'}</strong>
                    </div>
                  </div>

                  {wo.resolution_notes && (
                    <div className="resolution-box">
                      <strong>Notas de Resolución:</strong>
                      <p>{wo.resolution_notes}</p>
                    </div>
                  )}
                  {wo.close_notes && (
                    <div className="resolution-box" style={{ background: 'var(--red-50)' }}>
                      <strong style={{ color: 'var(--red-700)' }}>Motivo de cierre/cancelación:</strong>
                      <p style={{ color: 'var(--red-900)' }}>{wo.close_notes}</p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB: PHOTOS */}
              {activeTab === 'photos' && (
                <div className="tab-pane-photos">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 className="pane-title" style={{ margin: 0 }}>Galería</h3>
                    {(user.id === wo.assigned_to_user_id || hasRole('admin', 'facility_manager')) && !['closed', 'cancelled'].includes(wo.status) && (
                      <div>
                        <input type="file" multiple accept="image/*" style={{ display: 'none' }} ref={fileInputRef} onChange={handlePhotoUpload} />
                        <button className="btn btn-outline" onClick={() => fileInputRef.current?.click()}>
                          + Agregar Fotos
                        </button>
                      </div>
                    )}
                  </div>

                  {wo.photos && wo.photos.length > 0 ? (
                    <div className="photos-grid">
                      {wo.photos.map(p => (
                        <a key={p.id} href={`http://localhost:3001${p.photo_url}`} target="_blank" rel="noreferrer" className="photo-card">
                          <img src={`http://localhost:3001${p.photo_url}`} alt="Evidencia" />
                          <div className="photo-caption">
                            {format(new Date(p.created_at), 'dd/MM HH:mm')}
                          </div>
                        </a>
                      ))}
                    </div>
                  ) : (
                     <div className="empty-state">
                       <p>No hay fotos documentadas en este momento.</p>
                     </div>
                  )}
                </div>
              )}

              {/* TAB: MATERIALS */}
              {activeTab === 'materials' && (
                <div className="tab-pane-materials">
                  <h3 className="pane-title">Materiales Utilizados</h3>
                  
                  {wo.materials && wo.materials.length > 0 ? (
                    <table className="materials-table" style={{ width: '100%', marginBottom: '24px', textAlign: 'left', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ background: 'var(--gray-50)', borderBottom: '1px solid var(--gray-200)' }}>
                          <th style={{ padding: '12px' }}>Material</th>
                          <th style={{ padding: '12px' }}>Cantidad</th>
                          <th style={{ padding: '12px' }}>Costo Unit. (€)</th>
                          <th style={{ padding: '12px' }}>Subtotal (€)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {wo.materials.map(m => (
                          <tr key={m.id} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                            <td style={{ padding: '12px', fontWeight: 500 }}>{m.name}</td>
                            <td style={{ padding: '12px' }}>{m.quantity} {m.unit}</td>
                            <td style={{ padding: '12px' }}>{m.unit_cost ? Number(m.unit_cost).toFixed(2) : '-'}</td>
                            <td style={{ padding: '12px', fontWeight: 600 }}>
                              {m.unit_cost ? (m.quantity * parseFloat(m.unit_cost)).toFixed(2) : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p style={{ color: 'var(--gray-500)', marginBottom: 24 }}>Ningún material registrado.</p>
                  )}

                  {(user.id === wo.assigned_to_user_id || hasRole('admin', 'facility_manager')) && !['closed', 'cancelled'].includes(wo.status) && (
                    <div className="material-form-box">
                      <h4 style={{ margin: '0 0 12px 0', fontSize: '0.95rem' }}>Añadir Material</h4>
                      <form onSubmit={handleAddMaterial} className="material-form-inline">
                        <input 
                          type="text" className="input" placeholder="Nombre (ej. Tornillos, Gas)" 
                          value={matForm.name} onChange={e => setMatForm({...matForm, name: e.target.value})} required 
                        />
                        <input 
                          type="number" className="input" placeholder="Cant." min="0.1" step="0.1"
                          value={matForm.quantity} onChange={e => setMatForm({...matForm, quantity: e.target.value})} required style={{ width: '80px' }}
                        />
                        <input 
                          type="text" className="input" placeholder="Unidad" 
                          value={matForm.unit} onChange={e => setMatForm({...matForm, unit: e.target.value})} style={{ width: '100px' }}
                        />
                        <input 
                          type="number" className="input" placeholder="Precio unit. €" min="0" step="0.01"
                          value={matForm.unit_cost} onChange={e => setMatForm({...matForm, unit_cost: e.target.value})} style={{ width: '120px' }}
                        />
                        <button type="submit" className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>+ Añadir</button>
                      </form>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* === RIGHT COLUMN: SIDEBAR & ACTIONS === */}
        <div className="side-col">
          
          {/* STATE MACHINE ACTIONS BOMB */}
          <div className="card" style={{ marginBottom: 24, padding: '20px', background: 'var(--indigo-50)', borderColor: 'var(--indigo-100)' }}>
            <h3 className="sidebar-title" style={{ color: 'var(--indigo-900)' }}>Acciones de Orden</h3>
            
            <div className="actions-stack">
              {['open', 'assigned'].includes(wo.status) && hasRole('admin', 'facility_manager') && (
                <div className="assign-box" style={{ marginBottom: '16px', background: 'white', padding: 12, borderRadius: 8 }}>
                  <label style={{ display: 'block', marginBottom: 8, fontSize: '0.85rem', fontWeight: 600 }}>Técnico a asignar:</label>
                  <select className="select" value={assigningTo} onChange={e => setAssigningTo(e.target.value)} style={{ width: '100%', marginBottom: 12 }}>
                    <option value="">Seleccione un técnico...</option>
                    {technicians.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}
                  </select>
                  <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => requestAction('assign')}>
                    {wo.status === 'assigned' ? 'Reasignar Técnico' : 'Asignar Técnico'}
                  </button>
                </div>
              )}

              {/* Flow Buttons - rendered conditionally based on state machine and roles */}
              {wo.allowed_transitions?.includes('in_progress') && (user.id === wo.assigned_to_user_id || hasRole('admin')) && (
                <button className="btn btn-primary" style={{ width: '100%', marginBottom: 8 }} onClick={() => requestAction('start')}>
                  ▶️ Iniciar Trabajo
                </button>
              )}

              {wo.allowed_transitions?.includes('completed') && (user.id === wo.assigned_to_user_id || hasRole('admin', 'facility_manager')) && (
                <button className="btn btn-success" style={{ width: '100%', marginBottom: 8, background: '#10b981', color: 'white', border: 'none' }} onClick={() => requestAction('complete')}>
                  ✅ Marcar Completado
                </button>
              )}

              {wo.allowed_transitions?.includes('closed') && hasRole('admin', 'facility_manager') && (
                <button className="btn" style={{ width: '100%', marginBottom: 8, background: '#1f2937', color: 'white', border: 'none' }} onClick={() => requestAction('close')}>
                  🔒 Aprobar y Cerrar OT
                </button>
              )}

              {wo.allowed_transitions?.includes('cancelled') && hasRole('admin', 'facility_manager') && (
                <button className="btn" style={{ width: '100%', marginBottom: 8, background: '#ef4444', color: 'white', border: 'none' }} onClick={() => requestAction('cancel')}>
                  🚫 Cancelar OT
                </button>
              )}

              {wo.allowed_transitions?.length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--gray-500)', fontSize: '0.9rem', fontStyle: 'italic', padding: '12px 0' }}>
                  No hay acciones disponibles.
                </div>
              )}
            </div>
          </div>

          {/* ASSET & LOCATION INFO */}
          <div className="card">
            <h3 className="sidebar-title" style={{ padding: '16px 20px 0', margin: 0 }}>Ubicación</h3>
            <div className="card-body">
              <div className="list-meta-info" style={{ marginBottom: 16 }}>
                <span className="icon">🏡</span>
                <div>
                  <div className="meta-label">Propiedad</div>
                  <div className="meta-value" style={{ fontWeight: 600 }}>{wo.property_name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--gray-500)' }}>{wo.property_address}</div>
                </div>
              </div>

              {wo.asset_id && (
                <div className="list-meta-info">
                  <span className="icon">🏗️</span>
                  <div>
                    <div className="meta-label">Activo afectado</div>
                    <div className="meta-value">{wo.asset_name} <span style={{ fontSize: '0.8rem', color: 'var(--gray-500)' }}>({wo.asset_type})</span></div>
                    {wo.location_description && <div style={{ fontSize: '0.8rem', color: 'var(--gray-500)' }}>{wo.location_description}</div>}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ASSIGNMENT INFO */}
          <div className="card" style={{ marginTop: 24 }}>
            <h3 className="sidebar-title" style={{ padding: '16px 20px 0', margin: 0 }}>Responsable</h3>
            <div className="card-body">
              {wo.assigned_to_user_id ? (
                <div className="assignee-card">
                  <div className="assignee-avatar">
                    {wo.assignee_name?.[0]}
                  </div>
                  <div>
                    <div className="meta-value" style={{ fontWeight: 600 }}>{wo.assignee_name}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--gray-500)' }}>{wo.assignee_email}</div>
                    {wo.assignee_phone && <div style={{ fontSize: '0.85rem', color: 'var(--gray-500)' }}>📞 {wo.assignee_phone}</div>}
                  </div>
                </div>
              ) : (
                <div className="empty-assignee">
                  Sin asignar
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* ACTION MODALS */}
      {activeModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setActiveModal(null)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {activeModal === 'complete' && '✅ Completar Orden de Trabajo'}
                {activeModal === 'close' && '🔒 Cerrar Orden de Trabajo'}
                {activeModal === 'cancel' && '🚫 Cancelar Orden de Trabajo'}
              </h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setActiveModal(null)}>✕</button>
            </div>
            <form onSubmit={confirmModalAction}>
              <div className="modal-body">
                {activeModal === 'complete' && (
                  <div className="form-group">
                    <label className="form-label">Notas de resolución / Resumen del trabajo (Opcional)</label>
                    <textarea 
                      className="form-control" 
                      rows={4} 
                      placeholder="Describe qué se hizo, si quedó algo pendiente o si se necesita otra OT..."
                      value={modalInput} 
                      onChange={(e) => setModalInput(e.target.value)} 
                    />
                  </div>
                )}
                
                {activeModal === 'close' && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Calificación del Servicio (1 al 5)</label>
                      <input 
                        type="number" 
                        className="form-control" 
                        min="1" max="5" 
                        value={modalRating} 
                        onChange={(e) => setModalRating(e.target.value)} 
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Notas de Cierre (Opcional)</label>
                      <textarea 
                        className="form-control" 
                        rows={3} 
                        value={modalInput} 
                        onChange={(e) => setModalInput(e.target.value)} 
                      />
                    </div>
                  </>
                )}

                {activeModal === 'cancel' && (
                  <div className="form-group">
                    <label className="form-label">Motivo de la cancelación <span className="required">*</span></label>
                    <textarea 
                      className="form-control" 
                      rows={3} 
                      placeholder="Indica por qué se cancela esta orden..."
                      value={modalInput} 
                      onChange={(e) => setModalInput(e.target.value)} 
                      required
                    />
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                  {actionLoading ? 'Procesando...' : 'Confirmar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
