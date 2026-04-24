import { describe, expect, it } from 'vitest';
import {
  computeDimensionScore,
  createBlankCase,
  detectInteractionAlerts,
  identifyBindingConstraint,
  inferContextProfile,
} from '../src/lib/engine';
import type { CaseContext, Dimension, DimensionScore, ScoreLevel } from '../src/lib/types';

describe('KIEA scoring engine', () => {
  it('caps a dimension when any sub-criterion is absent', () => {
    const diagnosticCase = createBlankCase();
    const score = computeDimensionScore('K', diagnosticCase.scores.K.subCriteria);

    expect(score.rawScore).toBe(0);
    expect(score.finalScore).toBe(0);
    expect(score.isCapped).toBe(true);
    expect(score.sufficiencyCap).toBe(1);
  });

  it('applies the equity representation hard cap', () => {
    const diagnosticCase = createBlankCase();
    const subCriteria = diagnosticCase.scores.E.subCriteria.map((criterion) => ({
      ...criterion,
      score: criterion.key === 'representation' ? 0 as ScoreLevel : 3 as ScoreLevel,
      confidence: 'high' as const,
    }));

    const score = computeDimensionScore('E', subCriteria);

    expect(score.finalScore).toBe(0);
    expect(score.capExplanation).toContain('Representation');
  });

  it('identifies primary and secondary binding constraints', () => {
    const scores = makeScores({ K: 1.1, I: 1.4, E: 2.3, A: 2.8 });

    const result = identifyBindingConstraint(scores);

    expect(result.primary).toBe('K');
    expect(result.secondary).toEqual(['I']);
  });

  it('detects high-low interaction alerts', () => {
    const alerts = detectInteractionAlerts(makeScores({ K: 2.8, I: 0.8, E: 2.2, A: 2.1 }));

    expect(alerts.some((alert) => alert.warningLabel === 'Symbolic Participation')).toBe(true);
  });

  it('infers context profiles from hazard and governance context', () => {
    const base = createBlankCase().context;

    expect(inferContextProfile({ ...base, hazardType: 'rapid_onset' })).toBe('rapid_onset');
    expect(inferContextProfile({ ...base, hazardType: 'slow_onset' })).toBe('slow_onset');
    expect(inferContextProfile({ ...base, equityIssues: ['gender', 'class', 'geography'] })).toBe('equity_intensive');
    expect(inferContextProfile({ ...base, technicalCapacity: 'low' })).toBe('data_poor');
    expect(inferContextProfile(base satisfies CaseContext)).toBe('normal');
  });
});

function makeScores(values: Record<Dimension, number>): Record<Dimension, DimensionScore> {
  const diagnosticCase = createBlankCase();
  return {
    K: { ...diagnosticCase.scores.K, finalScore: values.K },
    I: { ...diagnosticCase.scores.I, finalScore: values.I },
    E: { ...diagnosticCase.scores.E, finalScore: values.E },
    A: { ...diagnosticCase.scores.A, finalScore: values.A },
  };
}
