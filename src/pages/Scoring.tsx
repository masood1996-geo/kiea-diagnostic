import { useMemo, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { computeDimensionScore } from '../lib/engine';
import { DIMENSION_DEFS, DIMENSIONS, SCORE_LABELS } from '../lib/rubrics';
import { generateScoreSuggestions, suggestionFor } from '../lib/suggestions';
import { useApp } from '../lib/store';
import type { Confidence, Dimension, EvidenceUnit, ReviewStatus, ScoreLevel, SubCriteriaKey } from '../lib/types';

const CONFIDENCE_OPTIONS: Confidence[] = ['insufficient', 'low', 'medium', 'high'];
const REVIEW_OPTIONS: ReviewStatus[] = ['unreviewed', 'needs_discussion', 'approved', 'rejected'];

export default function Scoring() {
  const { activeCase, dispatch } = useApp();
  const navigate = useNavigate();
  const [signoff, setSignoff] = useState({ reviewerName: '', role: 'Lead reviewer', notes: '' });
  const [isGenerating, setIsGenerating] = useState(false);

  const activeEvidence = useMemo(
    () => activeCase?.evidenceUnits.filter((unit) => !unit.removedAt) ?? [],
    [activeCase?.evidenceUnits]
  );

  if (!activeCase) return <div className="empty-state"><h3>No active case</h3></div>;

  const handleScore = (dimension: Dimension, key: SubCriteriaKey, score: ScoreLevel) => {
    dispatch({
      type: 'UPDATE_SCORE',
      caseId: activeCase.id,
      dimension,
      subCriteriaKey: key,
      update: { score, confidence: score > 0 ? 'medium' : 'insufficient' },
    });
  };

  const updateScore = (dimension: Dimension, key: SubCriteriaKey, update: {
    confidence?: Confidence;
    notes?: string;
    evidenceRefs?: string[];
    disagreementFlag?: boolean;
    approvalStatus?: ReviewStatus;
    approvedBy?: string;
  }) => {
    dispatch({ type: 'UPDATE_SCORE', caseId: activeCase.id, dimension, subCriteriaKey: key, update });
  };

  const runSuggestions = async () => {
    setIsGenerating(true);
    try {
      const suggestions = await generateScoreSuggestions(DIMENSIONS, activeEvidence, activeCase.context.leadAssessor);
      dispatch({
        type: 'SET_SCORE_SUGGESTIONS',
        caseId: activeCase.id,
        suggestions,
      });
    } catch (e) {
      console.error(e);
      alert('Failed to generate LLM suggestions. Check console for details.');
    } finally {
      setIsGenerating(false);
    }
  };

  const runDiagnostic = () => {
    dispatch({ type: 'COMPUTE_DIAGNOSTIC', caseId: activeCase.id });
    dispatch({ type: 'SET_CASE_STATUS', caseId: activeCase.id, status: 'diagnostic' });
    navigate('/case/diagnostic');
  };

  const getDimScore = (dimension: Dimension) => computeDimensionScore(dimension, activeCase.scores[dimension].subCriteria);

  const addSignoff = () => {
    if (!signoff.reviewerName.trim()) return;
    dispatch({
      type: 'ADD_SIGNOFF',
      caseId: activeCase.id,
      signoff: {
        id: crypto.randomUUID(),
        reviewerName: signoff.reviewerName,
        role: signoff.role,
        notes: signoff.notes,
        signedAt: new Date().toISOString(),
      },
    });
    setSignoff({ reviewerName: '', role: 'Lead reviewer', notes: '' });
  };

  return (
    <div className="animate-in">
      <div className="page-header">
        <h1 className="page-title">Step 3: KIEA Scoring</h1>
        <p className="page-subtitle">
          Score each sub-criterion 0-3, link evidence, record reviewer judgement, and optionally use transparent rule-based suggestions.
        </p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <button className="btn btn-secondary" onClick={runSuggestions} disabled={isGenerating}>
          {isGenerating ? 'Generating LLM Suggestions...' : 'Generate LLM Suggestions'}
        </button>
        <span className="badge">{activeCase.scoreSuggestions.length} suggestions logged</span>
      </div>

      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        {DIMENSIONS.map((dimension) => {
          const computed = getDimScore(dimension);
          const def = DIMENSION_DEFS[dimension];
          const threshold = activeCase.contextThresholds[dimension];
          const pct = (computed.finalScore / 3) * 100;
          return (
            <div key={dimension} className={`card dim-card dim-${dimension}`} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>{def.icon}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{def.label}</div>
              <div className={`score-gauge dim-${dimension}`} style={gaugeStyle(pct, '0 auto')}>
                {computed.finalScore.toFixed(1)}
              </div>
              {computed.isCapped && (
                <div className="cap-warning" style={{ marginTop: '0.75rem', fontSize: '0.7rem' }}>
                  Cap: {computed.capExplanation.substring(0, 80)}...
                </div>
              )}
              <div style={{ marginTop: '0.5rem', fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                Threshold: {threshold.min}-{threshold.max} {threshold.required ? '(Required)' : ''}
              </div>
            </div>
          );
        })}
      </div>

      {DIMENSIONS.map((dimension) => {
        const def = DIMENSION_DEFS[dimension];
        return (
          <div key={dimension} className={`card dim-card dim-${dimension}`} style={{ marginBottom: '1.25rem' }}>
            <div className="card-header">
              <div>
                <h3 className="card-title">{def.icon} {def.fullLabel} ({dimension})</h3>
                <p className="card-subtitle">{def.theoreticalFoundation.substring(0, 140)}...</p>
              </div>
            </div>
            <div className="score-slider-group">
              {def.subCriteria.map((criterion) => {
                const currentScore = activeCase.scores[dimension].subCriteria.find((item) => item.key === criterion.key);
                const score = currentScore?.score ?? 0;
                const suggestion = suggestionFor(activeCase.scoreSuggestions, dimension, criterion.key);
                const candidateEvidence = evidenceForCriterion(activeEvidence, dimension, criterion.key, currentScore?.evidenceRefs ?? []);
                return (
                  <div key={criterion.key} className="score-slider-item">
                    <div className="score-slider-label">
                      <span>{criterion.label}</span>
                      <span className="score-slider-value" style={{ background: `var(--${dimension.toLowerCase()}-bg)`, color: `var(--${dimension.toLowerCase()}-color)` }}>
                        {SCORE_LABELS[score]}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                      <em>Q: {criterion.diagnosticQuestion}</em>
                    </div>
                    <div className="score-buttons">
                      {([0, 1, 2, 3] as ScoreLevel[]).map((candidate) => (
                        <button
                          key={candidate}
                          className={`score-btn ${score === candidate ? `active dim-${dimension}` : ''}`}
                          onClick={() => handleScore(dimension, criterion.key, candidate)}
                          title={criterion.rubric.find((entry) => entry.score === candidate)?.label}
                        >
                          {candidate}
                        </button>
                      ))}
                    </div>
                    {suggestion && (
                      <div className="suggestion-panel">
                        <div>
                          <strong>LLM Suggestion:</strong> {suggestion.suggestedScore}/3 ({suggestion.confidence})
                          <div style={{ color: 'var(--text-muted)' }}>{suggestion.rationale}</div>
                        </div>
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => dispatch({ type: 'ACCEPT_SCORE_SUGGESTION', caseId: activeCase.id, suggestionId: suggestion.id, actor: activeCase.context.leadAssessor })}
                        >
                          Accept for review
                        </button>
                      </div>
                    )}
                    <div className="review-grid">
                      <div className="form-group">
                        <label className="form-label">Confidence</label>
                        <select
                          className="form-select"
                          value={currentScore?.confidence ?? 'insufficient'}
                          onChange={(event) => updateScore(dimension, criterion.key, { confidence: event.target.value as Confidence })}
                        >
                          {CONFIDENCE_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Approval</label>
                        <select
                          className="form-select"
                          value={currentScore?.approvalStatus ?? 'unreviewed'}
                          onChange={(event) => updateScore(dimension, criterion.key, {
                            approvalStatus: event.target.value as ReviewStatus,
                            approvedBy: event.target.value === 'approved' ? activeCase.context.leadAssessor : undefined,
                          })}
                        >
                          {REVIEW_OPTIONS.map((option) => <option key={option} value={option}>{option.replace('_', ' ')}</option>)}
                        </select>
                      </div>
                      <label className="checkbox-line">
                        <input
                          type="checkbox"
                          checked={currentScore?.disagreementFlag ?? false}
                          onChange={(event) => updateScore(dimension, criterion.key, { disagreementFlag: event.target.checked })}
                        />
                        Disagreement needs follow-up
                      </label>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Reviewer Notes</label>
                      <textarea
                        className="form-textarea"
                        value={currentScore?.reviewerNotes ?? ''}
                        onChange={(event) => updateScore(dimension, criterion.key, { notes: event.target.value })}
                        placeholder="Rationale, caveats, and reviewer judgement..."
                      />
                    </div>
                    <div className="evidence-link-panel">
                      <div className="form-label">Linked Evidence</div>
                      {candidateEvidence.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>No candidate evidence tagged for this criterion.</p>
                      ) : (
                        candidateEvidence.map((unit) => {
                          const refs = currentScore?.evidenceRefs ?? [];
                          const checked = refs.includes(unit.id);
                          return (
                            <label key={unit.id} className="evidence-check">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(event) => {
                                  const nextRefs = event.target.checked
                                    ? [...refs, unit.id]
                                    : refs.filter((id) => id !== unit.id);
                                  updateScore(dimension, criterion.key, { evidenceRefs: nextRefs });
                                }}
                              />
                              <span>
                                <strong>{unit.sourceDocumentName}</strong>: {unit.excerpt.substring(0, 180)}
                                {unit.excerpt.length > 180 ? '...' : ''}
                              </span>
                            </label>
                          );
                        })
                      )}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      {criterion.rubric.find((entry) => entry.score === score)?.descriptions[criterion.key] || ''}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="card-title" style={{ marginBottom: '1rem' }}>Reviewer Sign-off</h3>
        <div className="grid-3">
          <div className="form-group">
            <label className="form-label">Reviewer Name</label>
            <input className="form-input" value={signoff.reviewerName} onChange={(event) => setSignoff((current) => ({ ...current, reviewerName: event.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Role</label>
            <input className="form-input" value={signoff.role} onChange={(event) => setSignoff((current) => ({ ...current, role: event.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <input className="form-input" value={signoff.notes} onChange={(event) => setSignoff((current) => ({ ...current, notes: event.target.value }))} />
          </div>
        </div>
        <button className="btn btn-secondary" style={{ marginTop: '1rem' }} onClick={addSignoff}>Record Sign-off</button>
        {activeCase.reviewerSignoffs.length > 0 && (
          <div className="evidence-tags">
            {activeCase.reviewerSignoffs.map((item) => <span className="mini-chip" key={item.id}>{item.reviewerName} - {item.role}</span>)}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
        <button className="btn btn-secondary" onClick={() => navigate('/case/evidence')}>
          Back to Evidence
        </button>
        <button className="btn btn-primary" onClick={runDiagnostic} style={{ fontSize: '1rem', padding: '0.75rem 1.5rem' }}>
          Run Diagnostic
        </button>
      </div>
    </div>
  );
}

function evidenceForCriterion(
  evidenceUnits: EvidenceUnit[],
  dimension: Dimension,
  key: SubCriteriaKey,
  refs: string[]
): EvidenceUnit[] {
  const selected = evidenceUnits.filter((unit) => refs.includes(unit.id));
  const candidates = evidenceUnits.filter(
    (unit) => unit.subCriteriaMapping.includes(key) || unit.dimensionMapping.includes(dimension)
  );
  const byId = new Map([...selected, ...candidates].map((unit) => [unit.id, unit]));
  return Array.from(byId.values());
}

function gaugeStyle(pct: number, margin: string): CSSProperties {
  return { '--gauge-pct': pct, margin } as CSSProperties;
}
