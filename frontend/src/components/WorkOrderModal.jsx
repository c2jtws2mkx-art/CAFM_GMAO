// src/components/WorkOrderModal.jsx
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { workOrdersService, assetsService } from '../services/api';

export default function WorkOrderModal({ properties, onClose, onCreated }) {
  const [form, setForm] = useState({
    property_id: properties[0]?.id || '',
    asset_id: '',
    title: '',
    description: '',
    work_type: 'corrective',
    priority: 'medium',
    estimated_duration_minutes: '',
  });
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Inline asset creation state
  const [isCreatingAsset, setIsCreatingAsset] = useState(false);
  const [newAssetName, setNewAssetName] = useState('');
  const [assetLoading, setAssetLoading] = useState(false);

  useEffect(() => {
    if (form.property_id) {
      assetsService.list({ property_id: form.property_id }).then(({ data }) => setAssets(data.data));
    } else {
      setAssets([]);
    }
  }, [form.property_id]);

  const handleCreateAsset = async () => {
    if (!newAssetName.trim()) return toast.error('Escribe un nombre para el activo');
    setAssetLoading(true);
    try {
      const res = await assetsService.create({
        property_id: form.property_id,
        name: newAssetName.trim(),
        asset_type: 'general',
        status: 'active',
        criticality: 'medium',
      });
      toast.success('Activo creado y seleccionado');
      const newAsset = res.data.data;
      setAssets((prev) => [...prev, newAsset]);
      setForm((f) => ({ ...f, asset_id: newAsset.id }));
      setIsCreatingAsset(false);
      setNewAssetName('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al crear activo');
    } finally {
      setAssetLoading(false);
    }
  };

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('El título es obligatorio');
    setLoading(true);
    try {
      const data = { ...form };
      if (!data.asset_id) delete data.asset_id;
      if (!data.estimated_duration_minutes) delete data.estimated_duration_minutes;
      await workOrdersService.create(data);
      onCreated();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al crear OT');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">🔧 Nueva Orden de Trabajo</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Propiedad <span className="required">*</span></label>
                <select name="property_id" className="form-control" value={form.property_id} onChange={handleChange} required>
                  <option value="">Seleccionar...</option>
                  {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <label className="form-label" style={{ marginBottom: 0 }}>Activo relacionado</label>
                  {!isCreatingAsset && form.property_id && (
                    <button type="button" className="btn btn-ghost btn-sm" style={{ padding: '0 4px', fontSize: '0.75rem', height: 'auto', minHeight: 'auto' }} onClick={() => setIsCreatingAsset(true)}>
                      + Nuevo Activo
                    </button>
                  )}
                </div>
                
                {isCreatingAsset ? (
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="Nombre del nuevo activo..." 
                      value={newAssetName} 
                      onChange={(e) => setNewAssetName(e.target.value)} 
                      autoFocus
                    />
                    <button type="button" className="btn btn-primary" onClick={handleCreateAsset} disabled={assetLoading}>
                      {assetLoading ? '...' : 'Guardar'}
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => setIsCreatingAsset(false)}>
                      ✕
                    </button>
                  </div>
                ) : (
                  <select name="asset_id" className="form-control" value={form.asset_id} onChange={handleChange}>
                    <option value="">Sin activo específico</option>
                    {assets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Título <span className="required">*</span></label>
              <input name="title" className="form-control" value={form.title} onChange={handleChange}
                placeholder="Ej: Ruido en bomba de piscina" required />
            </div>

            <div className="form-group">
              <label className="form-label">Descripción</label>
              <textarea name="description" className="form-control" value={form.description} onChange={handleChange}
                placeholder="Describe el problema o trabajo a realizar..." rows={3} />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Tipo</label>
                <select name="work_type" className="form-control" value={form.work_type} onChange={handleChange}>
                  <option value="corrective">🔨 Correctiva</option>
                  <option value="preventive">🛡️ Preventiva</option>
                  <option value="cleaning">🧹 Limpieza</option>
                  <option value="inspection">🔍 Inspección</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Prioridad</label>
                <select name="priority" className="form-control" value={form.priority} onChange={handleChange}>
                  <option value="critical">🔴 Crítica</option>
                  <option value="high">🟠 Alta</option>
                  <option value="medium">🟡 Media</option>
                  <option value="low">🟢 Baja</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Duración estimada (min)</label>
                <input name="estimated_duration_minutes" type="number" className="form-control"
                  value={form.estimated_duration_minutes} onChange={handleChange} placeholder="60" min="1" />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Creando...' : '✓ Crear Orden de Trabajo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
