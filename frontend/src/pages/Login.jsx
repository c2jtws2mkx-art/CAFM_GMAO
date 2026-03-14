// src/pages/Login.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './Login.css';

export default function Login() {
  const [form, setForm] = useState({ email: 'admin@cafm.com', password: 'admin123' });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('¡Bienvenido!');
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.message || 'Error al iniciar sesión';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Background blobs */}
      <div className="login-bg">
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="blob blob-3" />
      </div>

      <div className="login-container">
        {/* Left panel */}
        <div className="login-panel-left">
          <div className="login-brand">
            <div className="login-brand-icon">⚙️</div>
            <h1 className="login-brand-title">CAFM / GMAO</h1>
            <p className="login-brand-sub">Plataforma de Gestión de Facilidades</p>
          </div>

          <div className="login-features">
            {[
              { icon: '🏡', text: 'Gestión de villas de lujo' },
              { icon: '🔧', text: 'Órdenes de trabajo en tiempo real' },
              { icon: '📊', text: 'Dashboard con KPIs avanzados' },
              { icon: '📱', text: 'Acceso desde cualquier dispositivo' },
            ].map((f) => (
              <div key={f.text} className="login-feature">
                <span>{f.icon}</span>
                <span>{f.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right panel - form */}
        <div className="login-panel-right">
          <div className="login-form-card">
            <h2 className="login-title">Iniciar Sesión</h2>
            <p className="login-desc">Accede a tu plataforma de gestión</p>

            <form onSubmit={handleSubmit} className="login-form">
              <div className="form-group">
                <label className="form-label">Correo electrónico</label>
                <input
                  type="email"
                  name="email"
                  className="form-control"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="admin@cafm.com"
                  required
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label className="form-label">Contraseña</label>
                <input
                  type="password"
                  name="password"
                  className="form-control"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
                {loading ? (
                  <><div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Entrando...</>
                ) : (
                  'Iniciar Sesión 🚀'
                )}
              </button>
            </form>

            <div className="login-demo-users">
              <p>Usuarios de demo:</p>
              {[
                { label: 'Admin', email: 'admin@cafm.com', pass: 'admin123' },
                { label: 'Manager', email: 'manager@cafm.com', pass: 'admin123' },
                { label: 'Técnico', email: 'juan@cafm.com', pass: 'tech123' },
              ].map((u) => (
                <button
                  key={u.email}
                  className="demo-user-btn"
                  onClick={() => setForm({ email: u.email, password: u.pass })}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
