import { useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { DIMENSION_DEFS, DIMENSIONS } from '../lib/rubrics';
import { createManualEvidenceUnit, extractUploadedDocument } from '../lib/extraction';
import { createStorageAdapter } from '../lib/persistence';
import { generateScoreSuggestions } from '../lib/suggestions';
import { useApp } from '../lib/store';
import type { Dimension, EvidenceSourceType, SubCriteriaKey } from '../lib/types';

const storage = createStorageAdapter();

const SOURCE_OPTIONS: Array<{ value: EvidenceSourceType; label: string }> = [
  { value: 'survey', label: 'Survey' },
  { value: 'interview', label: 'Interview' },
  { value: 'policy_document', label: 'Policy document' },
  { value: 'report', label: 'Report' },
  { value: 'minutes', label: 'Minutes' },
  { value: 'other', label: 'Other' },
];

export default function Evidence() {
  const { activeCase, dispatch } = useApp();
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');
  const [uploadMeta, setUploadMeta] = useState({
    type: 'report' as EvidenceSourceType,
    institution: '',
    date: new Date().toISOString().split('T')[0],
  });
  const [form, setForm] = useState({
    excerpt: '',
    source: '',
    speaker: '',
    date: new Date().toISOString().split('T')[0],
    dims: [] as Dimension[],
    subCriteria: [] as SubCriteriaKey[],
  });

  if (!activeCase) return <div className="empty-state"><h3>No active case</h3></div>;

  const activeEvidence = activeCase.evidenceUnits.filter((unit) => !unit.removedAt);

  const addEvidence = async () => {
    if (!form.excerpt.trim()) return;
    const unit = createManualEvidenceUnit({
      sourceDocumentName: form.source || 'Manual entry',
      date: form.date,
      speaker: form.speaker,
      excerpt: form.excerpt,
      dimensionMapping: form.dims,
      subCriteriaMapping: form.subCriteria,
    });
    dispatch({ type: 'ADD_EVIDENCE', caseId: activeCase.id, evidence: unit });
    try {
      const suggestions = await generateScoreSuggestions(DIMENSIONS, [...activeEvidence, unit], activeCase.context.leadAssessor);
      dispatch({
        type: 'SET_SCORE_SUGGESTIONS',
        caseId: activeCase.id,
        suggestions,
      });
    } catch (e) {
      console.error("Failed to generate suggestions", e);
    }
    setForm({
      excerpt: '',
      source: '',
      speaker: '',
      date: new Date().toISOString().split('T')[0],
      dims: [],
      subCriteria: [],
    });
    setShowForm(false);
  };

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsExtracting(true);
    setUploadMessage(`Extracting ${file.name}...`);
    try {
      const result = await extractUploadedDocument(file, uploadMeta);
      await storage.saveDocumentText(result.document.id, result.text);
      dispatch({ type: 'ADD_DOCUMENT', caseId: activeCase.id, document: result.document });
      dispatch({ type: 'ADD_EXTRACTION_LOG', caseId: activeCase.id, log: result.log });
      dispatch({ type: 'ADD_EVIDENCE_BATCH', caseId: activeCase.id, evidenceUnits: result.evidenceUnits });
      try {
        const suggestions = await generateScoreSuggestions(DIMENSIONS, [...activeEvidence, ...result.evidenceUnits], activeCase.context.leadAssessor);
        dispatch({
          type: 'SET_SCORE_SUGGESTIONS',
          caseId: activeCase.id,
          suggestions,
        });
      } catch (e) {
        console.error("Failed to generate suggestions", e);
      }
      setUploadMessage(
        `${result.document.name}: extracted ${result.evidenceUnits.length} evidence unit(s), ${result.document.wordCount} words.`
      );
    } catch (error) {
      setUploadMessage(error instanceof Error ? error.message : 'Extraction failed.');
    } finally {
      setIsExtracting(false);
      event.target.value = '';
    }
  };

  const toggleDim = (dimension: Dimension) => {
    setForm((current) => ({
      ...current,
      dims: current.dims.includes(dimension)
        ? current.dims.filter((item) => item !== dimension)
        : [...current.dims, dimension],
    }));
  };

  const toggleSubCriteria = (key: SubCriteriaKey) => {
    setForm((current) => ({
      ...current,
      subCriteria: current.subCriteria.includes(key)
        ? current.subCriteria.filter((item) => item !== key)
        : [...current.subCriteria, key],
    }));
  };

  const proceed = () => {
    dispatch({ type: 'SET_CASE_STATUS', caseId: activeCase.id, status: 'scoring' });
    navigate('/case/scoring');
  };

  return (
    <div className="animate-in">
      <div className="page-header">
        <h1 className="page-title">Step 2: Evidence</h1>
        <p className="page-subtitle">
          Upload surveys, interviews, policy documents, or reports. Extracted evidence keeps document provenance, source locators, and KIEA tags.
        </p>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Document Upload & Extraction</h3>
            <p className="card-subtitle">Supports text, markdown, CSV, and PDF text extraction.</p>
          </div>
        </div>
        <div className="grid-4">
          <div className="form-group">
            <label className="form-label">Source Type</label>
            <select
              className="form-select"
              value={uploadMeta.type}
              onChange={(event) => setUploadMeta((current) => ({ ...current, type: event.target.value as EvidenceSourceType }))}
            >
              {SOURCE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Institution / Speaker</label>
            <input
              className="form-input"
              value={uploadMeta.institution}
              onChange={(event) => setUploadMeta((current) => ({ ...current, institution: event.target.value }))}
              placeholder="e.g., Basin Authority"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Document Date</label>
            <input
              className="form-input"
              type="date"
              value={uploadMeta.date}
              onChange={(event) => setUploadMeta((current) => ({ ...current, date: event.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Upload File</label>
            <input
              className="form-input"
              type="file"
              accept=".txt,.md,.csv,.pdf,text/plain,text/markdown,text/csv,application/pdf"
              disabled={isExtracting}
              onChange={handleUpload}
            />
          </div>
        </div>
        {uploadMessage && (
          <div className={`alert ${uploadMessage.includes('failed') ? 'warning' : 'info'}`} style={{ marginTop: '1rem' }}>
            <div>{uploadMessage}</div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          + Add Manual Evidence
        </button>
        <button className="btn btn-secondary" onClick={proceed}>
          Continue to Scoring
        </button>
      </div>

      {showForm && (
        <div className="card slide-up" style={{ marginBottom: '1.5rem' }}>
          <h3 className="card-title" style={{ marginBottom: '1rem' }}>New Evidence Unit</h3>
          <div className="grid-2" style={{ marginBottom: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Source Document</label>
              <input className="form-input" value={form.source} onChange={(event) => setForm((current) => ({ ...current, source: event.target.value }))} placeholder="e.g., Basin Committee Minutes 2024" />
            </div>
            <div className="form-group">
              <label className="form-label">Speaker / Institution</label>
              <input className="form-input" value={form.speaker} onChange={(event) => setForm((current) => ({ ...current, speaker: event.target.value }))} placeholder="e.g., Ministry of Water" />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label className="form-label">Evidence Excerpt</label>
            <textarea className="form-textarea" rows={4} value={form.excerpt} onChange={(event) => setForm((current) => ({ ...current, excerpt: event.target.value }))} placeholder="Paste or type the relevant excerpt..." />
          </div>
          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label className="form-label">Dimension Tags</label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {DIMENSIONS.map((dimension) => (
                <button
                  key={dimension}
                  className={`btn btn-sm ${form.dims.includes(dimension) ? '' : 'btn-ghost'}`}
                  style={form.dims.includes(dimension) ? { background: `var(--${dimension.toLowerCase()}-color)`, color: 'var(--bg-primary)' } : {}}
                  onClick={() => toggleDim(dimension)}
                >
                  {dimension}
                </button>
              ))}
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label className="form-label">Sub-criteria Tags</label>
            <div className="tag-grid">
              {DIMENSIONS.flatMap((dimension) =>
                DIMENSION_DEFS[dimension].subCriteria.map((criterion) => (
                  <button
                    key={criterion.key}
                    className={`tag-option ${form.subCriteria.includes(criterion.key) ? `active dim-${dimension}` : ''}`}
                    onClick={() => toggleSubCriteria(criterion.key)}
                  >
                    {dimension}: {criterion.label}
                  </button>
                ))
              )}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-primary" onClick={addEvidence}>Add Evidence</button>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="grid-3" style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <div className="card-subtitle">Documents</div>
          <div className="metric-value">{activeCase.documents.length}</div>
        </div>
        <div className="card">
          <div className="card-subtitle">Evidence units</div>
          <div className="metric-value">{activeEvidence.length}</div>
        </div>
        <div className="card">
          <div className="card-subtitle">Extraction logs</div>
          <div className="metric-value">{activeCase.extractionLogs.length}</div>
        </div>
      </div>

      {activeEvidence.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="icon">DOC</div>
            <h3>No evidence units yet</h3>
            <p>Upload a document or add excerpts from interviews, surveys, or policy reports.</p>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {activeEvidence.map((unit) => (
            <div key={unit.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem', gap: '1rem' }}>
                <div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {unit.sourceLinkLabel} {unit.speaker && `- ${unit.speaker}`}
                  </span>
                  {unit.locator && (
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                      Source chars {unit.locator.startOffset}-{unit.locator.endOffset}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  {unit.dimensionMapping.map((dimension) => <span key={dimension} className={`badge dim-${dimension}`}>{dimension}</span>)}
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ color: 'var(--severity-critical)', marginLeft: '0.5rem' }}
                    onClick={() => dispatch({ type: 'REMOVE_EVIDENCE', caseId: activeCase.id, evidenceId: unit.id, actor: activeCase.context.leadAssessor })}
                  >
                    Remove
                  </button>
                </div>
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontStyle: 'italic', borderLeft: '3px solid var(--border)', paddingLeft: '0.75rem' }}>
                "{unit.excerpt}"
              </p>
              {unit.subCriteriaMapping.length > 0 && (
                <div className="evidence-tags">
                  {unit.subCriteriaMapping.map((key) => <span key={key} className="mini-chip">{key}</span>)}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
