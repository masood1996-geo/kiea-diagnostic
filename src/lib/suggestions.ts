import { DIMENSION_DEFS } from './rubrics';
import type { Confidence, Dimension, EvidenceUnit, ScoreLevel, ScoreSuggestion, SubCriteriaKey } from './types';

const STRONG_TERMS = ['formal', 'binding', 'documented', 'comprehensive', 'routine', 'mandatory', 'sustained'];
const ADEQUATE_TERMS = ['some', 'partial', 'mixed', 'inconsistent', 'limited', 'emerging'];
const WEAK_TERMS = ['absent', 'unclear', 'ad hoc', 'ignored', 'token', 'opaque', 'unfunded'];

export function generateScoreSuggestions(
  dimensions: Dimension[],
  evidenceUnits: EvidenceUnit[],
  actor = 'kiea-rule-assist'
): ScoreSuggestion[] {
  const now = new Date().toISOString();
  return dimensions.flatMap((dimension) =>
    DIMENSION_DEFS[dimension].subCriteria.map((criterion) => {
      const evidence = evidenceUnits.filter(
        (unit) =>
          !unit.removedAt &&
          (unit.subCriteriaMapping.includes(criterion.key) || unit.dimensionMapping.includes(dimension))
      );
      const { score, confidence, rationale } = suggestScore(evidence.map((unit) => unit.excerpt).join('\n'));

      return {
        id: crypto.randomUUID(),
        dimension,
        subCriteriaKey: criterion.key,
        suggestedScore: score,
        confidence,
        rationale: evidence.length === 0
          ? 'No linked evidence found; review before assigning a score.'
          : `${rationale} Based on ${evidence.length} linked evidence excerpt(s).`,
        evidenceRefs: evidence.map((unit) => unit.id),
        modelName: 'kiea-rule-assist',
        modelVersion: '1.0.0',
        promptVersion: 'rubric-keyword-v1',
        createdAt: now,
        requiresReview: true,
        acceptedBy: actor,
      } satisfies ScoreSuggestion;
    })
  );
}

export function suggestionFor(
  suggestions: ScoreSuggestion[],
  dimension: Dimension,
  subCriteriaKey: SubCriteriaKey
): ScoreSuggestion | undefined {
  return [...suggestions]
    .reverse()
    .find((suggestion) => suggestion.dimension === dimension && suggestion.subCriteriaKey === subCriteriaKey);
}

function suggestScore(text: string): { score: ScoreLevel; confidence: Confidence; rationale: string } {
  const haystack = text.toLowerCase();
  if (!haystack.trim()) {
    return { score: 0, confidence: 'insufficient', rationale: 'No evidence text was available for this criterion.' };
  }

  const strong = countMatches(haystack, STRONG_TERMS);
  const adequate = countMatches(haystack, ADEQUATE_TERMS);
  const weak = countMatches(haystack, WEAK_TERMS);

  if (strong >= 2 && weak === 0) {
    return { score: 3, confidence: 'medium', rationale: 'Evidence uses strong institutionalized-performance language.' };
  }
  if (strong >= 1 || adequate >= 2) {
    return { score: 2, confidence: 'medium', rationale: 'Evidence indicates partial or adequate performance but not consistently strong performance.' };
  }
  if (adequate >= 1 || weak <= 1) {
    return { score: 1, confidence: 'low', rationale: 'Evidence is limited or mixed; human review should confirm whether the criterion is merely minimal.' };
  }

  return { score: 0, confidence: 'low', rationale: 'Evidence suggests absent or severely weak performance.' };
}

function countMatches(text: string, terms: string[]): number {
  return terms.reduce((count, term) => count + (text.includes(term) ? 1 : 0), 0);
}
