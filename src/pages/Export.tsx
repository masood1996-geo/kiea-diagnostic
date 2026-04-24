import { DIMENSION_DEFS, DIMENSIONS } from '../lib/rubrics';
import { downloadTextFile, generateCSVExport, generateJSONExport, generateMarkdownReport } from '../lib/exporters';
import { useApp } from '../lib/store';

export default function Export() {
  const { activeCase, dispatch } = useApp();

  if (!activeCase) return <div className="empty-state"><h3>No active case</h3></div>;
  if (!activeCase.bindingConstraint) return <div className="empty-state"><h3>Run diagnostic first</h3></div>;

  const binding = activeCase.bindingConstraint;
  const scores = activeCase.scores;
  const context = activeCase.context;
  const filenameSafeName = context.name.replace(/\s+/g, '_') || 'case';

  const exportFile = (kind: 'markdown' | 'csv' | 'json') => {
    if (kind === 'markdown') {
      downloadTextFile(generateMarkdownReport(activeCase), `kiea-report-${filenameSafeName}.md`, 'text/markdown');
    }
    if (kind === 'csv') {
      downloadTextFile(generateCSVExport(activeCase), `kiea-scores-${filenameSafeName}.csv`, 'text/csv');
    }
    if (kind === 'json') {
      downloadTextFile(generateJSONExport(activeCase), `kiea-${filenameSafeName}.json`, 'application/json');
    }
    dispatch({
      type: 'ADD_AUDIT_EVENT',
      caseId: activeCase.id,
      event: {
        id: crypto.randomUUID(),
        caseId: activeCase.id,
        type: 'export_generated',
        actor: activeCase.context.leadAssessor || 'Unknown reviewer',
        createdAt: new Date().toISOString(),
        summary: `${kind} export generated.`,
        entityId: activeCase.id,
      },
    });
  };

  return (
    <div className="animate-in">
      <div className="page-header">
        <h1 className="page-title">Step 5: Export</h1>
        <p className="page-subtitle">
          Generate auditable reports with methods metadata, evidence citations, extraction logs, score rationale, and sign-off history.
        </p>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="card-title" style={{ marginBottom: '1rem' }}>Diagnostic Report Preview</h3>
        <div style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', padding: '1.25rem', fontSize: '0.9rem' }}>
          <h4 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>KIEA Diagnostic Report: {context.name}</h4>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
            <strong>Basin:</strong> {context.basinName} - <strong>Hazard:</strong> {context.hazardType.replace('_', '-')} -{' '}
            <strong>Profile:</strong> {activeCase.contextProfile.replace('_', '-')} - <strong>Assessor:</strong> {context.leadAssessor}
          </p>
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.75rem', marginTop: '0.75rem' }}>
            <p style={{ color: 'var(--text-secondary)' }}>
              <strong>Binding Constraint:</strong>{' '}
              <span style={{ color: `var(--${binding.toLowerCase()}-color)`, fontWeight: 700 }}>
                {DIMENSION_DEFS[binding].fullLabel} ({binding}) - Score: {scores[binding].finalScore.toFixed(2)}/3.0
              </span>
            </p>
          </div>
          <div className="grid-4" style={{ marginTop: '1rem' }}>
            {DIMENSIONS.map((dimension) => (
              <div key={dimension} style={{ textAlign: 'center', padding: '0.5rem', borderRadius: 'var(--radius-sm)', background: `var(--${dimension.toLowerCase()}-bg)` }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{DIMENSION_DEFS[dimension].label}</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, fontFamily: 'JetBrains Mono', color: `var(--${dimension.toLowerCase()}-color)` }}>
                  {scores[dimension].finalScore.toFixed(1)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <div className="card-subtitle">Evidence citations</div>
          <div className="metric-value">{activeCase.evidenceUnits.filter((unit) => !unit.removedAt).length}</div>
        </div>
        <div className="card">
          <div className="card-subtitle">Extraction logs</div>
          <div className="metric-value">{activeCase.extractionLogs.length}</div>
        </div>
        <div className="card">
          <div className="card-subtitle">Reviewer sign-offs</div>
          <div className="metric-value">{activeCase.reviewerSignoffs.length}</div>
        </div>
        <div className="card">
          <div className="card-subtitle">Audit events</div>
          <div className="metric-value">{activeCase.auditEvents.length}</div>
        </div>
      </div>

      <div className="grid-3">
        <div className="card" style={{ textAlign: 'center' }}>
          <h4 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Methods Appendix Report</h4>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Markdown report with score rationale, citations, extraction logs, review decisions, and limitations.
          </p>
          <button className="btn btn-primary" onClick={() => exportFile('markdown')}>Download .md Report</button>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <h4 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Score Data</h4>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
            CSV with scores, confidence, approval status, disagreement flags, and evidence references.
          </p>
          <button className="btn btn-secondary" onClick={() => exportFile('csv')}>Download .csv Scores</button>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <h4 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Full Case Data</h4>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Complete JSON export including evidence, documents, audit trail, suggestions, and diagnostic outputs.
          </p>
          <button className="btn btn-secondary" onClick={() => exportFile('json')}>Download .json Case</button>
        </div>
      </div>

      <div className="alert warning" style={{ marginTop: '2rem' }}>
        <div>
          <strong>Decision support only.</strong> Outputs require reviewer judgement and stakeholder validation; rule-based suggestions are not automated determinations.
        </div>
      </div>
    </div>
  );
}
