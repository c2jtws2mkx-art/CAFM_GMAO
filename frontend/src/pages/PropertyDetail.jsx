// src/pages/PropertyDetail.jsx
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { propertiesService, assetsService, workOrdersService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './AssetDetail.css'; // Reusing the same nice styles

const STATUS_LABELS = {
  active: 'Activa',
  inactive: 'Inactiva',
  maintenance: 'En Mantenimiento',
};

export default function PropertyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  
  const [property, setProperty] = useState(null);
  const [assets, setAssets] = useState([]);
  const [workOrders, setWorkOrders] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('info'); // info | assets | history | files
  
  const fileInputRef = useRef(null);

  const loadData = async () => {
    try {
      const [propRes, assetsRes, woRes] = await Promise.all([
        propertiesService.get(id),
        assetsService.list({ property_id: id, limit: 100 }), // get up to 100 assets
        workOrdersService.list({ property_id: id, limit: 100 }) // get up to 100 WOs
      ]);
      setProperty(propRes.data.data);
      setAssets(assetsRes.data.data);
      setWorkOrders(woRes.data.data);
    } catch (err) {
      toast.error('Error al cargar la propiedad');
      navigate('/properties');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const loadingToast = toast.loading('Subiendo imagen o plano...');
    try {
      await propertiesService.uploadImage(id, file);
      toast.success('Archivo subido correctamente', { id: loadingToast });
      loadData();
    } catch (err) {
      toast.error('Error al subir archivo', { id: loadingToast });
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (loading) return <div className="loading-container"><div className="spinner"></div></div>;
  if (!property) return null;

  return (
    <div className="asset-detail-wrapper">
      <div className="page-header" style={{ marginBottom: 16 }}>
        <div className="page-header-left">
          <button className="btn btn-ghost" onClick={() => navigate('/properties')} style={{ marginRight: 16, padding: '0 8px' }}>
            ← Volver
          </button>
          <h1 className="page-title">{property.name}</h1>
          <span className={`badge badge-${property.status === 'active' ? 'low' : property.status === 'inactive' ? 'critical' : 'medium'}`} style={{ marginLeft: 16, fontSize: '0.9rem' }}>
            {STATUS_LABELS[property.status] || property.status}
          </span>
        </div>
        <div className="page-actions">
           {hasRole('admin', 'facility_manager') && (
             <button className="btn btn-primary" onClick={() => navigate(`/work-orders?new=1&property_id=${property.id}`)}>
               + Crear OT aquí
             </button>
           )}
        </div>
      </div>

      <div className="layout-grid">
        {/* === MAIN COLUMN === */}
        <div className="main-col">
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-body">
              <h2 style={{ marginTop: 0, marginBottom: 8, fontSize: '1.25rem', color: 'var(--gray-900)' }}>
                Vista General
              </h2>
              <p style={{ color: 'var(--gray-600)', whiteSpace: 'pre-wrap', marginBottom: 20 }}>
                {property.description || 'Sin descripción detallada.'}
              </p>

              <div className="attributes-grid">
                <div className="attr-item">
                  <span className="attr-label">Dirección</span>
                  <span className="attr-value">{property.address || '—'}</span>
                </div>
                <div className="attr-item">
                  <span className="attr-label">Ciudad</span>
                  <span className="attr-value">{property.city || '—'}</span>
                </div>
                <div className="attr-item">
                  <span className="attr-label">País</span>
                  <span className="attr-value">{property.country || '—'}</span>
                </div>
                <div className="attr-item">
                  <span className="attr-label">Superficie Total</span>
                  <span className="attr-value">{property.surface_m2 ? `${property.surface_m2} m²` : '—'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* TABS COMPONENT */}
          <div className="card">
            <div className="tabs-header">
              <button className={`tab-btn ${activeTab === 'info' ? 'active' : ''}`} onClick={() => setActiveTab('info')}>
                📑 Detalles de la Villa
              </button>
              <button className={`tab-btn ${activeTab === 'assets' ? 'active' : ''}`} onClick={() => setActiveTab('assets')}>
                🏗️ Activos ({assets.length})
              </button>
              <button className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>
                🛠️ Historial OTs ({workOrders.length})
              </button>
              <button className={`tab-btn ${activeTab === 'files' ? 'active' : ''}`} onClick={() => setActiveTab('files')}>
                📁 Planos
              </button>
            </div>

            <div className="card-body">
              {/* TAB: INFO */}
              {activeTab === 'info' && (
                <div className="tab-pane-info">
                  <h3 className="pane-title">Distribución y Habitaciones</h3>
                  <div className="attributes-grid" style={{ marginBottom: 24 }}>
                    <div className="attr-item">
                      <span className="attr-label">Dormitorios</span>
                      <span className="attr-value">{property.bedrooms || '—'}</span>
                    </div>
                    <div className="attr-item">
                      <span className="attr-label">Baños</span>
                      <span className="attr-value">{property.bathrooms || '—'}</span>
                    </div>
                  </div>
                  
                  {/* Map Mockup / Coordinates */}
                  {property.latitude && property.longitude && (
                     <div style={{ background: 'var(--gray-50)', padding: 16, borderRadius: 8, border: '1px solid var(--gray-200)' }}>
                       <span className="attr-label" style={{ display: 'block', marginBottom: 8 }}>Coordenadas GPS</span>
                       <span className="attr-value">{property.latitude}, {property.longitude}</span>
                     </div>
                  )}
                </div>
              )}

              {/* TAB: ASSETS */}
              {activeTab === 'assets' && (
                <div className="tab-pane-assets">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 className="pane-title" style={{ margin: 0 }}>Equipamiento e Infraestructura</h3>
                  </div>

                  {assets.length > 0 ? (
                    <div className="table-container" style={{ margin: '0 -20px' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ background: 'var(--gray-50)', borderBottom: '1px solid var(--gray-200)' }}>
                            <th style={{ padding: '12px 20px' }}>Activo</th>
                            <th style={{ padding: '12px 20px' }}>Tipo</th>
                            <th style={{ padding: '12px 20px' }}>Estado</th>
                          </tr>
                        </thead>
                        <tbody>
                          {assets.map(asset => (
                            <tr key={asset.id} onClick={() => navigate(`/assets/${asset.id}`)} style={{ borderBottom: '1px solid var(--gray-100)', cursor: 'pointer' }} className="table-row-hover">
                              <td style={{ padding: '12px 20px', fontWeight: 500, color: 'var(--gray-900)' }}>{asset.name}</td>
                              <td style={{ padding: '12px 20px', color: 'var(--gray-600)' }}>{asset.asset_type || '—'}</td>
                              <td style={{ padding: '12px 20px' }}>
                                <span className={`badge badge-${asset.status === 'active' ? 'low' : asset.status === 'inactive' ? 'critical' : 'medium'}`} style={{ fontSize: '0.75rem' }}>
                                  {asset.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="empty-state">
                      <p>No se han registrado componentes ni infraestructura para esta propiedad.</p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB: HISTORY */}
              {activeTab === 'history' && (
                <div className="tab-pane-history">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 className="pane-title" style={{ margin: 0 }}>Registro de Mantenimiento Global</h3>
                  </div>

                  {workOrders.length > 0 ? (
                    <div className="table-container" style={{ margin: '0 -20px' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ background: 'var(--gray-50)', borderBottom: '1px solid var(--gray-200)' }}>
                            <th style={{ padding: '12px 20px' }}>OT</th>
                            <th style={{ padding: '12px 20px' }}>Título</th>
                            <th style={{ padding: '12px 20px' }}>Estado</th>
                            <th style={{ padding: '12px 20px' }}>Creación</th>
                          </tr>
                        </thead>
                        <tbody>
                          {workOrders.map(wo => (
                            <tr key={wo.id} onClick={() => navigate(`/work-orders/${wo.id}`)} style={{ borderBottom: '1px solid var(--gray-100)', cursor: 'pointer' }} className="table-row-hover">
                              <td style={{ padding: '12px 20px', fontWeight: 500, color: 'var(--indigo-600)' }}>OT-{wo.id.toString().padStart(4, '0')}</td>
                              <td style={{ padding: '12px 20px', maxWidth: 200, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{wo.title}</td>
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
                      <p>No hay historial de OTs para esta propiedad.</p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB: FILES */}
              {activeTab === 'files' && (
                <div className="tab-pane-files">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 className="pane-title" style={{ margin: 0 }}>Planos e Imágenes</h3>
                    {hasRole('admin', 'facility_manager') && (
                      <div>
                        <input type="file" accept="image/*, .pdf" style={{ display: 'none' }} ref={fileInputRef} onChange={handleImageUpload} />
                        <button className="btn btn-outline" onClick={() => fileInputRef.current?.click()}>
                          + Subir Imagen/Plano
                        </button>
                      </div>
                    )}
                  </div>

                  {property.image_url ? (
                    <div className="file-card">
                      <div className="file-icon">🖼️</div>
                      <div className="file-info">
                        <div className="file-name">Imagen o Plano Principal</div>
                        <a href={`http://localhost:3001${property.image_url}`} target="_blank" rel="noreferrer" className="file-link">Ver Archivo Adjunto</a>
                      </div>
                    </div>
                  ) : (
                     <div className="empty-state">
                       <p>Sin planos o imágenes globales subidas.</p>
                     </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* === SIDEBAR COLUMN === */}
        <div className="side-col">
          {/* RECENT OTs SUMMARY */}
          <div className="card" style={{ marginBottom: 24 }}>
            <h3 className="sidebar-title" style={{ padding: '16px 20px 0', margin: 0 }}>Estado Operativo</h3>
            <div className="card-body">
               <div style={{ background: 'var(--red-50)', padding: 16, borderRadius: 8, textAlign: 'center', marginBottom: 16, border: '1px solid var(--red-100)' }}>
                  <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--red-600)', lineHeight: '1' }}>{property.open_work_orders || 0}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--red-800)', marginTop: 4, fontWeight: 500 }}>Incidencias Pendientes</div>
               </div>
               
               <div style={{ background: 'var(--indigo-50)', padding: 16, borderRadius: 8, textAlign: 'center', border: '1px solid var(--indigo-100)' }}>
                  <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--indigo-600)', lineHeight: '1' }}>{assets.length}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--indigo-800)', marginTop: 4, fontWeight: 500 }}>Activos Mapeados</div>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
