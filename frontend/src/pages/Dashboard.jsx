// src/pages/Dashboard.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, ArcElement,
  Title, Tooltip, Legend
} from 'chart.js';
import { dashboardService } from '../services/api';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const PRIORITY_COLORS = { critical: '#ef4444', high: '#f97316', medium: '#f59e0b', low: '#10b981' };
const STATUS_COLORS   = { open: '#3b82f6', assigned: '#f59e0b', in_progress: '#8b5cf6', completed: '#10b981', closed: '#6b7280', cancelled: '#ef4444' };
const STATUS_LABELS   = { open: 'Abierta', assigned: 'Asignada', in_progress: 'En Progreso', completed: 'Completada', closed: 'Cerrada', cancelled: 'Cancelada' };
const PRIORITY_LABELS = { critical: '🔴 Crítica', high: '🟠 Alta', medium: '🟡 Media', low: '🟢 Baja' };

function useDashboard() {
  const [kpis, setKpis] = useState(null);
  const [recentOTs, setRecentOTs] = useState([]);
  const [byStatus, setByStatus] = useState([]);
  const [byPriority, setByPriority] = useState([]);
  const [trend, setTrend] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      dashboardService.kpis(),
      dashboardService.recentWorkOrders({ limit: 8 }),
      dashboardService.workOrdersByStatus(),
      dashboardService.workOrdersByPriority(),
      dashboardService.workOrdersTrend(),
    ]).then(([k, r, s, p, t]) => {
      setKpis(k.data.data);
      setRecentOTs(r.data.data);
      setByStatus(s.data.data);
      setByPriority(p.data.data);
      setTrend(t.data.data);
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return { kpis, recentOTs, byStatus, byPriority, trend, loading };
}

export default function Dashboard() {
  const { kpis, recentOTs, byStatus, byPriority, trend, loading } = useDashboard();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner" />
        <p>Cargando dashboard...</p>
      </div>
    );
  }

  const trendChart = {
    labels: trend.map((t) => format(parseISO(t.date), 'dd/MM', { locale: es })),
    datasets: [{
      label: 'OTs creadas',
      data: trend.map((t) => parseInt(t.count)),
      backgroundColor: 'rgba(99,102,241,0.15)',
      borderColor: '#6366f1',
      borderWidth: 2,
      borderRadius: 4,
    }],
  };

  const statusChart = {
    labels: byStatus.map((s) => STATUS_LABELS[s.status] || s.status),
    datasets: [{
      data: byStatus.map((s) => parseInt(s.count)),
      backgroundColor: byStatus.map((s) => STATUS_COLORS[s.status] || '#9ca3af'),
      borderWidth: 0,
    }],
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Resumen general de operaciones</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => navigate('/work-orders?new=1')}>
            + Nueva OT
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card danger">
          <div className="kpi-icon danger">🔴</div>
          <div className="kpi-content">
            <div className="kpi-value">{kpis?.pending_work_orders ?? '-'}</div>
            <div className="kpi-label">OTs Pendientes</div>
            {kpis?.critical_open > 0 && (
              <div className="kpi-trend" style={{ color: 'var(--danger)' }}>
                ⚠️ {kpis.critical_open} críticas
              </div>
            )}
          </div>
        </div>

        <div className="kpi-card warning">
          <div className="kpi-icon warning">⚡</div>
          <div className="kpi-content">
            <div className="kpi-value">{kpis?.in_progress_work_orders ?? '-'}</div>
            <div className="kpi-label">En Progreso</div>
          </div>
        </div>

        <div className="kpi-card success">
          <div className="kpi-icon success">⏱️</div>
          <div className="kpi-content">
            <div className="kpi-value">{kpis?.mttr_minutes ?? '-'}<small style={{ fontSize: '1rem' }}>min</small></div>
            <div className="kpi-label">MTTR Promedio</div>
            <div className="kpi-trend" style={{ color: kpis?.mttr_minutes < 30 ? 'var(--success)' : 'var(--danger)' }}>
              {kpis?.mttr_minutes < 30 ? '✅ Dentro del objetivo' : '⚠️ Por encima del objetivo'}
            </div>
          </div>
        </div>

        <div className="kpi-card primary">
          <div className="kpi-icon primary">📊</div>
          <div className="kpi-content">
            <div className="kpi-value">{kpis?.availability_percent ?? '-'}<small style={{ fontSize: '1rem' }}>%</small></div>
            <div className="kpi-label">Disponibilidad</div>
          </div>
        </div>

        <div className="kpi-card success">
          <div className="kpi-icon success">✅</div>
          <div className="kpi-content">
            <div className="kpi-value">{kpis?.completed_today ?? '-'}</div>
            <div className="kpi-label">Completadas Hoy</div>
          </div>
        </div>

        <div className="kpi-card primary">
          <div className="kpi-icon primary">⭐</div>
          <div className="kpi-content">
            <div className="kpi-value">{kpis?.avg_rating > 0 ? `${kpis.avg_rating}/5` : '-'}</div>
            <div className="kpi-label">Satisfacción</div>
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20, marginBottom: 24 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">📈 OTs últimos 7 días</h3>
          </div>
          {trend.length > 0
            ? <Bar data={trendChart} options={{ responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }} />
            : <div className="empty-state"><div className="empty-state-icon">📭</div><p className="empty-state-text">Sin datos</p></div>
          }
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">🎯 Por Estado</h3>
          </div>
          {byStatus.length > 0
            ? <Doughnut data={statusChart} options={{ responsive: true, plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } } }} />
            : <div className="empty-state"><div className="empty-state-icon">📭</div></div>
          }
        </div>
      </div>

      {/* Recent Work Orders */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">🔧 Últimas Órdenes de Trabajo</h3>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/work-orders')}>Ver todas →</button>
        </div>

        {recentOTs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <p className="empty-state-title">Sin órdenes de trabajo</p>
            <p className="empty-state-text">Crea la primera OT para comenzar.</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Título</th>
                  <th>Propiedad</th>
                  <th>Prioridad</th>
                  <th>Estado</th>
                  <th>Asignado a</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {recentOTs.map((ot) => (
                  <tr key={ot.id} onClick={() => navigate(`/work-orders/${ot.id}`)}>
                    <td>
                      <div style={{ fontWeight: 500, color: 'var(--gray-900)' }}>{ot.title}</div>
                    </td>
                    <td style={{ color: 'var(--gray-500)', fontSize: '0.8125rem' }}>{ot.property_name}</td>
                    <td><span className={`badge badge-${ot.priority}`}>{PRIORITY_LABELS[ot.priority]}</span></td>
                    <td><span className={`badge badge-${ot.status}`}>{STATUS_LABELS[ot.status]}</span></td>
                    <td style={{ color: 'var(--gray-600)', fontSize: '0.8125rem' }}>{ot.assignee_name || '—'}</td>
                    <td style={{ color: 'var(--gray-500)', fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                      {format(new Date(ot.created_at), 'dd/MM/yy HH:mm')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
