import { useApp } from '../lib/store';
import { useNavigate } from 'react-router-dom';
import { DIMENSION_DEFS, DIMENSIONS } from '../lib/rubrics';
import type { CSSProperties } from 'react';
import type { Dimension } from '../lib/types';

export default function Diagnostic() {
  const { activeCase, dispatch } = useApp();
  const navigate = useNavigate();

  if (!activeCase) return <div className="empty-state"><h3>No active case</h3></div>;

  const bc = activeCase.bindingConstraint;
  const scores = activeCase.scores;

  // If no diagnostic yet, prompt
  if (!bc) {
    return (
      <div className="animate-in">
        <div className="page-header">
          <h1 className="page-title">Step 4: Diagnostic Output</h1>
          <p className="page-subtitle">Run the diagnostic from the Scoring page to generate results.</p>
        </div>
        <div className="card empty-state">
          <div className="icon">🔍</div>
          <h3>No diagnostic computed yet</h3>
          <p>Go back to scoring and click "Run Diagnostic".</p>
          <button className="btn btn-primary" onClick={() => navigate('/case/scoring')}>← Go to Scoring</button>
        </div>
      </div>
    );
  }

  const dimColor = (d: Dimension) => `var(--${d.toLowerCase()}-color)`;

  return (
    <div className="animate-in">
      <div className="page-header">
        <h1 className="page-title">Step 4: Diagnostic Output</h1>
        <p className="page-subtitle">
          {activeCase.context.name} — Binding constraint analysis and intervention pathways
        </p>
      </div>

      {/* KIEA Profile — Score Cards */}
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        {DIMENSIONS.map(dim => {
          const s = scores[dim];
          const def = DIMENSION_DEFS[dim];
          const isBound = dim === bc;
          const isSecondary = activeCase.secondaryConstraints.includes(dim);
          const pct = (s.finalScore / 3) * 100;
          return (
            <div key={dim} className={`card dim-card dim-${dim} ${isBound ? 'constraint-primary' : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>{def.icon}</div>
                  <div style={{ fontWeight: 700 }}>{def.label} ({dim})</div>
                </div>
                {isBound && <span className="badge binding">BINDING</span>}
                {isSecondary && <span className="badge" style={{ background: 'rgba(245,158,11,0.15)', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.3)' }}>CO-BINDING</span>}
              </div>
              <div className={`score-gauge dim-${dim}`} style={gaugeStyle(pct)}>
                {s.finalScore.toFixed(1)}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                Raw: {s.rawScore.toFixed(2)} {s.isCapped ? `→ Capped: ${s.finalScore.toFixed(2)}` : ''}
              </div>
              {s.isCapped && (
                <div className="cap-warning" style={{ marginTop: '0.5rem', fontSize: '0.7rem' }}>
                  ⚠ {s.capExplanation}
                </div>
              )}
              <div style={{ marginTop: '0.75rem' }}>
                {s.subCriteria.map(sc => (
                  <div key={sc.key} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', padding: '0.2rem 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{sc.label}</span>
                    <span style={{ fontFamily: 'JetBrains Mono', fontWeight: 600, color: dimColor(dim) }}>{sc.score}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Radar Visualization (simplified bar-based) */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="card-title" style={{ marginBottom: '1rem' }}>📊 KIEA Profile</h3>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', height: '200px', padding: '0 2rem' }}>
          {DIMENSIONS.map(dim => {
            const s = scores[dim];
            const h = (s.finalScore / 3) * 180;
            const threshold = activeCase.contextThresholds[dim];
            const thresholdH = (threshold.min / 3) * 180;
            return (
              <div key={dim} style={{ flex: 1, position: 'relative', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' }}>
                {/* Threshold line */}
                <div style={{ position: 'absolute', bottom: thresholdH, left: '10%', right: '10%', borderTop: `2px dashed var(--${dim.toLowerCase()}-border)`, zIndex: 1 }} title={`Threshold: ${threshold.min}`} />
                {/* Bar */}
                <div style={{
                  width: '60%', height: h, borderRadius: '8px 8px 0 0',
                  background: `linear-gradient(180deg, var(--${dim.toLowerCase()}-color), var(--${dim.toLowerCase()}-bg))`,
                  transition: 'height 0.6s ease',
                  boxShadow: `var(--shadow-glow-${dim.toLowerCase()})`,
                }} />
                <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', fontWeight: 700, color: `var(--${dim.toLowerCase()}-color)` }}>
                  {dim}: {s.finalScore.toFixed(1)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Binding Constraint Analysis */}
      <div className="card constraint-primary" style={{ marginBottom: '1.5rem' }}>
        <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>🎯 Binding Constraint: {DIMENSION_DEFS[bc].fullLabel} ({bc})</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
          The {DIMENSION_DEFS[bc].label} dimension scores lowest ({scores[bc].finalScore.toFixed(2)}) and constrains overall governance performance.
          Improvements in other dimensions will yield limited returns until this constraint is addressed.
        </p>
        {activeCase.secondaryConstraints.length > 0 && (
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            <strong>Co-binding constraints:</strong>{' '}
            {activeCase.secondaryConstraints.map(d => `${DIMENSION_DEFS[d].label} (${d})`).join(', ')}
            {' '} — within 0.5 points of the primary constraint.
          </p>
        )}
      </div>

      {/* Interaction Alerts */}
      {activeCase.interactionAlerts.length > 0 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3 className="card-title" style={{ marginBottom: '1rem' }}>⚡ Interaction Alerts (Table 11)</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {activeCase.interactionAlerts.map(alert => (
              <div key={alert.id} className={`alert ${alert.severity}`}>
                <div>
                  <div className="alert-title">{alert.warningLabel}</div>
                  <div style={{ fontSize: '0.8rem', marginBottom: '0.35rem' }}>{alert.pattern}</div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{alert.explanation}</p>
                  <p style={{ fontSize: '0.8rem', marginTop: '0.35rem' }}>
                    <strong>Recommendation:</strong> {alert.recommendation}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Failure Modes */}
      {activeCase.failureModes.filter(fm => fm.isActive).length > 0 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3 className="card-title" style={{ marginBottom: '1rem' }}>🚨 Active Failure Modes (Appendix C.8)</h3>
          <div className="grid-2">
            {activeCase.failureModes.filter(fm => fm.isActive).map(fm => (
              <div key={fm.id} className="alert critical">
                <div>
                  <div className="alert-title">{fm.label}</div>
                  <span className={`badge dim-${fm.dimension}`} style={{ marginBottom: '0.35rem', display: 'inline-block' }}>{fm.dimension}</span>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{fm.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Intervention Pathways */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="card-title" style={{ marginBottom: '1rem' }}>🛤️ Intervention Pathways (Section 10.4)</h3>
        {activeCase.interventionPathways.map((ip, i) => (
          <div key={i} className={`dim-card dim-${ip.dimension} card`} style={{ marginBottom: '0.75rem' }}>
            <h4 style={{ fontWeight: 700, marginBottom: '0.75rem' }}>
              {i === 0 ? '🎯 Primary' : '🔗 Secondary'}: {ip.constraint} ({ip.dimension})
            </h4>
            <div className="grid-3" style={{ gap: '0.75rem' }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Short-term</div>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{ip.shortTerm}</p>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Medium-term</div>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{ip.mediumTerm}</p>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Long-term</div>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{ip.longTerm}</p>
              </div>
            </div>
            <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <strong>Actors:</strong> {ip.responsibleActors} · <strong>Success:</strong> {ip.successIndicator}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
        <button className="btn btn-secondary" onClick={() => navigate('/case/scoring')}>← Back to Scoring</button>
        <button className="btn btn-primary" onClick={() => { dispatch({ type: 'SET_CASE_STATUS', caseId: activeCase.id, status: 'complete' }); navigate('/case/export'); }}>
          Continue to Export →
        </button>
      </div>
    </div>
  );
}

function gaugeStyle(pct: number): CSSProperties {
  return { '--gauge-pct': pct, margin: '1rem auto' } as CSSProperties;
}
