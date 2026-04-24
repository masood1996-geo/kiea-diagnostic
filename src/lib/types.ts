// =============================================================================
// KIEA Diagnostic Engine - Core Type Definitions
// =============================================================================

export type Dimension = 'K' | 'I' | 'E' | 'A';

export type HazardType = 'rapid_onset' | 'slow_onset' | 'chronic' | 'compound';

export type ContextProfile =
  | 'normal'
  | 'rapid_onset'
  | 'slow_onset'
  | 'equity_intensive'
  | 'data_poor';

export type GovernanceScale = 'local' | 'basin' | 'transboundary';

export type ScoreLevel = 0 | 1 | 2 | 3;

export type Confidence = 'high' | 'medium' | 'low' | 'insufficient';

export type EvidenceSourceType =
  | 'survey'
  | 'interview'
  | 'policy_document'
  | 'report'
  | 'minutes'
  | 'other';

export type ExtractionStatus = 'manual' | 'pending' | 'completed' | 'failed';

export type ReviewStatus = 'unreviewed' | 'approved' | 'rejected' | 'needs_discussion';

export type AuditEventType =
  | 'case_created'
  | 'context_updated'
  | 'document_uploaded'
  | 'evidence_extracted'
  | 'evidence_created'
  | 'evidence_updated'
  | 'evidence_removed'
  | 'score_updated'
  | 'score_suggestion_accepted'
  | 'diagnostic_computed'
  | 'export_generated'
  | 'review_signed_off';

export type KSubCriteria = 'integration' | 'credibility' | 'accessibility' | 'traceability';
export type ISubCriteria = 'authority' | 'pathways' | 'review_mechanisms' | 'rule_revision';
export type ESubCriteria = 'representation' | 'burden_mitigation' | 'elite_safeguards' | 'equity_outcomes';
export type ASubCriteria = 'monitoring' | 'revision_legitimacy' | 'learning_feedback' | 'longterm_capacity';

export type SubCriteriaKey = KSubCriteria | ISubCriteria | ESubCriteria | ASubCriteria;

export interface SourceLocator {
  page?: number;
  startOffset: number;
  endOffset: number;
  sectionTitle?: string;
}

export interface ScoreSuggestion {
  id: string;
  dimension: Dimension;
  subCriteriaKey: SubCriteriaKey;
  suggestedScore: ScoreLevel;
  confidence: Confidence;
  rationale: string;
  evidenceRefs: string[];
  modelName: 'kiea-rule-assist';
  modelVersion: string;
  promptVersion: string;
  createdAt: string;
  requiresReview: true;
  acceptedAt?: string;
  acceptedBy?: string;
}

export interface SubCriteriaScore {
  key: SubCriteriaKey;
  label: string;
  score: ScoreLevel;
  confidence: Confidence;
  evidenceRefs: string[];
  reviewerNotes: string;
  disagreementFlag: boolean;
  approvalStatus: ReviewStatus;
  approvedBy?: string;
  approvedAt?: string;
  acceptedSuggestionId?: string;
  updatedAt?: string;
}

export interface DimensionScore {
  dimension: Dimension;
  label: string;
  subCriteria: SubCriteriaScore[];
  rawScore: number;
  sufficiencyCap: number;
  finalScore: number;
  capExplanation: string;
  isCapped: boolean;
  confidence: Confidence;
}

export interface InteractionAlert {
  id: string;
  dimensions: [Dimension, Dimension];
  pattern: string;
  warningLabel: string;
  explanation: string;
  recommendation: string;
  severity: 'critical' | 'warning' | 'info';
}

export interface FailureMode {
  id: string;
  label: string;
  dimension: Dimension;
  description: string;
  isActive: boolean;
}

export interface InterventionPathway {
  dimension: Dimension;
  constraint: string;
  shortTerm: string;
  mediumTerm: string;
  longTerm: string;
  responsibleActors: string;
  successIndicator: string;
}

export interface ContextThresholds {
  profile: ContextProfile;
  K: { min: number; max: number; required: boolean; note: string };
  I: { min: number; max: number; required: boolean; note: string };
  E: { min: number; max: number; required: boolean; note: string };
  A: { min: number; max: number; required: boolean; note: string };
}

export interface EvidenceUnit {
  id: string;
  sourceDocumentId: string;
  sourceDocumentName: string;
  sourceLinkLabel: string;
  extractionLogId?: string;
  locator?: SourceLocator;
  date: string;
  speaker: string;
  excerpt: string;
  dimensionMapping: Dimension[];
  subCriteriaMapping: SubCriteriaKey[];
  confidence: Confidence;
  isEdited: boolean;
  createdAt: string;
  updatedAt?: string;
  editedAt?: string;
  removedAt?: string;
  removedBy?: string;
  suggestion?: Pick<ScoreSuggestion, 'modelName' | 'modelVersion' | 'promptVersion' | 'rationale'>;
}

export interface UploadedDocument {
  id: string;
  name: string;
  type: EvidenceSourceType;
  date: string;
  institution: string;
  size: number;
  mimeType: string;
  uploadedAt: string;
  extractionStatus: ExtractionStatus;
  parser: string;
  parserVersion: string;
  textHash: string;
  textLength: number;
  wordCount: number;
  extractionLogIds: string[];
  evidenceUnits: string[];
  sourceTextPreview: string;
}

export interface ExtractionLog {
  id: string;
  documentId: string;
  documentName: string;
  parser: string;
  parserVersion: string;
  status: ExtractionStatus;
  startedAt: string;
  completedAt?: string;
  textLength: number;
  wordCount: number;
  evidenceUnitIds: string[];
  warnings: string[];
  error?: string;
}

export interface ReviewerSignoff {
  id: string;
  reviewerName: string;
  role: string;
  notes: string;
  signedAt: string;
}

export interface AuditEvent {
  id: string;
  caseId: string;
  type: AuditEventType;
  actor: string;
  createdAt: string;
  summary: string;
  entityId?: string;
  payload?: Record<string, unknown>;
}

export interface CaseContext {
  name: string;
  description: string;
  date: string;
  leadAssessor: string;
  hazardType: HazardType;
  primaryHazards: string[];
  historicalFrequency: string;
  basinName: string;
  scarcityLevel: 'low' | 'moderate' | 'high' | 'extreme';
  variability: 'low' | 'moderate' | 'high';
  projectionUncertainty: 'low' | 'moderate' | 'high';
  governanceScale: GovernanceScale;
  institutionalCapacity: 'low' | 'moderate' | 'high';
  politicalCommitment: 'low' | 'moderate' | 'high';
  equityIssues: string[];
  technicalCapacity: 'low' | 'moderate' | 'high';
  participationHistory: string;
  primaryLivelihoods: string[];
  stakeholderGroups: string[];
}

export interface DiagnosticCase {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: 'setup' | 'evidence' | 'scoring' | 'diagnostic' | 'complete';
  context: CaseContext;
  contextProfile: ContextProfile;
  contextThresholds: ContextThresholds;
  documents: UploadedDocument[];
  extractionLogs: ExtractionLog[];
  evidenceUnits: EvidenceUnit[];
  scores: {
    K: DimensionScore;
    I: DimensionScore;
    E: DimensionScore;
    A: DimensionScore;
  };
  scoreSuggestions: ScoreSuggestion[];
  reviewerSignoffs: ReviewerSignoff[];
  auditEvents: AuditEvent[];
  bindingConstraint: Dimension | null;
  secondaryConstraints: Dimension[];
  interactionAlerts: InteractionAlert[];
  failureModes: FailureMode[];
  interventionPathways: InterventionPathway[];
}

export interface AppState {
  cases: DiagnosticCase[];
  activeCase: string | null;
}

export interface StorageAdapter {
  name: string;
  saveState(state: AppState): Promise<void>;
  loadState(): Promise<AppState | null>;
  saveDocumentText(documentId: string, text: string): Promise<void>;
  loadDocumentText(documentId: string): Promise<string | null>;
  saveAuditEvent(event: AuditEvent): Promise<void>;
  listAuditEvents(caseId: string): Promise<AuditEvent[]>;
}
