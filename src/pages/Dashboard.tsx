import type { MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../lib/store';

export default function Dashboard() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();

  const handleNewCase = () => {
    dispatch({ type: 'CREATE_CASE' });
    navigate('/case/setup');
  };

  const handleOpenCase = (id: string) => {
    dispatch({ type: 'SET_ACTIVE_CASE', caseId: id });
    navigate('/case/setup');
  };

  const handleDeleteCase = (id: string, e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (confirm('Delete this case? This cannot be undone.')) {
      dispatch({ type: 'DELETE_CASE', caseId: id });
    }
  };

  return (
    <div className="animate-in">
      <div className="page-header">
        <h1 className="page-title">KIEA Diagnostic Engine</h1>
        <p className="page-subtitle">
          Evidence-first diagnostic for participatory water governance under climate stress
        </p>
      </div>

      {/* Hero Card */}
      <div className="card" style={{ marginBottom: '2rem', background: 'linear-gradient(135deg, rgba(6,182,212,0.08), rgba(16,185,129,0.08))' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              Conditional Enabling Framework
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '600px' }}>
              Diagnose whether participatory water governance meets minimum sufficiency across
              Knowledge, Institutional, Equity, and Adaptive dimensions. Identify the binding
              constraint and generate intervention pathways.
            </p>
          </div>
          <button className="btn btn-primary" onClick={handleNewCase} style={{ fontSize: '1rem', padding: '0.75rem 1.5rem' }}>
            + New Assessment
          </button>
        </div>
      </div>

      {/* KIEA Dimension Overview */}
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        {[
          { dim: 'K', label: 'Knowledge', desc: 'Pluralism, credibility, accessibility, traceability', icon: '🔬' },
          { dim: 'I', label: 'Institutional', desc: 'Authority, pathways, review mechanisms, rule revision', icon: '🏛️' },
          { dim: 'E', label: 'Equity', desc: 'Representation, burden mitigation, elite safeguards', icon: '⚖️' },
          { dim: 'A', label: 'Adaptive', desc: 'Monitoring, revision legitimacy, learning loops', icon: '🔄' },
        ].map((d) => (
          <div key={d.dim} className={`card dim-card dim-${d.dim}`}>
            <div style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>{d.icon}</div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.25rem' }}>{d.label}</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{d.desc}</p>
          </div>
        ))}
      </div>

      {/* Cases List */}
      <div className="card-header" style={{ marginBottom: '1rem' }}>
        <h2 className="card-title">Assessment Cases</h2>
      </div>

      {state.cases.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="icon">📋</div>
            <h3>No cases yet</h3>
            <p>Create a new assessment to begin diagnosing participatory water governance.</p>
            <button className="btn btn-primary" onClick={handleNewCase}>
              + Create First Assessment
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {state.cases.map((c) => (
            <div
              key={c.id}
              className="card"
              style={{ cursor: 'pointer' }}
              onClick={() => handleOpenCase(c.id)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>
                    {c.context.name || 'Untitled Case'}
                  </h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {c.context.basinName || 'No basin specified'} · {c.context.hazardType.replace('_', '-')} · Status: {c.status}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  {c.bindingConstraint && (
                    <span className="badge binding">Binding: {c.bindingConstraint}</span>
                  )}
                  {['K', 'I', 'E', 'A'].map((d) => (
                    <span key={d} className={`badge dim-${d}`}>
                      {d}: {c.scores[d as 'K'|'I'|'E'|'A'].finalScore.toFixed(1)}
                    </span>
                  ))}
                  <button className="btn btn-ghost btn-sm btn-danger" onClick={(e) => handleDeleteCase(c.id, e)}>
                    ✕
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
