// src/App.jsx
import { Component } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import WorkOrders from './pages/WorkOrders';
import WorkOrderDetail from './pages/WorkOrderDetail';
import Assets from './pages/Assets';
import AssetDetail from './pages/AssetDetail';
import Properties from './pages/Properties';
import PropertyDetail from './pages/PropertyDetail';
import Users from './pages/Users';
import UserDetail from './pages/UserDetail';
import PlaceholderDetail from './pages/PlaceholderDetail';

// Error boundary prevents blank screen on unhandled errors
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', gap: 16, fontFamily: 'Inter, sans-serif' }}>
          <div style={{ fontSize: '3rem' }}>⚠️</div>
          <h2 style={{ color: '#1f2937' }}>Algo salió mal</h2>
          <p style={{ color: '#6b7280', maxWidth: 400, textAlign: 'center' }}>{this.state.error?.message}</p>
          <button
            style={{ padding: '10px 24px', background: '#6366f1', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: '0.9rem' }}
            onClick={() => { this.setState({ hasError: false }); window.location.href = '/dashboard'; }}
          >
            Volver al Dashboard
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<Layout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard"       element={<Dashboard />} />
              <Route path="/work-orders"     element={<WorkOrders />} />
              <Route path="/work-orders/:id" element={<WorkOrderDetail />} />
              <Route path="/assets"          element={<Assets />} />
              <Route path="/assets/:id"      element={<AssetDetail />} />
              <Route path="/properties"      element={<Properties />} />
              <Route path="/properties/:id"  element={<PropertyDetail />} />
              <Route path="/users"           element={<Users />} />
              <Route path="/users/:id"       element={<UserDetail />} />
              <Route path="*" element={<div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}><h2>404 - Página no encontrada</h2><p>La ruta solicitada no existe.</p><a href="/dashboard" style={{ color: '#6366f1', textDecoration: 'none', fontWeight: 500 }}>Volver al Dashboard</a></div>} />
            </Route>
          </Routes>
        </BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#1f2937',
              color: '#f9fafb',
              borderRadius: '12px',
              fontSize: '0.875rem',
              boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
            },
            success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
            error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
      </AuthProvider>
    </ErrorBoundary>
  );
}
