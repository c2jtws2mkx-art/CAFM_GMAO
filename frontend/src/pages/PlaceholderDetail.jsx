// src/pages/PlaceholderDetail.jsx
import { useNavigate, useLocation } from 'react-router-dom';

export default function PlaceholderDetail() {
  const navigate = useNavigate();
  const location = useLocation();

  // Extract resource type from path (e.g., from "/work-orders/123" to "Órdenes de Trabajo")
  const pathPart = location.pathname.split('/')[1];
  const typeMap = {
    'work-orders': 'Orden de Trabajo',
    'assets': 'Activo',
    'properties': 'Propiedad',
    'users': 'Usuario'
  };
  const title = typeMap[pathPart] || 'Detalle';

  return (
    <div style={{ height: 'calc(100vh - 120px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🚧</div>
      <h1 className="page-title" style={{ marginBottom: '0.5rem' }}>Detalle de {title}</h1>
      <p className="page-subtitle" style={{ maxWidth: '400px', marginBottom: '2rem' }}>
        La vista detallada para {title.toLowerCase()}s será implementada en la próxima fase.
      </p>
      <button className="btn btn-primary" onClick={() => navigate(-1)}>
        ← Volver
      </button>
    </div>
  );
}
