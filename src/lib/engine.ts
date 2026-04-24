// =============================================================================
// KIEA Scoring Engine — Implements thesis binding-constraint logic
// Appendix C.6 (scoring), C.7 (interactions), C.8 (failure modes)
// Appendix D (diagnostic protocol), Appendix E (context thresholds)
// =============================================================================

import type {
  Dimension,
  DimensionScore,
  SubCriteriaScore,
  InteractionAlert,
  FailureMode,
  InterventionPathway,
  ContextProfile,
  ContextThresholds,
  DiagnosticCase,
  ScoreLevel,
  Confidence,
  CaseContext,
} from './types';
import { DIMENSION_DEFS, DIMENSIONS } from './rubrics';

// =============================================================================
// 1. DIMENSION SCORING — Gated weighted rubric with sufficiency caps
// =============================================================================

export function computeDimensionScore(
  dimension: Dimension,
  subCriteria: SubCriteriaScore[]
): DimensionScore {
  const def = DIMENSION_DEFS[dimension];
  const scores = subCriteria.map((sc) => sc.score);
  const rawScore = scores.length > 0 ? scores.reduce<number>((a, b) => a + b, 0) / scores.length : 0;

  // Minimum sufficiency cap logic (thesis inference from binding-constraint framework)
  let sufficiencyCap = 3;
  let capExplanation = '';
  let isCapped = false;

  // If any sub-criterion scores 0, dimension is capped at 1
  const zeroScores = subCriteria.filter((sc) => sc.score === 0);
  if (zeroScores.length > 0) {
    sufficiencyCap = 1;
    isCapped = true;
    const zeroLabels = zeroScores.map((sc) => sc.label).join(', ');
    capExplanation = `Capped at 1: ${zeroLabels} scored Absent (0). The thesis argues that severe deficiency in any sub-criterion constrains the entire dimension.`;
  }

  // Special caps for critical sub-criteria
  if (dimension === 'E') {
    const representation = subCriteria.find((sc) => sc.key === 'representation');
    if (representation && representation.score === 0) {
      sufficiencyCap = 0;
      isCapped = true;
      capExplanation =
        'Capped at 0: Representation scored Absent. Cannot have equity performance without presence of affected groups.';
    }
  }

  if (dimension === 'I') {
    const ruleRevision = subCriteria.find((sc) => sc.key === 'rule_revision');
    if (ruleRevision && ruleRevision.score === 0) {
      sufficiencyCap = Math.min(sufficiencyCap, 1);
      isCapped = true;
      capExplanation = capExplanation || 'Capped at 1: Rule revision authority is absent, limiting institutional performance regardless of other strengths.';
    }
  }

  if (dimension === 'A') {
    const monitoring = subCriteria.find((sc) => sc.key === 'monitoring');
    const triggers = subCriteria.find((sc) => sc.key === 'revision_legitimacy');
    if (monitoring && monitoring.score === 0) {
      sufficiencyCap = Math.min(sufficiencyCap, 1);
      isCapped = true;
      capExplanation = capExplanation || 'Capped at 1: Monitoring is absent, preventing any adaptive response.';
    }
    if (triggers && triggers.score === 0) {
      sufficiencyCap = Math.min(sufficiencyCap, 1);
      isCapped = true;
      capExplanation = capExplanation || 'Capped at 1: Revision legitimacy is absent, limiting adaptive performance.';
    }
  }

  const finalScore = Math.min(rawScore, sufficiencyCap);

  // Aggregate confidence
  const confidences = subCriteria.map((sc) => sc.confidence);
  let confidence: Confidence = 'high';
  if (confidences.includes('insufficient')) confidence = 'insufficient';
  else if (confidences.includes('low')) confidence = 'low';
  else if (confidences.includes('medium')) confidence = 'medium';

  return {
    dimension,
    label: def.fullLabel,
    subCriteria,
    rawScore: Math.round(rawScore * 100) / 100,
    sufficiencyCap,
    finalScore: Math.round(finalScore * 100) / 100,
    capExplanation,
    isCapped,
    confidence,
  };
}

// =============================================================================
// 2. BINDING CONSTRAINT IDENTIFICATION — Weakest-link logic
// =============================================================================

export function identifyBindingConstraint(
  scores: Record<Dimension, DimensionScore>
): { primary: Dimension; secondary: Dimension[] } {
  const sorted = DIMENSIONS.map((d) => ({
    dimension: d,
    score: scores[d].finalScore,
  })).sort((a, b) => a.score - b.score);

  const primary = sorted[0].dimension;
  const primaryScore = sorted[0].score;

  // Co-binding: dimensions within 0.5 of the lowest
  const secondary = sorted
    .slice(1)
    .filter((s) => s.score - primaryScore <= 0.5)
    .map((s) => s.dimension);

  return { primary, secondary };
}

// =============================================================================
// 3. INTERACTION ENGINE — Appendix C.7 (Table 11)
// =============================================================================

interface InteractionRule {
  dim1: Dimension;
  dim2: Dimension;
  highLowLabel: string;
  lowHighLabel: string;
  highLowExplanation: string;
  lowHighExplanation: string;
  highLowRecommendation: string;
  lowHighRecommendation: string;
}

const INTERACTION_RULES: InteractionRule[] = [
  {
    dim1: 'K',
    dim2: 'I',
    highLowLabel: 'Symbolic Participation',
    lowHighLabel: 'Confident Mistakes',
    highLowExplanation:
      'Knowledge is strong, but it does not enter decisions. Participation becomes symbolic — evidence exists but has no pathway into binding governance.',
    lowHighExplanation:
      'Decisions are binding, but weak knowledge drives confident mistakes. Institutional authority without evidence quality risks poorly-informed governance.',
    highLowRecommendation:
      'Strengthen institutional pathways: formalise how evidence enters decisions, establish binding review procedures.',
    lowHighRecommendation:
      'Invest in knowledge integration: co-production, technical capacity building, scenario-based deliberation.',
  },
  {
    dim1: 'K',
    dim2: 'E',
    highLowLabel: 'Rigorous but Unequal',
    lowHighLabel: 'Inclusive but Uninformed',
    highLowExplanation:
      'Knowledge looks rigorous, but elites dominate. Outcomes stay unequal despite strong evidence.',
    lowHighExplanation:
      'Inclusion is strong, but evidence is thin. Decisions are poorly informed despite fair representation.',
    highLowRecommendation:
      'Implement equity safeguards: representation quotas, independent facilitation, burden mitigation for marginalised groups.',
    lowHighRecommendation:
      'Build knowledge capacity: technical training for community participants, co-produced evidence generation.',
  },
  {
    dim1: 'K',
    dim2: 'A',
    highLowLabel: 'Learning Without Change',
    lowHighLabel: 'Blind Adaptation',
    highLowExplanation:
      'Evidence exists, but rules do not update. Learning does not translate into governance change.',
    lowHighExplanation:
      'Rules can change fast, but weak monitoring means changes are made blindly — adaptation without evidence.',
    highLowRecommendation:
      'Establish rule revision procedures: pre-agreed triggers, legitimate revision pathways, monitoring-linked decision cycles.',
    lowHighRecommendation:
      'Invest in monitoring infrastructure: community-based observation, scientific measurement, accessible data systems.',
  },
  {
    dim1: 'I',
    dim2: 'E',
    highLowLabel: 'Capture-Entrenchment',
    lowHighLabel: 'Fair but Powerless',
    highLowExplanation:
      'Authority is strong, safeguards are weak. Elite capture becomes entrenched through formal institutional power.',
    lowHighExplanation:
      'Participation is fair, but it has little power. Equity claims are voiced but not implemented.',
    highLowRecommendation:
      'Add equity safeguards within existing authority structures: mandatory representation, ombudsperson, transparent decision procedures.',
    lowHighRecommendation:
      'Strengthen institutional embedding: codify participatory outputs in binding instruments, establish formal pathways.',
  },
  {
    dim1: 'I',
    dim2: 'A',
    highLowLabel: 'Rigid Authority',
    lowHighLabel: 'Unstable Adaptation',
    highLowExplanation:
      'Institutions are strong but rigid. Rule change is too slow under climate stress — authority without flexibility.',
    lowHighExplanation:
      'Adaptation procedures exist, but weak authority means revisions do not stick — flexibility without legitimacy.',
    highLowRecommendation:
      'Build adaptive procedures within existing institutional framework: pre-agreed triggers, scheduled review cycles.',
    lowHighRecommendation:
      'Formalise adaptive procedures: statutory authority for revision, dedicated budget for monitoring and review.',
  },
  {
    dim1: 'E',
    dim2: 'A',
    highLowLabel: 'Fair Process, No Adaptation',
    lowHighLabel: 'Adaptive Injustice',
    highLowExplanation:
      'Process is fair, but nothing adapts. Trust erodes as conditions worsen and governance fails to respond.',
    lowHighExplanation:
      'Frequent adjustments without safeguards shift burdens onto the vulnerable. Trust collapses under adaptive injustice.',
    highLowRecommendation:
      'Embed monitoring and revision into equitable governance: establish feedback loops, pre-agreed triggers, learning cycles.',
    lowHighRecommendation:
      'Add equity safeguards to adaptive procedures: distributional impact assessment before each revision, burden protection.',
  },
];

export function detectInteractionAlerts(
  scores: Record<Dimension, DimensionScore>
): InteractionAlert[] {
  const alerts: InteractionAlert[] = [];
  const HIGH_THRESHOLD = 2.5;
  const LOW_THRESHOLD = 1.0;

  for (const rule of INTERACTION_RULES) {
    const score1 = scores[rule.dim1].finalScore;
    const score2 = scores[rule.dim2].finalScore;

    // High dim1, Low dim2
    if (score1 >= HIGH_THRESHOLD && score2 <= LOW_THRESHOLD) {
      alerts.push({
        id: `${rule.dim1}-high-${rule.dim2}-low`,
        dimensions: [rule.dim1, rule.dim2],
        pattern: `High ${rule.dim1} + Low ${rule.dim2}`,
        warningLabel: rule.highLowLabel,
        explanation: rule.highLowExplanation,
        recommendation: rule.highLowRecommendation,
        severity: score2 === 0 ? 'critical' : 'warning',
      });
    }

    // Low dim1, High dim2
    if (score1 <= LOW_THRESHOLD && score2 >= HIGH_THRESHOLD) {
      alerts.push({
        id: `${rule.dim1}-low-${rule.dim2}-high`,
        dimensions: [rule.dim1, rule.dim2],
        pattern: `Low ${rule.dim1} + High ${rule.dim2}`,
        warningLabel: rule.lowHighLabel,
        explanation: rule.lowHighExplanation,
        recommendation: rule.lowHighRecommendation,
        severity: score1 === 0 ? 'critical' : 'warning',
      });
    }
  }

  return alerts;
}

// =============================================================================
// 4. FAILURE MODE DETECTION — Appendix C.8
// =============================================================================

export function detectFailureModes(
  scores: Record<Dimension, DimensionScore>
): FailureMode[] {
  const modes: FailureMode[] = [
    {
      id: 'expert_capture',
      label: 'Expert Capture',
      dimension: 'K',
      description: 'Local/Indigenous knowledge dismissed as anecdotal. Technical experts monopolise the evidence base.',
      isActive: false,
    },
    {
      id: 'unfunded_mandate',
      label: 'Unfunded Mandate',
      dimension: 'I',
      description: 'Responsibility defined but no budget provided. Participatory forums exist on paper without operational capacity.',
      isActive: false,
    },
    {
      id: 'multilevel_gridlock',
      label: 'Multi-level Gridlock',
      dimension: 'I',
      description: 'Local/national conflict paralyzes action. Coordination failures across governance scales block implementation.',
      isActive: false,
    },
    {
      id: 'tokenism',
      label: 'Tokenism',
      dimension: 'E',
      description: 'Presence without voice. Decisions reflect elite consensus while marginalised groups are formally included but substantively excluded.',
      isActive: false,
    },
    {
      id: 'static_planning',
      label: 'Static Planning',
      dimension: 'A',
      description: 'Rules fixed at baseline, unable to pivot when climate shifts. Governance produces one-off plans without revision capacity.',
      isActive: false,
    },
    {
      id: 'crisis_reactivity',
      label: 'Crisis Reactivity',
      dimension: 'A',
      description: 'Revisions happen only after disaster, eroding trust. No pre-agreed triggers or proactive monitoring-linked adjustment.',
      isActive: false,
    },
  ];

  // Activate based on scores
  const kIntegration = scores.K.subCriteria.find((sc) => sc.key === 'integration');
  if (kIntegration && kIntegration.score <= 1) modes[0].isActive = true;

  const iAuthority = scores.I.subCriteria.find((sc) => sc.key === 'authority');
  const iPathways = scores.I.subCriteria.find((sc) => sc.key === 'pathways');
  if (iAuthority && iAuthority.score <= 1 && iPathways && iPathways.score <= 1) modes[1].isActive = true;
  if (scores.I.finalScore <= 1.5 && scores.I.subCriteria.find((sc) => sc.key === 'review_mechanisms')?.score === 0) {
    modes[2].isActive = true;
  }

  const eRep = scores.E.subCriteria.find((sc) => sc.key === 'representation');
  const eSafe = scores.E.subCriteria.find((sc) => sc.key === 'elite_safeguards');
  if (eRep && eRep.score <= 1 && eSafe && eSafe.score <= 1) modes[3].isActive = true;

  const aMon = scores.A.subCriteria.find((sc) => sc.key === 'monitoring');
  const aRev = scores.A.subCriteria.find((sc) => sc.key === 'revision_legitimacy');
  if (aMon && aRev && aMon.score <= 1 && aRev.score <= 1) modes[4].isActive = true;
  if (aRev && aRev.score === 0 && aMon && aMon.score >= 1) modes[5].isActive = true;

  return modes;
}

// =============================================================================
// 5. CONTEXT THRESHOLDS — Appendix E (Table 12)
// =============================================================================

export function getContextThresholds(profile: ContextProfile): ContextThresholds {
  const THRESHOLDS: Record<ContextProfile, ContextThresholds> = {
    normal: {
      profile: 'normal',
      K: { min: 2, max: 3, required: false, note: 'Standard threshold' },
      I: { min: 2, max: 3, required: false, note: 'Standard threshold' },
      E: { min: 2, max: 3, required: false, note: 'Standard threshold' },
      A: { min: 2, max: 3, required: false, note: 'Standard threshold' },
    },
    rapid_onset: {
      profile: 'rapid_onset',
      K: { min: 1, max: 2, required: false, note: 'Rapid relies on pre-existing data; 2-3 post-event' },
      I: { min: 2, max: 3, required: true, note: 'Emergencies need clear authority chains immediately' },
      E: { min: 1, max: 2, required: false, note: '1-2 during event; 2-3 post-event' },
      A: { min: 2, max: 3, required: true, note: 'Adaptive response capacity critical in emergencies' },
    },
    slow_onset: {
      profile: 'slow_onset',
      K: { min: 2, max: 3, required: true, note: 'Slow-onset needs trend data and monitoring' },
      I: { min: 1, max: 2, required: false, note: 'Initial institutional capacity sufficient' },
      E: { min: 2, max: 3, required: true, note: 'Prolonged stress amplifies equity pressures' },
      A: { min: 2, max: 3, required: true, note: 'Long-term adaptation requires sustained revision capacity' },
    },
    equity_intensive: {
      profile: 'equity_intensive',
      K: { min: 2, max: 3, required: false, note: 'Including Indigenous knowledge sources' },
      I: { min: 2, max: 3, required: false, note: 'Adapted to equity requirements' },
      E: { min: 3, max: 3, required: true, note: 'Lack of E destroys legitimacy in equity-intensive contexts' },
      A: { min: 1, max: 2, required: false, note: 'Initial adaptive capacity sufficient' },
    },
    data_poor: {
      profile: 'data_poor',
      K: { min: 2, max: 3, required: false, note: 'Prioritise local knowledge sources' },
      I: { min: 1, max: 2, required: false, note: 'Initial institutional capacity sufficient' },
      E: { min: 2, max: 3, required: true, note: 'Required to maintain legitimacy' },
      A: { min: 2, max: 3, required: true, note: 'Adaptation is the priority in data-poor/high-uncertainty zones' },
    },
  };

  return THRESHOLDS[profile];
}

export function inferContextProfile(context: CaseContext): ContextProfile {
  // Determine based on hazard type and context
  if (context.hazardType === 'rapid_onset') return 'rapid_onset';

  if (context.hazardType === 'slow_onset') return 'slow_onset';

  if (
    context.equityIssues.length >= 3 ||
    context.scarcityLevel === 'extreme' ||
    context.scarcityLevel === 'high'
  ) {
    return 'equity_intensive';
  }

  if (
    context.projectionUncertainty === 'high' ||
    context.technicalCapacity === 'low'
  ) {
    return 'data_poor';
  }

  return 'normal';
}

// =============================================================================
// 6. INTERVENTION PATHWAYS — Thesis Section 8.2.2 & Section 10.4
// =============================================================================

export function generateInterventionPathways(
  bindingConstraint: Dimension,
  secondaryConstraints: Dimension[],
  _contextProfile: ContextProfile
): InterventionPathway[] {
  const pathways: Record<Dimension, InterventionPathway> = {
    K: {
      dimension: 'K',
      constraint: 'Knowledge Performance',
      shortTerm:
        'Establish Joint Fact-Finding forums. Use visual decision-support tools to make uncertainty explicit.',
      mediumTerm:
        'Invest in knowledge co-production. Build community capacity for technical participation. Develop scenario-based deliberation processes.',
      longTerm:
        'Institutionalise knowledge integration procedures. Require "Statement of Evidence" for all allocation decisions citing participatory forum outputs.',
      responsibleActors: 'Basin authorities, technical agencies, research institutions',
      successIndicator:
        'Diverse knowledge sources formally integrated; stakeholders confirm comprehension and traceability of evidence to decisions.',
    },
    I: {
      dimension: 'I',
      constraint: 'Institutional Performance',
      shortTerm:
        'Codify participatory input into decision-making procedures. Move from discretionary consultation to mandatory consideration.',
      mediumTerm:
        'Amend water acts or basin charters to stipulate binding mediation when participatory body rejects a management plan.',
      longTerm:
        'Establish statutory authority for participatory bodies with dedicated budget lines, binding pathways, and accountability mechanisms.',
      responsibleActors: 'National ministries, legislative bodies, basin commissions',
      successIndicator:
        'Participatory outputs carry formal authority; departures require written justification; dedicated budget lines exist.',
    },
    E: {
      dimension: 'E',
      constraint: 'Equity Performance',
      shortTerm:
        'Implement structural safeguards: guaranteed seats for marginalised groups, funded separate caucuses, compensation for lost labour time.',
      mediumTerm:
        'Allocate ring-fenced budget for equity enablement (stipends, travel, translation, childcare, accessibility).',
      longTerm:
        'Establish independent ombudsperson to audit participation demographics and intervene if elite capture is detected.',
      responsibleActors: 'Independent facilitators, oversight committees, civil society',
      successIndicator:
        'Marginalised groups substantively represented; participation burdens mitigated; elite capture detected and addressed.',
    },
    A: {
      dimension: 'A',
      constraint: 'Adaptive Performance',
      shortTerm:
        'Pre-negotiate trigger-based rule revisions. Define hydrological thresholds that automatically trigger specific protocols.',
      mediumTerm:
        'Formalise triggers in basin management plan. Establish monitoring-linked review cycles with community participation.',
      longTerm:
        'Institutionalise learning feedback loops. Set hazard-appropriate trigger-based revisions with predefined decision rights.',
      responsibleActors: 'Basin commissions, emergency response units, monitoring agencies',
      successIndicator:
        'Pre-agreed triggers in place; revision procedures documented and used; monitoring data feeds into governance decisions.',
    },
  };

  const result: InterventionPathway[] = [pathways[bindingConstraint]];
  for (const sc of secondaryConstraints) {
    result.push(pathways[sc]);
  }

  return result;
}

// =============================================================================
// 7. FULL DIAGNOSTIC COMPUTATION
// =============================================================================

export function computeFullDiagnostic(diagnosticCase: DiagnosticCase): DiagnosticCase {
  const scores = { ...diagnosticCase.scores };

  // Recompute each dimension
  for (const dim of DIMENSIONS) {
    scores[dim] = computeDimensionScore(dim, scores[dim].subCriteria);
  }

  // Identify binding constraint
  const { primary, secondary } = identifyBindingConstraint(scores);

  // Detect interaction alerts
  const interactionAlerts = detectInteractionAlerts(scores);

  // Detect failure modes
  const failureModes = detectFailureModes(scores);

  // Generate intervention pathways
  const interventionPathways = generateInterventionPathways(
    primary,
    secondary,
    diagnosticCase.contextProfile
  );

  return {
    ...diagnosticCase,
    scores,
    bindingConstraint: primary,
    secondaryConstraints: secondary,
    interactionAlerts,
    failureModes,
    interventionPathways,
    updatedAt: new Date().toISOString(),
  };
}

// =============================================================================
// 8. FACTORY — Create blank case
// =============================================================================

export function createBlankCase(): DiagnosticCase {
  const now = new Date().toISOString();

  const createBlankDimensionScore = (dim: Dimension): DimensionScore => {
    const def = DIMENSION_DEFS[dim];
    return {
      dimension: dim,
      label: def.fullLabel,
      subCriteria: def.subCriteria.map((sc) => ({
        key: sc.key,
        label: sc.label,
        score: 0 as ScoreLevel,
        confidence: 'insufficient' as Confidence,
        evidenceRefs: [],
        reviewerNotes: '',
        disagreementFlag: false,
        approvalStatus: 'unreviewed',
        updatedAt: now,
      })),
      rawScore: 0,
      sufficiencyCap: 3,
      finalScore: 0,
      capExplanation: '',
      isCapped: false,
      confidence: 'insufficient',
    };
  };

  return {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    status: 'setup',
    context: {
      name: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
      leadAssessor: '',
      hazardType: 'chronic',
      primaryHazards: [],
      historicalFrequency: '',
      basinName: '',
      scarcityLevel: 'moderate',
      variability: 'moderate',
      projectionUncertainty: 'moderate',
      governanceScale: 'basin',
      institutionalCapacity: 'moderate',
      politicalCommitment: 'moderate',
      equityIssues: [],
      technicalCapacity: 'moderate',
      participationHistory: '',
      primaryLivelihoods: [],
      stakeholderGroups: [],
    },
    contextProfile: 'normal',
    contextThresholds: getContextThresholds('normal'),
    documents: [],
    extractionLogs: [],
    evidenceUnits: [],
    scores: {
      K: createBlankDimensionScore('K'),
      I: createBlankDimensionScore('I'),
      E: createBlankDimensionScore('E'),
      A: createBlankDimensionScore('A'),
    },
    scoreSuggestions: [],
    reviewerSignoffs: [],
    auditEvents: [],
    bindingConstraint: null,
    secondaryConstraints: [],
    interactionAlerts: [],
    failureModes: [],
    interventionPathways: [],
  };
}
