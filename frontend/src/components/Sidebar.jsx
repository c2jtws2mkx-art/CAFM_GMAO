// src/components/Sidebar.jsx
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

const NAV_ITEMS = [
  { to: '/dashboard', icon: '📊', label: 'Dashboard', roles: ['admin', 'facility_manager', 'technician', 'cleaner'] },
  { to: '/work-orders', icon: '🔧', label: 'Órdenes de Trabajo', roles: ['admin', 'facility_manager', 'technician', 'cleaner'] },
  { to: '/assets', icon: '🏗️', label: 'Activos', roles: ['admin', 'facility_manager', 'technician'] },
  { to: '/properties', icon: '🏡', label: 'Propiedades', roles: ['admin', 'facility_manager'] },
  { to: '/users', icon: '👥', label: 'Usuarios', roles: ['admin', 'facility_manager'] },
];

const ROLE_LABELS = {
  admin: 'Administrador',
  facility_manager: 'Facility Manager',
  technician: 'Técnico',
  cleaner: 'Limpieza',
  guest: 'Huésped',
};

export default function Sidebar() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const visibleItems = NAV_ITEMS.filter((item) => hasRole(...item.roles));

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">⚙️</div>
        <div className="sidebar-logo-text">
          <span className="sidebar-logo-title">CAFM</span>
          <span className="sidebar-logo-sub">Gestión de Facilidades</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <p className="sidebar-nav-label">MENÚ PRINCIPAL</p>
        {visibleItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}
          >
            <span className="sidebar-nav-icon">{item.icon}</span>
            <span className="sidebar-nav-label-text">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User info + logout */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">
            {user?.avatar_url
              ? <img src={user.avatar_url} alt="avatar" />
              : `${user?.first_name?.[0]}${user?.last_name?.[0]}`
            }
          </div>
          <div className="sidebar-user-info">
            <p className="sidebar-user-name">{user?.first_name} {user?.last_name}</p>
            <p className="sidebar-user-role">{ROLE_LABELS[user?.role] || user?.role}</p>
          </div>
        </div>
        <button className="sidebar-logout-btn" onClick={handleLogout} title="Cerrar sesión">
          🚪
        </button>
      </div>
    </aside>
  );
}
