import { createContext, useContext, useEffect, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';
import type {
  AppState,
  AuditEvent,
  Confidence,
  DiagnosticCase,
  Dimension,
  EvidenceUnit,
  ExtractionLog,
  ReviewerSignoff,
  ReviewStatus,
  ScoreLevel,
  ScoreSuggestion,
  SubCriteriaKey,
  UploadedDocument,
} from './types';
import { createBlankCase, computeFullDiagnostic, getContextThresholds, inferContextProfile } from './engine';
import { createStorageAdapter } from './persistence';

const STORAGE_KEY = 'kiea-diagnostic-state';
const storage = createStorageAdapter();

type ScoreUpdate = {
  score?: ScoreLevel;
  confidence?: Confidence;
  notes?: string;
  evidenceRefs?: string[];
  disagreementFlag?: boolean;
  approvalStatus?: ReviewStatus;
  approvedBy?: string;
  acceptedSuggestionId?: string;
};

type Action =
  | { type: 'CREATE_CASE' }
  | { type: 'SET_ACTIVE_CASE'; caseId: string }
  | { type: 'DELETE_CASE'; caseId: string }
  | { type: 'UPDATE_CONTEXT'; caseId: string; context: Partial<DiagnosticCase['context']> }
  | { type: 'SET_CASE_STATUS'; caseId: string; status: DiagnosticCase['status'] }
  | {
      type: 'UPDATE_SCORE';
      caseId: string;
      dimension: Dimension;
      subCriteriaKey: SubCriteriaKey;
      update: ScoreUpdate;
    }
  | { type: 'COMPUTE_DIAGNOSTIC'; caseId: string }
  | { type: 'ADD_EVIDENCE'; caseId: string; evidence: EvidenceUnit }
  | { type: 'ADD_EVIDENCE_BATCH'; caseId: string; evidenceUnits: EvidenceUnit[] }
  | { type: 'UPDATE_EVIDENCE'; caseId: string; evidenceId: string; evidence: Partial<EvidenceUnit> }
  | { type: 'REMOVE_EVIDENCE'; caseId: string; evidenceId: string; actor?: string }
  | { type: 'ADD_DOCUMENT'; caseId: string; document: UploadedDocument }
  | { type: 'ADD_EXTRACTION_LOG'; caseId: string; log: ExtractionLog }
  | { type: 'SET_SCORE_SUGGESTIONS'; caseId: string; suggestions: ScoreSuggestion[] }
  | { type: 'ACCEPT_SCORE_SUGGESTION'; caseId: string; suggestionId: string; actor?: string }
  | { type: 'ADD_SIGNOFF'; caseId: string; signoff: ReviewerSignoff }
  | { type: 'ADD_AUDIT_EVENT'; caseId: string; event: AuditEvent }
  | { type: 'LOAD_STATE'; state: AppState };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'CREATE_CASE': {
      const newCase = withAudit(
        createBlankCase(),
        'case_created',
        'Case created for KIEA diagnostic assessment.'
      );
      return {
        ...state,
        cases: [...state.cases, newCase],
        activeCase: newCase.id,
      };
    }
    case 'SET_ACTIVE_CASE':
      return { ...state, activeCase: action.caseId };
    case 'DELETE_CASE':
      return {
        ...state,
        cases: state.cases.filter((diagnosticCase) => diagnosticCase.id !== action.caseId),
        activeCase: state.activeCase === action.caseId ? null : state.activeCase,
      };
    case 'UPDATE_CONTEXT':
      return updateCase(state, action.caseId, (diagnosticCase) => {
        const updatedContext = { ...diagnosticCase.context, ...action.context };
        const contextProfile = inferContextProfile(updatedContext);
        return {
          ...diagnosticCase,
          context: updatedContext,
          contextProfile,
          contextThresholds: getContextThresholds(contextProfile),
          updatedAt: new Date().toISOString(),
        };
      });
    case 'SET_CASE_STATUS':
      return updateCase(state, action.caseId, (diagnosticCase) => ({
        ...diagnosticCase,
        status: action.status,
        updatedAt: new Date().toISOString(),
      }));
    case 'UPDATE_SCORE':
      return updateCase(state, action.caseId, (diagnosticCase) => {
        const now = new Date().toISOString();
        const dimensionScore = diagnosticCase.scores[action.dimension];
        const subCriteria = dimensionScore.subCriteria.map((criterion) => {
          if (criterion.key !== action.subCriteriaKey) return criterion;
          return {
            ...criterion,
            score: action.update.score ?? criterion.score,
            confidence: action.update.confidence ?? criterion.confidence,
            reviewerNotes: action.update.notes ?? criterion.reviewerNotes,
            evidenceRefs: action.update.evidenceRefs ?? criterion.evidenceRefs,
            disagreementFlag: action.update.disagreementFlag ?? criterion.disagreementFlag,
            approvalStatus: action.update.approvalStatus ?? criterion.approvalStatus,
            approvedBy: action.update.approvedBy ?? criterion.approvedBy,
            approvedAt: action.update.approvalStatus === 'approved' ? now : criterion.approvedAt,
            acceptedSuggestionId: action.update.acceptedSuggestionId ?? criterion.acceptedSuggestionId,
            updatedAt: now,
          };
        });
        const scores = {
          ...diagnosticCase.scores,
          [action.dimension]: { ...dimensionScore, subCriteria },
        };
        return withAudit(
          { ...diagnosticCase, scores, updatedAt: now },
          'score_updated',
          `${action.dimension}.${action.subCriteriaKey} score metadata updated.`,
          action.subCriteriaKey
        );
      });
    case 'COMPUTE_DIAGNOSTIC':
      return updateCase(state, action.caseId, (diagnosticCase) =>
        withAudit(
          computeFullDiagnostic(diagnosticCase),
          'diagnostic_computed',
          'Diagnostic binding constraint and interaction outputs computed.'
        )
      );
    case 'ADD_EVIDENCE':
      return updateCase(state, action.caseId, (diagnosticCase) =>
        withAudit(
          {
            ...diagnosticCase,
            evidenceUnits: [...diagnosticCase.evidenceUnits, action.evidence],
            updatedAt: new Date().toISOString(),
          },
          'evidence_created',
          `Evidence unit added from ${action.evidence.sourceDocumentName}.`,
          action.evidence.id
        )
      );
    case 'ADD_EVIDENCE_BATCH':
      return updateCase(state, action.caseId, (diagnosticCase) =>
        withAudit(
          {
            ...diagnosticCase,
            evidenceUnits: [...diagnosticCase.evidenceUnits, ...action.evidenceUnits],
            updatedAt: new Date().toISOString(),
          },
          'evidence_extracted',
          `${action.evidenceUnits.length} evidence unit(s) extracted.`,
          action.evidenceUnits[0]?.sourceDocumentId
        )
      );
    case 'UPDATE_EVIDENCE':
      return updateCase(state, action.caseId, (diagnosticCase) => {
        const now = new Date().toISOString();
        return withAudit(
          {
            ...diagnosticCase,
            evidenceUnits: diagnosticCase.evidenceUnits.map((unit) =>
              unit.id === action.evidenceId
                ? { ...unit, ...action.evidence, isEdited: true, editedAt: now, updatedAt: now }
                : unit
            ),
            updatedAt: now,
          },
          'evidence_updated',
          'Evidence unit updated.',
          action.evidenceId
        );
      });
    case 'REMOVE_EVIDENCE':
      return updateCase(state, action.caseId, (diagnosticCase) => {
        const now = new Date().toISOString();
        const scores = { ...diagnosticCase.scores };
        for (const dimension of Object.keys(scores) as Dimension[]) {
          scores[dimension] = {
            ...scores[dimension],
            subCriteria: scores[dimension].subCriteria.map((criterion) => ({
              ...criterion,
              evidenceRefs: criterion.evidenceRefs.filter((id) => id !== action.evidenceId),
            })),
          };
        }
        return withAudit(
          {
            ...diagnosticCase,
            scores,
            evidenceUnits: diagnosticCase.evidenceUnits.map((unit) =>
              unit.id === action.evidenceId
                ? { ...unit, removedAt: now, removedBy: action.actor || diagnosticCase.context.leadAssessor || 'Unknown reviewer' }
                : unit
            ),
            updatedAt: now,
          },
          'evidence_removed',
          'Evidence unit soft-deleted and removed from score links.',
          action.evidenceId
        );
      });
    case 'ADD_DOCUMENT':
      return updateCase(state, action.caseId, (diagnosticCase) =>
        withAudit(
          {
            ...diagnosticCase,
            documents: [...diagnosticCase.documents, action.document],
            updatedAt: new Date().toISOString(),
          },
          'document_uploaded',
          `Document uploaded: ${action.document.name}.`,
          action.document.id
        )
      );
    case 'ADD_EXTRACTION_LOG':
      return updateCase(state, action.caseId, (diagnosticCase) => ({
        ...diagnosticCase,
        extractionLogs: [...diagnosticCase.extractionLogs, action.log],
        updatedAt: new Date().toISOString(),
      }));
    case 'SET_SCORE_SUGGESTIONS':
      return updateCase(state, action.caseId, (diagnosticCase) => {
        const now = new Date().toISOString();
        let newScores = { ...diagnosticCase.scores };
        
        action.suggestions.forEach(suggestion => {
          const dimensionScore = newScores[suggestion.dimension];
          newScores[suggestion.dimension] = {
            ...dimensionScore,
            subCriteria: dimensionScore.subCriteria.map(criterion => 
              criterion.key === suggestion.subCriteriaKey ? {
                ...criterion,
                score: suggestion.suggestedScore,
                confidence: suggestion.confidence,
                evidenceRefs: suggestion.evidenceRefs,
                acceptedSuggestionId: suggestion.id,
                approvalStatus: 'unreviewed' as ReviewStatus,
                updatedAt: now,
              } : criterion
            )
          };
        });

        return withAudit(
          {
            ...diagnosticCase,
            scores: newScores,
            scoreSuggestions: [
              ...diagnosticCase.scoreSuggestions, 
              ...action.suggestions.map(s => ({ ...s, acceptedAt: now, acceptedBy: 'auto-ai-scoring' }))
            ],
            updatedAt: now,
          },
          'score_suggestion_accepted',
          `Auto-applied ${action.suggestions.length} LLM score suggestions.`
        );
      });
    case 'ACCEPT_SCORE_SUGGESTION':
      return updateCase(state, action.caseId, (diagnosticCase) => {
        const suggestion = diagnosticCase.scoreSuggestions.find((item) => item.id === action.suggestionId);
        if (!suggestion) return diagnosticCase;
        const now = new Date().toISOString();
        const dimensionScore = diagnosticCase.scores[suggestion.dimension];
        const scores = {
          ...diagnosticCase.scores,
          [suggestion.dimension]: {
            ...dimensionScore,
            subCriteria: dimensionScore.subCriteria.map((criterion) =>
              criterion.key === suggestion.subCriteriaKey
                ? {
                    ...criterion,
                    score: suggestion.suggestedScore,
                    confidence: suggestion.confidence,
                    evidenceRefs: suggestion.evidenceRefs,
                    acceptedSuggestionId: suggestion.id,
                    approvalStatus: 'unreviewed' as ReviewStatus,
                    updatedAt: now,
                  }
                : criterion
            ),
          },
        };
        return withAudit(
          {
            ...diagnosticCase,
            scores,
            scoreSuggestions: diagnosticCase.scoreSuggestions.map((item) =>
              item.id === suggestion.id
                ? { ...item, acceptedAt: now, acceptedBy: action.actor || diagnosticCase.context.leadAssessor || 'Unknown reviewer' }
                : item
            ),
            updatedAt: now,
          },
          'score_suggestion_accepted',
          `${suggestion.dimension}.${suggestion.subCriteriaKey} rule-based suggestion accepted for review.`,
          suggestion.id
        );
      });
    case 'ADD_SIGNOFF':
      return updateCase(state, action.caseId, (diagnosticCase) =>
        withAudit(
          {
            ...diagnosticCase,
            reviewerSignoffs: [...diagnosticCase.reviewerSignoffs, action.signoff],
            updatedAt: action.signoff.signedAt,
          },
          'review_signed_off',
          `${action.signoff.reviewerName} signed off as ${action.signoff.role}.`,
          action.signoff.id
        )
      );
    case 'ADD_AUDIT_EVENT':
      return updateCase(state, action.caseId, (diagnosticCase) => ({
        ...diagnosticCase,
        auditEvents: [...diagnosticCase.auditEvents, action.event],
        updatedAt: action.event.createdAt,
      }));
    case 'LOAD_STATE':
      return normalizeState(action.state);
    default:
      return state;
  }
}

const initialState: AppState = { cases: [], activeCase: null };

const AppContext = createContext<{
  state: AppState;
  dispatch: Dispatch<Action>;
  activeCase: DiagnosticCase | null;
}>({
  state: initialState,
  dispatch: () => undefined,
  activeCase: null,
});

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState, () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return normalizeState(JSON.parse(saved) as AppState);
    } catch {
      return initialState;
    }
    return initialState;
  });

  useEffect(() => {
    let cancelled = false;
    storage.loadState().then((saved) => {
      if (!cancelled && saved && state.cases.length === 0) {
        dispatch({ type: 'LOAD_STATE', state: saved });
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    void storage.saveState(state);
    for (const diagnosticCase of state.cases) {
      for (const event of diagnosticCase.auditEvents) void storage.saveAuditEvent(event);
    }
  }, [state]);

  const activeCase = useMemo(
    () => (state.activeCase ? state.cases.find((diagnosticCase) => diagnosticCase.id === state.activeCase) ?? null : null),
    [state.activeCase, state.cases]
  );

  return <AppContext.Provider value={{ state, dispatch, activeCase }}>{children}</AppContext.Provider>;
}

export function useApp() {
  return useContext(AppContext);
}

function updateCase(state: AppState, caseId: string, updater: (diagnosticCase: DiagnosticCase) => DiagnosticCase): AppState {
  return {
    ...state,
    cases: state.cases.map((diagnosticCase) => (diagnosticCase.id === caseId ? updater(diagnosticCase) : diagnosticCase)),
  };
}

function withAudit(
  diagnosticCase: DiagnosticCase,
  type: AuditEvent['type'],
  summary: string,
  entityId?: string
): DiagnosticCase {
  const now = new Date().toISOString();
  const event: AuditEvent = {
    id: crypto.randomUUID(),
    caseId: diagnosticCase.id,
    type,
    actor: diagnosticCase.context.leadAssessor || 'Unknown reviewer',
    createdAt: now,
    summary,
    entityId,
  };
  return {
    ...diagnosticCase,
    auditEvents: [...diagnosticCase.auditEvents, event],
    updatedAt: now,
  };
}

function normalizeState(state: AppState): AppState {
  return {
    ...state,
    cases: state.cases.map(normalizeCase),
  };
}

function normalizeCase(diagnosticCase: DiagnosticCase): DiagnosticCase {
  return {
    ...diagnosticCase,
    extractionLogs: diagnosticCase.extractionLogs ?? [],
    scoreSuggestions: diagnosticCase.scoreSuggestions ?? [],
    reviewerSignoffs: diagnosticCase.reviewerSignoffs ?? [],
    auditEvents: diagnosticCase.auditEvents ?? [],
    evidenceUnits: (diagnosticCase.evidenceUnits ?? []).map((unit) => ({
      ...unit,
      sourceLinkLabel: unit.sourceLinkLabel ?? unit.sourceDocumentName,
      createdAt: unit.createdAt ?? diagnosticCase.createdAt,
    })),
    scores: {
      K: normalizeDimension(diagnosticCase.scores.K),
      I: normalizeDimension(diagnosticCase.scores.I),
      E: normalizeDimension(diagnosticCase.scores.E),
      A: normalizeDimension(diagnosticCase.scores.A),
    },
  };
}

function normalizeDimension(score: DiagnosticCase['scores'][Dimension]): DiagnosticCase['scores'][Dimension] {
  return {
    ...score,
    subCriteria: score.subCriteria.map((criterion) => ({
      ...criterion,
      disagreementFlag: criterion.disagreementFlag ?? false,
      approvalStatus: criterion.approvalStatus ?? 'unreviewed',
    })),
  };
}
