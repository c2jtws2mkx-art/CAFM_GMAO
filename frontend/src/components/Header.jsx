// src/components/Header.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Header.css';

export default function Header({ title, subtitle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const now = new Date();
  const timeStr = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <header className="header">
      <div className="header-left">
        {title && (
          <div>
            <h1 className="header-title">{title}</h1>
            {subtitle && <p className="header-subtitle">{subtitle}</p>}
          </div>
        )}
      </div>

      <div className="header-right">
        <div className="header-datetime">
          <span className="header-time">{timeStr}</span>
          <span className="header-date">{dateStr}</span>
        </div>

        <div className="header-user-menu">
          <button
            className="header-user-btn"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <div className="header-avatar">
              {user?.first_name?.[0]}{user?.last_name?.[0]}
            </div>
            <span className="header-user-name">{user?.first_name}</span>
            <span className="header-chevron">{menuOpen ? '▲' : '▼'}</span>
          </button>

          {menuOpen && (
            <div className="header-dropdown">
              <div className="header-dropdown-user">
                <strong>{user?.first_name} {user?.last_name}</strong>
                <span>{user?.email}</span>
              </div>
              <hr />
              <button onClick={() => { navigate('/profile'); setMenuOpen(false); }}>
                👤 Mi Perfil
              </button>
              <button className="logout-btn" onClick={handleLogout}>
                🚪 Cerrar Sesión
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
