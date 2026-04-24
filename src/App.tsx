import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './lib/store';
import Dashboard from './pages/Dashboard';
import CaseSetup from './pages/CaseSetup';
import Evidence from './pages/Evidence';
import Scoring from './pages/Scoring';
import Diagnostic from './pages/Diagnostic';
import Export from './pages/Export';
import './index.css';

function Sidebar() {
  const { activeCase } = useApp();
  const hasCase = !!activeCase;
  const steps = [
    { path: '/', label: 'Dashboard', num: '⌂', always: true },
    { path: '/case/setup', label: 'Case Setup', num: '1', always: false },
    { path: '/case/evidence', label: 'Evidence', num: '2', always: false },
    { path: '/case/scoring', label: 'KIEA Scoring', num: '3', always: false },
    { path: '/case/diagnostic', label: 'Diagnostic', num: '4', always: false },
    { path: '/case/export', label: 'Export', num: '5', always: false },
  ];

  return (
    <nav className="sidebar">
      <div className="sidebar-brand">
        <div>
          <h1>KIEA Engine</h1>
          <span>Diagnostic v1.0</span>
        </div>
      </div>
      <div className="sidebar-nav">
        {steps.map((s) => (
          <NavLink
            key={s.path}
            to={s.path}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'active' : ''} ${!s.always && !hasCase ? 'disabled' : ''}`
            }
            onClick={(e) => { if (!s.always && !hasCase) e.preventDefault(); }}
          >
            <span className="nav-number">{s.num}</span>
            {s.label}
          </NavLink>
        ))}
      </div>
      {hasCase && (
        <div style={{ padding: '0.75rem', borderTop: '1px solid var(--border)', marginTop: 'auto' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Active Case</div>
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            {activeCase!.context.name || 'Untitled Case'}
          </div>
        </div>
      )}
    </nav>
  );
}

function AppContent() {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/case/setup" element={<CaseSetup />} />
          <Route path="/case/evidence" element={<Evidence />} />
          <Route path="/case/scoring" element={<Scoring />} />
          <Route path="/case/diagnostic" element={<Diagnostic />} />
          <Route path="/case/export" element={<Export />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </BrowserRouter>
  );
}
