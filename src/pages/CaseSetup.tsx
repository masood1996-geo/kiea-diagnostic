import { useApp } from '../lib/store';
import { useNavigate } from 'react-router-dom';
import type { CaseContext, HazardType, GovernanceScale } from '../lib/types';

type ScarcityLevel = CaseContext['scarcityLevel'];
type Variability = CaseContext['variability'];
type ProjectionUncertainty = CaseContext['projectionUncertainty'];
type InstitutionalCapacity = CaseContext['institutionalCapacity'];
type PoliticalCommitment = CaseContext['politicalCommitment'];
type TechnicalCapacity = CaseContext['technicalCapacity'];

export default function CaseSetup() {
  const { activeCase, dispatch } = useApp();
  const navigate = useNavigate();

  if (!activeCase) return <div className="empty-state"><h3>No active case</h3><p>Return to dashboard to create one.</p></div>;

  const ctx = activeCase.context;

  const update = (partial: Partial<CaseContext>) => {
    dispatch({ type: 'UPDATE_CONTEXT', caseId: activeCase.id, context: partial });
  };

  const proceed = () => {
    dispatch({ type: 'SET_CASE_STATUS', caseId: activeCase.id, status: 'evidence' });
    navigate('/case/evidence');
  };

  return (
    <div className="animate-in">
      <div className="page-header">
        <h1 className="page-title">Step 1: Case Setup</h1>
        <p className="page-subtitle">
          Define the governance context. The app auto-adjusts KIEA thresholds based on hazard type and context (Appendix E).
        </p>
      </div>

      {/* Context Profile Badge */}
      <div className="card" style={{ marginBottom: '1.5rem', background: 'linear-gradient(135deg, rgba(6,182,212,0.05), rgba(245,158,11,0.05))' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Auto-detected Context Profile</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--k-color)', marginTop: '0.25rem' }}>
              {activeCase.contextProfile.replace('_', '-').toUpperCase()}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {(['K','I','E','A'] as const).map(d => {
              const t = activeCase.contextThresholds[d];
              return (
                <div key={d} className={`badge dim-${d}`} title={t.note}>
                  {d}: {t.min}-{t.max} {t.required ? '⚠' : ''}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Case Metadata */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 className="card-title" style={{ marginBottom: '1rem' }}>📋 Case Metadata</h3>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Case Name</label>
            <input className="form-input" value={ctx.name} onChange={e => update({ name: e.target.value })} placeholder="e.g., Zambezi Basin Governance Assessment" />
          </div>
          <div className="form-group">
            <label className="form-label">Lead Assessor</label>
            <input className="form-input" value={ctx.leadAssessor} onChange={e => update({ leadAssessor: e.target.value })} placeholder="Name" />
          </div>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Description</label>
            <textarea className="form-textarea" value={ctx.description} onChange={e => update({ description: e.target.value })} placeholder="Brief description of the governance case..." />
          </div>
        </div>
      </div>

      {/* Hazard Context */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 className="card-title" style={{ marginBottom: '1rem' }}>🌊 Hazard Context</h3>
        <div className="grid-3">
          <div className="form-group">
            <label className="form-label">Hazard Type</label>
            <select className="form-select" value={ctx.hazardType} onChange={e => update({ hazardType: e.target.value as HazardType })}>
              <option value="rapid_onset">Rapid-onset (floods, flash events)</option>
              <option value="slow_onset">Slow-onset (glacier decline, scarcity)</option>
              <option value="chronic">Chronic non-stationarity</option>
              <option value="compound">Compound hazards</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Primary Hazards</label>
            <input className="form-input" value={ctx.primaryHazards.join(', ')} onChange={e => update({ primaryHazards: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} placeholder="drought, flood, scarcity" />
          </div>
          <div className="form-group">
            <label className="form-label">Historical Frequency</label>
            <input className="form-input" value={ctx.historicalFrequency} onChange={e => update({ historicalFrequency: e.target.value })} placeholder="e.g., 1-in-10 year floods" />
          </div>
        </div>
      </div>

      {/* Hydrological Regime */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 className="card-title" style={{ marginBottom: '1rem' }}>💧 Hydrological Regime</h3>
        <div className="grid-4">
          <div className="form-group">
            <label className="form-label">Basin Name</label>
            <input className="form-input" value={ctx.basinName} onChange={e => update({ basinName: e.target.value })} placeholder="e.g., Murray-Darling" />
          </div>
          <div className="form-group">
            <label className="form-label">Scarcity Level</label>
            <select className="form-select" value={ctx.scarcityLevel} onChange={e => update({ scarcityLevel: e.target.value as ScarcityLevel })}>
              <option value="low">Low</option><option value="moderate">Moderate</option>
              <option value="high">High</option><option value="extreme">Extreme</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Variability</label>
            <select className="form-select" value={ctx.variability} onChange={e => update({ variability: e.target.value as Variability })}>
              <option value="low">Low</option><option value="moderate">Moderate</option><option value="high">High</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Projection Uncertainty</label>
            <select className="form-select" value={ctx.projectionUncertainty} onChange={e => update({ projectionUncertainty: e.target.value as ProjectionUncertainty })}>
              <option value="low">Low</option><option value="moderate">Moderate</option><option value="high">High</option>
            </select>
          </div>
        </div>
      </div>

      {/* Governance Context */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 className="card-title" style={{ marginBottom: '1rem' }}>🏛️ Governance Context</h3>
        <div className="grid-3">
          <div className="form-group">
            <label className="form-label">Governance Scale</label>
            <select className="form-select" value={ctx.governanceScale} onChange={e => update({ governanceScale: e.target.value as GovernanceScale })}>
              <option value="local">Local (village, irrigation)</option>
              <option value="basin">Basin (regional commission)</option>
              <option value="transboundary">Transboundary</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Institutional Capacity</label>
            <select className="form-select" value={ctx.institutionalCapacity} onChange={e => update({ institutionalCapacity: e.target.value as InstitutionalCapacity })}>
              <option value="low">Low (under-funded, project-based)</option>
              <option value="moderate">Moderate</option>
              <option value="high">High (well-resourced)</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Political Commitment</label>
            <select className="form-select" value={ctx.politicalCommitment} onChange={e => update({ politicalCommitment: e.target.value as PoliticalCommitment })}>
              <option value="low">Low</option><option value="moderate">Moderate</option><option value="high">High</option>
            </select>
          </div>
        </div>
      </div>

      {/* Social Context */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 className="card-title" style={{ marginBottom: '1rem' }}>👥 Social Context</h3>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Key Equity Issues</label>
            <input className="form-input" value={ctx.equityIssues.join(', ')} onChange={e => update({ equityIssues: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} placeholder="gender, ethnicity, class, geographic" />
          </div>
          <div className="form-group">
            <label className="form-label">Technical Capacity</label>
            <select className="form-select" value={ctx.technicalCapacity} onChange={e => update({ technicalCapacity: e.target.value as TechnicalCapacity })}>
              <option value="low">Low</option><option value="moderate">Moderate</option><option value="high">High</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Primary Livelihoods</label>
            <input className="form-input" value={ctx.primaryLivelihoods.join(', ')} onChange={e => update({ primaryLivelihoods: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} placeholder="agriculture, fishing, pastoralism" />
          </div>
          <div className="form-group">
            <label className="form-label">Stakeholder Groups</label>
            <input className="form-input" value={ctx.stakeholderGroups.join(', ')} onChange={e => update({ stakeholderGroups: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} placeholder="basin authority, farmers, NGOs" />
          </div>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Participation History</label>
            <textarea className="form-textarea" value={ctx.participationHistory} onChange={e => update({ participationHistory: e.target.value })} placeholder="Describe prior participatory processes, trust levels, and institutional experience..." />
          </div>
        </div>
      </div>

      {/* Proceed */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
        <button className="btn btn-primary" onClick={proceed} disabled={!ctx.name}>
          Continue to Evidence →
        </button>
      </div>
    </div>
  );
}
