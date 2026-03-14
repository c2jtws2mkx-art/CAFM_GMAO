// src/pages/UserDetail.jsx
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { usersService, workOrdersService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './AssetDetail.css'; // Reusing layout css

const ROLE_LABELS = {
  admin: 'Configurador / Admin',
  facility_manager: 'Facility Manager',
  technician: 'Técnico de Mantenimiento',
  cleaner: 'Personal de Limpieza',
  guest: 'Invitado / Auditor',
};

export default function UserDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  
  const [targetUser, setTargetUser] = useState(null);
  const [activeOTs, setActiveOTs] = useState([]);
  const [historyOTs, setHistoryOTs] = useState([]);
  const [stats, setStats] = useState({ total_completed: 0, avg_rating: 0 });
  const [loading, setLoading] = useState(true);
  
  const [activeTab, setActiveTab] = useState('active_tasks'); // active_tasks | history
  const fileInputRef = useRef(null);

  const loadData = async () => {
    try {
      const [userRes, activeRes, historyRes] = await Promise.all([
        usersService.get(id),
        // Fetch active assigned work orders
        workOrdersService.list({ assigned_to: id, status: 'open,assigned,in_progress', limit: 100 }),
        // Fetch completed/closed ones for history
        workOrdersService.list({ assigned_to: id, status: 'completed,closed', limit: 100 })
      ]);
      setTargetUser(userRes.data.data);
      setActiveOTs(activeRes.data.data);
      
      const closed = historyRes.data.data;
      setHistoryOTs(closed);
      
      // Calculate simple stats
      const rated = closed.filter(c => c.rating);
      const avg = rated.length ? rated.reduce((acc, c) => acc + c.rating, 0) / rated.length : 0;
      setStats({ total_completed: closed.length, avg_rating: avg.toFixed(1) });
      
    } catch (err) {
      if (err.response?.status === 403) {
         toast.error('No tienes permisos para ver el perfil de este usuario');
      } else {
         toast.error('Error al cargar perfil de usuario');
      }
      navigate('/users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const loadingToast = toast.loading('Subiendo nueva foto...');
    try {
      await usersService.uploadAvatar(id, file);
      toast.success('Foto subida correctamente', { id: loadingToast });
      loadData();
    } catch (err) {
      toast.error('Error al subir foto', { id: loadingToast });
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (loading) return <div className="loading-container"><div className="spinner"></div></div>;
  if (!targetUser) return null;

  const isSelf = user.id === parseInt(id);
  const canEditAvatar = isSelf || hasRole('admin', 'facility_manager');

  return (
    <div className="asset-detail-wrapper">
      <div className="page-header" style={{ marginBottom: 16 }}>
        <div className="page-header-left">
          <button className="btn btn-ghost" onClick={() => navigate('/users')} style={{ marginRight: 16, padding: '0 8px' }}>
            ← Volver
          </button>
          <h1 className="page-title">Perfil de Equipo</h1>
          {targetUser.is_active === 0 && (
            <span className="badge badge-critical" style={{ marginLeft: 16, fontSize: '0.9rem' }}>Inactivo</span>
          )}
        </div>
      </div>

      <div className="layout-grid">
        {/* === MAIN COLUMN === */}
        <div className="main-col">
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-body" style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
              
              <div style={{ position: 'relative' }}>
                 {targetUser.avatar_url ? (
                   <img src={`http://localhost:3001${targetUser.avatar_url}`} alt="Avatar" style={{ width: 100, height: 100, borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--indigo-100)' }} />
                 ) : (
                   <div style={{ width: 100, height: 100, borderRadius: '50%', background: 'var(--indigo-100)', color: 'var(--indigo-700)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem', fontWeight: 'bold' }}>
                     {targetUser.first_name?.[0]}{targetUser.last_name?.[0]}
                   </div>
                 )}
                 {canEditAvatar && (
                    <div style={{ position: 'absolute', bottom: -5, right: -5 }}>
                      <input type="file" accept="image/*" style={{ display: 'none' }} ref={fileInputRef} onChange={handleAvatarUpload} />
                      <button className="btn btn-primary" style={{ padding: '8px', borderRadius: '50%' }} onClick={() => fileInputRef.current?.click()}>
                        📷
                      </button>
                    </div>
                 )}
              </div>

              <div>
                <h2 style={{ marginTop: 0, marginBottom: 4, fontSize: '1.5rem', color: 'var(--gray-900)' }}>
                  {targetUser.first_name} {targetUser.last_name}
                </h2>
                <div style={{ color: 'var(--indigo-600)', fontWeight: 600, marginBottom: 12 }}>
                  {ROLE_LABELS[targetUser.role] || targetUser.role}
                </div>
                <div style={{ display: 'flex', gap: 16, fontSize: '0.9rem', color: 'var(--gray-600)' }}>
                  <span>✉️ {targetUser.email}</span>
                  {targetUser.phone_number && <span>📞 {targetUser.phone_number}</span>}
                </div>
              </div>
            </div>
          </div>

          {/* TABS COMPONENT */}
          {['technician', 'cleaner'].includes(targetUser.role) && (
            <div className="card">
              <div className="tabs-header">
                <button className={`tab-btn ${activeTab === 'active_tasks' ? 'active' : ''}`} onClick={() => setActiveTab('active_tasks')}>
                  🚧 Carga Actual ({activeOTs.length})
                </button>
                <button className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>
                  ✅ Rendimiento Histórico
                </button>
              </div>

              <div className="card-body">
                {/* TAB: ACTIVE TASKS */}
                {activeTab === 'active_tasks' && (
                  <div className="tab-pane-history">
                    <h3 className="pane-title" style={{ margin: 0, marginBottom: 16 }}>Trabajos Pendientes y En Progreso</h3>
                    {activeOTs.length > 0 ? (
                      <div className="table-container" style={{ margin: '0 -20px' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                          <thead>
                            <tr style={{ background: 'var(--yellow-50)', borderBottom: '1px solid var(--yellow-200)' }}>
                              <th style={{ padding: '12px 20px', color: 'var(--yellow-800)' }}>OT</th>
                              <th style={{ padding: '12px 20px', color: 'var(--yellow-800)' }}>Título</th>
                              <th style={{ padding: '12px 20px', color: 'var(--yellow-800)' }}>Prioridad</th>
                              <th style={{ padding: '12px 20px', color: 'var(--yellow-800)' }}>Estado</th>
                            </tr>
                          </thead>
                          <tbody>
                            {activeOTs.map(wo => (
                              <tr key={wo.id} onClick={() => navigate(`/work-orders/${wo.id}`)} style={{ borderBottom: '1px solid var(--gray-100)', cursor: 'pointer' }} className="table-row-hover">
                                <td style={{ padding: '12px 20px', fontWeight: 500, color: 'var(--indigo-600)' }}>OT-{wo.id.toString().padStart(4, '0')}</td>
                                <td style={{ padding: '12px 20px', maxWidth: 200, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{wo.title}</td>
                                <td style={{ padding: '12px 20px' }}><span className={`badge badge-${wo.priority}`}>{wo.priority}</span></td>
                                <td style={{ padding: '12px 20px' }}><span className={`badge badge-${wo.status}`}>{wo.status}</span></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="empty-state">
                        <p>El técnico no tiene trabajos activos en este momento.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB: HISTORY */}
                {activeTab === 'history' && (
                  <div className="tab-pane-history">
                    <h3 className="pane-title" style={{ margin: 0, marginBottom: 16 }}>Últimos trabajos cerrados</h3>
                    {historyOTs.length > 0 ? (
                      <div className="table-container" style={{ margin: '0 -20px' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                          <thead>
                            <tr style={{ background: 'var(--gray-50)', borderBottom: '1px solid var(--gray-200)' }}>
                              <th style={{ padding: '12px 20px' }}>OT</th>
                              <th style={{ padding: '12px 20px' }}>Título</th>
                              <th style={{ padding: '12px 20px' }}>Fecha</th>
                              <th style={{ padding: '12px 20px' }}>⭐ Calificación</th>
                            </tr>
                          </thead>
                          <tbody>
                            {historyOTs.map(wo => (
                              <tr key={wo.id} onClick={() => navigate(`/work-orders/${wo.id}`)} style={{ borderBottom: '1px solid var(--gray-100)', cursor: 'pointer' }} className="table-row-hover">
                                <td style={{ padding: '12px 20px', fontWeight: 500, color: 'var(--gray-900)' }}>OT-{wo.id.toString().padStart(4, '0')}</td>
                                <td style={{ padding: '12px 20px', maxWidth: 200, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{wo.title}</td>
                                <td style={{ padding: '12px 20px', color: 'var(--gray-500)' }}>{format(new Date(wo.completed_at || wo.updated_at), 'dd/MM/yyyy')}</td>
                                <td style={{ padding: '12px 20px', color: 'var(--yellow-600)', fontWeight: 600 }}>
                                  {wo.rating ? `${wo.rating} / 5` : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="empty-state">
                        <p>Aún no hay trabajos finalizados registrados a nombre de este técnico.</p>
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>
          )}
          
          {/* Default message if no role mapping applies */}
          {!['technician', 'cleaner'].includes(targetUser.role) && (
              <div className="card">
                <div className="card-body" style={{ textAlign: 'center', color: 'var(--gray-500)', padding: 40 }}>
                   Este usuario es personal de gestión/administración.<br/>
                   No se recolectan estadísticas de carga de trabajo individual.
                </div>
              </div>
          )}
        </div>

        {/* === SIDEBAR COLUMN === */}
        {['technician', 'cleaner'].includes(targetUser.role) && (
          <div className="side-col">
            <div className="card" style={{ marginBottom: 24, padding: 20, background: 'var(--indigo-50)', borderColor: 'var(--indigo-100)' }}>
              <h3 className="sidebar-title" style={{ color: 'var(--indigo-900)', marginTop: 0 }}>Eficiencia & Rendimiento</h3>
              
              <div style={{ display: 'grid', gap: 16 }}>
                 <div style={{ background: 'white', padding: 16, borderRadius: 8, textAlign: 'center' }}>
                   <div style={{ fontSize: '0.85rem', color: 'var(--gray-600)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                     Trabajos Carga Total
                   </div>
                   <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--gray-900)' }}>
                     {stats.total_completed} <span style={{ fontSize: '1rem', color: 'var(--gray-500)', fontWeight: 500 }}>completados</span>
                   </div>
                 </div>

                 <div style={{ background: 'white', padding: 16, borderRadius: 8, textAlign: 'center' }}>
                   <div style={{ fontSize: '0.85rem', color: 'var(--gray-600)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                     Calidad de Servicio
                   </div>
                   <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--yellow-600)' }}>
                     {stats.avg_rating > 0 ? `⭐ ${stats.avg_rating}` : 'N/A'}
                   </div>
                   {stats.avg_rating > 0 && <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)', marginTop: 4 }}>Basado en OTs cerradas</div>}
                 </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
