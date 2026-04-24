import { DIMENSION_DEFS, DIMENSIONS } from './rubrics';
import type { DiagnosticCase, Dimension, EvidenceUnit, SubCriteriaScore } from './types';

export const EXPORT_METHOD_VERSION = 'kiea-export-v1.0.0';

export function generateJSONExport(diagnosticCase: DiagnosticCase): string {
  return JSON.stringify(
    {
      methodVersion: EXPORT_METHOD_VERSION,
      generatedAt: new Date().toISOString(),
      case: diagnosticCase,
    },
    null,
    2
  );
}

export function generateCSVExport(diagnosticCase: DiagnosticCase): string {
  const rows = [
    ['Dimension', 'Sub-criterion', 'Score', 'Confidence', 'Approval', 'Disagreement', 'Evidence (Text)', 'AI Rationale', 'Reviewer notes'],
  ];

  for (const dimension of DIMENSIONS) {
    for (const criterion of diagnosticCase.scores[dimension].subCriteria) {
      const evidenceTexts = criterion.evidenceRefs
        .map((id) => diagnosticCase.evidenceUnits.find((unit) => unit.id === id))
        .filter((unit): unit is EvidenceUnit => Boolean(unit))
        .map((unit) => `[${unit.sourceDocumentName}]: ${unit.excerpt}`)
        .join('\n\n');

      const suggestion = criterion.acceptedSuggestionId
        ? diagnosticCase.scoreSuggestions.find((s) => s.id === criterion.acceptedSuggestionId)
        : null;

      rows.push([
        dimension,
        criterion.label,
        String(criterion.score),
        criterion.confidence,
        criterion.approvalStatus,
        criterion.disagreementFlag ? 'yes' : 'no',
        evidenceTexts,
        suggestion?.rationale || '',
        criterion.reviewerNotes,
      ]);
    }
  }

  rows.push([]);
  rows.push(['Dimension', 'Raw Score', 'Final Score', 'Capped', 'Cap Explanation']);
  for (const dimension of DIMENSIONS) {
    const score = diagnosticCase.scores[dimension];
    rows.push([
      dimension,
      String(score.rawScore),
      String(score.finalScore),
      score.isCapped ? 'yes' : 'no',
      score.capExplanation,
    ]);
  }

  return rows.map((row) => row.map(escapeCsv).join(',')).join('\n');
}

export function generateMarkdownReport(diagnosticCase: DiagnosticCase): string {
  const context = diagnosticCase.context;
  const binding = diagnosticCase.bindingConstraint;
  const lines: string[] = [
    '# KIEA Diagnostic Report',
    '',
    `**Method version:** ${EXPORT_METHOD_VERSION}`,
    `**Generated:** ${new Date().toISOString()}`,
    `**Case:** ${context.name || 'Untitled case'}`,
    `**Assessor:** ${context.leadAssessor || 'Not recorded'}`,
    `**Date:** ${context.date}`,
    `**Basin:** ${context.basinName || 'Not recorded'}`,
    `**Hazard type:** ${context.hazardType.replace('_', '-')}`,
    `**Context profile:** ${diagnosticCase.contextProfile.replace('_', '-')}`,
    '',
    '## Executive Summary',
    '',
  ];

  if (binding) {
    lines.push(
      `The binding constraint is **${DIMENSION_DEFS[binding].fullLabel} (${binding})**, scoring ${diagnosticCase.scores[binding].finalScore.toFixed(2)} out of 3.0.`
    );
  } else {
    lines.push('No binding constraint has been computed yet.');
  }

  if (diagnosticCase.secondaryConstraints.length > 0) {
    lines.push(
      `Co-binding constraints: ${diagnosticCase.secondaryConstraints
        .map((dimension) => `${dimension} (${diagnosticCase.scores[dimension].finalScore.toFixed(2)})`)
        .join(', ')}.`
    );
  }

  lines.push('', '## Score Summary', '', '| Dimension | Raw | Final | Confidence | Capped |', '|---|---:|---:|---|---|');
  for (const dimension of DIMENSIONS) {
    const score = diagnosticCase.scores[dimension];
    lines.push(
      `| ${DIMENSION_DEFS[dimension].label} (${dimension}) | ${score.rawScore.toFixed(2)} | ${score.finalScore.toFixed(2)} | ${score.confidence} | ${score.isCapped ? 'Yes' : 'No'} |`
    );
  }

  lines.push('', '## Sub-criteria Methods Appendix', '');
  for (const dimension of DIMENSIONS) {
    lines.push(`### ${DIMENSION_DEFS[dimension].fullLabel} (${dimension})`, '');
    for (const criterion of diagnosticCase.scores[dimension].subCriteria) {
      lines.push(...renderCriterion(diagnosticCase, dimension, criterion));
    }
  }

  lines.push('', '## Evidence Register', '');
  const activeEvidence = diagnosticCase.evidenceUnits.filter((unit) => !unit.removedAt);
  if (activeEvidence.length === 0) {
    lines.push('No evidence units recorded.');
  } else {
    for (const unit of activeEvidence) lines.push(...renderEvidence(unit));
  }

  lines.push('', '## Extraction Logs', '');
  if (diagnosticCase.extractionLogs.length === 0) {
    lines.push('No extraction logs recorded.');
  } else {
    for (const log of diagnosticCase.extractionLogs) {
      lines.push(
        `- ${log.documentName}: ${log.status}, parser ${log.parser} ${log.parserVersion}, ${log.wordCount} words, ${log.evidenceUnitIds.length} evidence unit(s).`
      );
    }
  }

  lines.push('', '## Reviewer Sign-off', '');
  if (diagnosticCase.reviewerSignoffs.length === 0) {
    lines.push('No reviewer sign-off recorded.');
  } else {
    for (const signoff of diagnosticCase.reviewerSignoffs) {
      lines.push(`- ${signoff.reviewerName} (${signoff.role}) signed on ${signoff.signedAt}: ${signoff.notes || 'No notes.'}`);
    }
  }

  lines.push('', '## Audit Summary', '');
  if (diagnosticCase.auditEvents.length === 0) {
    lines.push('No audit events recorded.');
  } else {
    for (const event of diagnosticCase.auditEvents) {
      lines.push(`- ${event.createdAt} - ${event.actor} - ${event.type}: ${event.summary}`);
    }
  }

  lines.push('', '## Limitations', '');
  lines.push(
    'Decision support only. Rule-based score suggestions are transparent heuristics and do not replace reviewer judgement, stakeholder validation, or legal/policy due diligence.'
  );

  return `${lines.join('\n')}\n`;
}

export function downloadTextFile(contents: string, filename: string, mimeType: string): void {
  const blob = new Blob([contents], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function renderCriterion(diagnosticCase: DiagnosticCase, dimension: Dimension, criterion: SubCriteriaScore): string[] {
  const evidence = criterion.evidenceRefs
    .map((id) => diagnosticCase.evidenceUnits.find((unit) => unit.id === id))
    .filter((unit): unit is EvidenceUnit => Boolean(unit));

  const lines = [
    `#### ${criterion.label}`,
    '',
    `- Score: ${criterion.score}/3`,
    `- Confidence: ${criterion.confidence}`,
    `- Approval: ${criterion.approvalStatus}${criterion.approvedBy ? ` by ${criterion.approvedBy}` : ''}`,
    `- Disagreement flag: ${criterion.disagreementFlag ? 'Yes' : 'No'}`,
    `- Reviewer notes: ${criterion.reviewerNotes || 'None'}`,
    `- Evidence citations: ${evidence.length}`,
  ];

  if (criterion.acceptedSuggestionId) {
    const suggestion = diagnosticCase.scoreSuggestions.find((s) => s.id === criterion.acceptedSuggestionId);
    if (suggestion) {
      lines.push(`- AI Rationale: ${suggestion.rationale}`);
    } else {
      lines.push(`- Accepted suggestion: ${criterion.acceptedSuggestionId}`);
    }
  }
  const dimensionScore = diagnosticCase.scores[dimension];
  if (dimensionScore.isCapped) lines.push(`- Dimension cap note: ${dimensionScore.capExplanation}`);
  lines.push('');

  for (const unit of evidence) {
    lines.push(`> [${unit.id}] ${unit.sourceLinkLabel}: ${unit.excerpt}`);
    lines.push('');
  }

  return lines;
}

function renderEvidence(unit: EvidenceUnit): string[] {
  const tags = [...unit.dimensionMapping, ...unit.subCriteriaMapping].join(', ') || 'untagged';
  return [
    `### ${unit.id}`,
    '',
    `- Source: ${unit.sourceDocumentName}`,
    `- Locator: ${unit.locator ? `chars ${unit.locator.startOffset}-${unit.locator.endOffset}` : 'manual'}`,
    `- Speaker/institution: ${unit.speaker || 'Not recorded'}`,
    `- Tags: ${tags}`,
    `- Confidence: ${unit.confidence}`,
    '',
    `> ${unit.excerpt}`,
    '',
  ];
}

function escapeCsv(value: string): string {
  if (!/[",\n]/.test(value)) return value;
  return `"${value.replace(/"/g, '""')}"`;
}
