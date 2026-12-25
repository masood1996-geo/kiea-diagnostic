import { describe, expect, it } from 'vitest';
import { createBlankCase } from '../src/lib/engine';
import { generateCSVExport, generateJSONExport, generateMarkdownReport } from '../src/lib/exporters';

describe('auditable exports', () => {
  it('includes methods appendix and decision-support limitation in markdown', () => {
    const diagnosticCase = createBlankCase();
    diagnosticCase.context.name = 'Test Basin';
    diagnosticCase.bindingConstraint = 'K';
    diagnosticCase.auditEvents = [
      {
        id: 'audit-1',
        caseId: diagnosticCase.id,
        type: 'diagnostic_computed',
        actor: 'Reviewer',
        createdAt: '2026-04-24T00:00:00.000Z',
        summary: 'Diagnostic computed.',
      },
    ];

    const report = generateMarkdownReport(diagnosticCase);

    expect(report).toContain('## Sub-criteria Methods Appendix');
    expect(report).toContain('Decision support only');
    expect(report).toContain('Diagnostic computed.');
  });

  it('serializes score review fields in CSV', () => {
    const diagnosticCase = createBlankCase();
    diagnosticCase.evidenceUnits.push({
      id: 'ev-1',
      sourceDocumentId: 'doc-1',
      sourceDocumentName: 'minutes.pdf',
      sourceLinkLabel: 'minutes.pdf',
      date: '2026-01-01',
      speaker: '',
      excerpt: 'Committee minutes confirm the burden claim.',
      dimensionMapping: ['E'],
      subCriteriaMapping: ['burden_mitigation'],
      confidence: 'medium',
      isEdited: false,
      createdAt: '2026-01-02T00:00:00.000Z',
    });
    diagnosticCase.scores.K.subCriteria[0] = {
      ...diagnosticCase.scores.K.subCriteria[0],
      score: 2,
      confidence: 'medium',
      evidenceRefs: ['ev-1'],
      reviewerNotes: 'Supported by uploaded minutes.',
      approvalStatus: 'approved',
      disagreementFlag: true,
    };

    const csv = generateCSVExport(diagnosticCase);

    // CSV embeds evidence text (with document provenance) instead of raw IDs.
    expect(csv).toContain('Evidence (Text)');
    expect(csv).toContain('[minutes.pdf]: Committee minutes confirm the burden claim.');
    expect(csv).toContain('Supported by uploaded minutes.');
  });

  it('wraps JSON exports with method metadata', () => {
    const diagnosticCase = createBlankCase();
    const parsed = JSON.parse(generateJSONExport(diagnosticCase)) as { methodVersion: string; case: { id: string } };

    expect(parsed.methodVersion).toBe('kiea-export-v1.0.0');
    expect(parsed.case.id).toBe(diagnosticCase.id);
  });
});
