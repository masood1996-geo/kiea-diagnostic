import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerSrc from 'pdfjs-dist/build/pdf.worker.mjs?url';
import { DIMENSION_DEFS, DIMENSIONS } from './rubrics';
import type {
  Confidence,
  Dimension,
  EvidenceSourceType,
  EvidenceUnit,
  ExtractionLog,
  SourceLocator,
  SubCriteriaKey,
  UploadedDocument,
} from './types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerSrc;

const PARSER_VERSION = 'kiea-extractor-v1';

const SOURCE_TYPE_BY_EXTENSION: Record<string, EvidenceSourceType> = {
  txt: 'report',
  md: 'report',
  csv: 'survey',
  pdf: 'policy_document',
};

const KEYWORDS: Record<SubCriteriaKey, string[]> = {
  integration: ['indigenous', 'local knowledge', 'joint fact', 'co-production', 'multiple sources'],
  credibility: ['validated', 'uncertainty', 'trusted', 'assumption', 'peer review', 'quality control'],
  accessibility: ['translation', 'accessible', 'plain language', 'workshop', 'visual', 'jargon'],
  traceability: ['decision record', 'evidence cited', 'minutes', 'justification', 'traceable'],
  authority: ['statute', 'mandate', 'binding', 'authority', 'legal', 'charter'],
  pathways: ['procedure', 'timeline', 'pathway', 'routing', 'submitted to', 'formal process'],
  review_mechanisms: ['review', 'appeal', 'accountability', 'challenge', 'ombudsperson'],
  rule_revision: ['revise', 'amend', 'revision', 'update rules', 'change rules'],
  representation: ['marginalized', 'women', 'indigenous', 'representation', 'quota', 'affected groups'],
  burden_mitigation: ['stipend', 'travel', 'childcare', 'translation', 'compensation', 'accessibility'],
  elite_safeguards: ['elite capture', 'independent facilitator', 'safeguard', 'minority', 'transparency'],
  equity_outcomes: ['distribution', 'equitable', 'vulnerable', 'burden', 'benefit', 'inequality'],
  monitoring: ['monitoring', 'sensor', 'data collection', 'hydrological', 'community observation'],
  revision_legitimacy: ['trigger', 'threshold', 'pre-agreed', 'legitimate revision', 'review cycle'],
  learning_feedback: ['feedback', 'lesson', 'learning', 'evaluation', 'after action'],
  longterm_capacity: ['budget', 'staff', 'sustained', 'capacity', 'funding', 'institutionalized'],
};

const DIMENSION_KEYWORDS: Record<Dimension, string[]> = {
  K: ['knowledge', 'evidence', 'uncertainty', 'translation', 'data', 'local knowledge'],
  I: ['institution', 'authority', 'procedure', 'mandate', 'statute', 'budget'],
  E: ['equity', 'representation', 'marginalized', 'burden', 'elite', 'vulnerable'],
  A: ['adaptive', 'monitoring', 'trigger', 'revision', 'feedback', 'learning'],
};

export interface ExtractedDocumentResult {
  document: UploadedDocument;
  log: ExtractionLog;
  text: string;
  evidenceUnits: EvidenceUnit[];
}

export interface DocumentMetadata {
  type?: EvidenceSourceType;
  date?: string;
  institution?: string;
}

export async function extractUploadedDocument(file: File, metadata: DocumentMetadata = {}): Promise<ExtractedDocumentResult> {
  const documentId = crypto.randomUUID();
  const startedAt = new Date().toISOString();
  const extension = file.name.split('.').pop()?.toLowerCase() || '';
  const parser = extension === 'pdf' || file.type === 'application/pdf' ? 'pdfjs-dist' : 'browser-file-text';
  const warnings: string[] = [];

  let text = '';
  try {
    text = parser === 'pdfjs-dist' ? await extractPdfText(file) : await file.text();
  } catch (error) {
    warnings.push(error instanceof Error ? error.message : 'Unknown extraction failure');
  }

  const textHash = await hashText(text);
  const evidenceUnits = createEvidenceUnitsFromText({
    documentId,
    documentName: file.name,
    text,
    date: metadata.date || new Date().toISOString().split('T')[0],
    institution: metadata.institution || '',
  });
  const completedAt = new Date().toISOString();
  const logId = crypto.randomUUID();
  const textStats = getTextStats(text);

  const document: UploadedDocument = {
    id: documentId,
    name: file.name,
    type: metadata.type || SOURCE_TYPE_BY_EXTENSION[extension] || 'other',
    date: metadata.date || new Date().toISOString().split('T')[0],
    institution: metadata.institution || '',
    size: file.size,
    mimeType: file.type || inferMimeType(extension),
    uploadedAt: startedAt,
    extractionStatus: warnings.length > 0 ? 'failed' : 'completed',
    parser,
    parserVersion: PARSER_VERSION,
    textHash,
    textLength: textStats.textLength,
    wordCount: textStats.wordCount,
    extractionLogIds: [logId],
    evidenceUnits: evidenceUnits.map((unit) => unit.id),
    sourceTextPreview: text.slice(0, 500),
  };

  const log: ExtractionLog = {
    id: logId,
    documentId,
    documentName: file.name,
    parser,
    parserVersion: PARSER_VERSION,
    status: document.extractionStatus,
    startedAt,
    completedAt,
    textLength: textStats.textLength,
    wordCount: textStats.wordCount,
    evidenceUnitIds: evidenceUnits.map((unit) => unit.id),
    warnings,
    error: warnings[0],
  };

  return {
    document,
    log,
    text,
    evidenceUnits: evidenceUnits.map((unit) => ({ ...unit, extractionLogId: logId })),
  };
}

export function createManualEvidenceUnit(input: {
  sourceDocumentName: string;
  date: string;
  speaker: string;
  excerpt: string;
  dimensionMapping: Dimension[];
  subCriteriaMapping: SubCriteriaKey[];
}): EvidenceUnit {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    sourceDocumentId: 'manual',
    sourceDocumentName: input.sourceDocumentName || 'Manual entry',
    sourceLinkLabel: input.sourceDocumentName || 'Manual entry',
    date: input.date || now.split('T')[0],
    speaker: input.speaker,
    excerpt: input.excerpt,
    dimensionMapping: input.dimensionMapping,
    subCriteriaMapping: input.subCriteriaMapping,
    confidence: input.subCriteriaMapping.length > 0 ? 'medium' : 'low',
    isEdited: false,
    createdAt: now,
  };
}

function createEvidenceUnitsFromText(input: {
  documentId: string;
  documentName: string;
  text: string;
  date: string;
  institution: string;
}): EvidenceUnit[] {
  const chunks = splitIntoEvidenceChunks(input.text);
  const now = new Date().toISOString();

  return chunks
    .map((chunk) => {
      const mapping = inferMappings(chunk.text);
      return {
        id: crypto.randomUUID(),
        sourceDocumentId: input.documentId,
        sourceDocumentName: input.documentName,
        sourceLinkLabel: `${input.documentName} @ chars ${chunk.locator.startOffset}-${chunk.locator.endOffset}`,
        locator: chunk.locator,
        date: input.date,
        speaker: input.institution,
        excerpt: chunk.text,
        dimensionMapping: mapping.dimensions,
        subCriteriaMapping: mapping.subCriteria,
        confidence: mapping.confidence,
        isEdited: false,
        createdAt: now,
        suggestion: mapping.subCriteria.length > 0
          ? {
              modelName: 'kiea-rule-assist',
              modelVersion: '1.0.0',
              promptVersion: 'rubric-keyword-v1',
              rationale: 'Mapped by transparent keyword matches against KIEA rubric terms.',
            }
          : undefined,
      } satisfies EvidenceUnit;
    })
    .filter((unit) => unit.dimensionMapping.length > 0 || unit.excerpt.length > 160)
    .slice(0, 40);
}

function splitIntoEvidenceChunks(text: string): Array<{ text: string; locator: SourceLocator }> {
  const normalized = text.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').trim();
  if (!normalized) return [];
  const paragraphMatches = Array.from(normalized.matchAll(/[^\n]+(?:\n|$)/g));
  const chunks: Array<{ text: string; locator: SourceLocator }> = [];

  for (const match of paragraphMatches) {
    const raw = match[0].trim();
    if (raw.length < 80) continue;
    const excerpt = raw.length > 700 ? `${raw.slice(0, 697)}...` : raw;
    const startOffset = match.index ?? 0;
    chunks.push({
      text: excerpt,
      locator: {
        startOffset,
        endOffset: startOffset + raw.length,
      },
    });
  }

  if (chunks.length > 0) return chunks;

  const sentences = normalized.match(/[^.!?]+[.!?]+/g) || [normalized];
  let cursor = 0;
  return sentences
    .map((sentence) => {
      const clean = sentence.trim();
      const startOffset = normalized.indexOf(clean, cursor);
      cursor = startOffset + clean.length;
      return {
        text: clean,
        locator: { startOffset, endOffset: startOffset + clean.length },
      };
    })
    .filter((chunk) => chunk.text.length >= 80);
}

function inferMappings(text: string): {
  dimensions: Dimension[];
  subCriteria: SubCriteriaKey[];
  confidence: Confidence;
} {
  const haystack = text.toLowerCase();
  const subCriteria = Object.entries(KEYWORDS)
    .filter(([, terms]) => terms.some((term) => haystack.includes(term)))
    .map(([key]) => key as SubCriteriaKey);
  const dimensions = DIMENSIONS.filter((dimension) => {
    const directHit = DIMENSION_KEYWORDS[dimension].some((term) => haystack.includes(term));
    const subHit = DIMENSION_DEFS[dimension].subCriteria.some((criterion) => subCriteria.includes(criterion.key));
    return directHit || subHit;
  });
  const matchCount = subCriteria.length + dimensions.length;
  const confidence: Confidence = matchCount >= 4 ? 'high' : matchCount >= 2 ? 'medium' : matchCount >= 1 ? 'low' : 'insufficient';

  return { dimensions, subCriteria, confidence };
}

async function extractPdfText(file: File): Promise<string> {
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const pages: string[] = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (pageText) pages.push(`Page ${pageNumber}\n${pageText}`);
  }

  return pages.join('\n\n');
}

function getTextStats(text: string): { textLength: number; wordCount: number } {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return { textLength: text.length, wordCount: words };
}

async function hashText(text: string): Promise<string> {
  if (!crypto.subtle) return `len-${text.length}`;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function inferMimeType(extension: string): string {
  if (extension === 'pdf') return 'application/pdf';
  if (extension === 'csv') return 'text/csv';
  if (extension === 'md') return 'text/markdown';
  return 'text/plain';
}
