// =============================================================================
// KIEA Rubric Definitions — Thesis Tables 3–6 & Appendix C.6 (Table 10)
// =============================================================================

import type { Dimension, SubCriteriaKey, ScoreLevel } from './types';

export interface RubricEntry {
  score: ScoreLevel;
  label: string;
  descriptions: Record<string, string>;
}

export interface SubCriterionDef {
  key: SubCriteriaKey;
  label: string;
  diagnosticQuestion: string;
  rubric: RubricEntry[];
}

export interface DimensionDef {
  dimension: Dimension;
  label: string;
  fullLabel: string;
  color: string;
  icon: string;
  theoreticalFoundation: string;
  minimumSufficiency: string[];
  subCriteria: SubCriterionDef[];
}

// ---------- Knowledge Performance (K) — Table 3 ----------

const K_DEF: DimensionDef = {
  dimension: 'K',
  label: 'Knowledge',
  fullLabel: 'Knowledge Performance',
  color: '#06B6D4', // Cyan/teal
  icon: '🔬',
  theoreticalFoundation:
    'Knowledge Performance refers to the quality, credibility, accessibility, and integration of diverse forms of evidence in decision-making. Strong K means that diverse knowledge holders contribute credible evidence, evidence is mutually understood, and participatory deliberation demonstrably shapes what gets decided.',
  minimumSufficiency: [
    'Diverse sources: Scientific, local, and Indigenous knowledge are actively engaged.',
    'Credibility: Evidence is assessed for reliability and trusted by participants.',
    'Translation: Key concepts are mutually intelligible across expertise levels.',
    'Traceability: Participants can link decisions to specific evidence.',
  ],
  subCriteria: [
    {
      key: 'integration',
      label: 'Knowledge Integration',
      diagnosticQuestion:
        'Who holds relevant knowledge? Are Indigenous or local holders represented? Are knowledge sources combined to develop analysis (generative), or merely collected?',
      rubric: [
        {
          score: 0,
          label: 'Absent',
          descriptions: {
            integration: 'Single source, no translation, no link to decisions.',
          },
        },
        {
          score: 1,
          label: 'Minimal',
          descriptions: {
            integration:
              'Token diversity, weak translation, sparse or unused monitoring.',
          },
        },
        {
          score: 2,
          label: 'Adequate',
          descriptions: {
            integration:
              'Multiple sources, functional translation, some traceability.',
          },
        },
        {
          score: 3,
          label: 'Strong',
          descriptions: {
            integration:
              'Multiple knowledge systems formally integrated through generative synthesis.',
          },
        },
      ],
    },
    {
      key: 'credibility',
      label: 'Credibility of Knowledge',
      diagnosticQuestion:
        'Which evidence do decision-makers trust? Where is credibility contested? Are assumptions and uncertainties made transparent?',
      rubric: [
        { score: 0, label: 'Absent', descriptions: { credibility: 'No validation, opaque assumptions, stakeholder distrust.' } },
        { score: 1, label: 'Minimal', descriptions: { credibility: 'Limited validation, assumptions opaque, stakeholder distrust.' } },
        { score: 2, label: 'Adequate', descriptions: { credibility: 'Some validation but incomplete, transparency gaps, mixed confidence.' } },
        { score: 3, label: 'Strong', descriptions: { credibility: 'Validation procedures in place, assumptions transparent, stakeholders trust evidence.' } },
      ],
    },
    {
      key: 'accessibility',
      label: 'Accessibility & Translation',
      diagnosticQuestion:
        'Do participants understand the technical evidence presented? Is jargon translated? Are multiple communication formats used?',
      rubric: [
        { score: 0, label: 'Absent', descriptions: { accessibility: 'Highly technical, no translation, non-experts excluded.' } },
        { score: 1, label: 'Minimal', descriptions: { accessibility: 'Highly technical presentation, little translation, non-experts confused.' } },
        { score: 2, label: 'Adequate', descriptions: { accessibility: 'Mainly expert-led communication, limited translation, some accessibility issues.' } },
        { score: 3, label: 'Strong', descriptions: { accessibility: 'Knowledge shared in accessible formats, translation verified, non-experts understand.' } },
      ],
    },
    {
      key: 'traceability',
      label: 'Traceability to Decisions',
      diagnosticQuestion:
        'Can a decision be traced back to the evidence that supported it? Do stakeholders perceive their evidence mattered?',
      rubric: [
        { score: 0, label: 'Absent', descriptions: { traceability: 'Decisions opaque, no traceability, evidence ignored.' } },
        { score: 1, label: 'Minimal', descriptions: { traceability: 'Decisions opaque, no traceability, stakeholders perceive evidence was ignored.' } },
        { score: 2, label: 'Adequate', descriptions: { traceability: 'Evidence sometimes referenced, traceability unclear, stakeholders uncertain of influence.' } },
        { score: 3, label: 'Strong', descriptions: { traceability: 'Clear evidence-to-decision links, departures justified, stakeholders can trace influence.' } },
      ],
    },
  ],
};

// ---------- Institutional Performance (I) — Table 4 ----------

const I_DEF: DimensionDef = {
  dimension: 'I',
  label: 'Institutional',
  fullLabel: 'Institutional Performance',
  color: '#F59E0B', // Amber
  icon: '🏛️',
  theoreticalFoundation:
    'Institutional Performance measures whether participatory outputs have formal authority and clear pathways into binding decisions, and whether procedures exist for reviewing and revising decisions in response to participatory input.',
  minimumSufficiency: [
    'Formal Recognition: Bodies are established by statute or regulation.',
    'Binding Pathways: Recommendations have defined routes into binding instruments.',
    'Resources: Dedicated budget and staff exist independent of donor cycles.',
    'Coordination: Clear procedures connect local decisions to national authorities.',
  ],
  subCriteria: [
    {
      key: 'authority',
      label: 'Authority & Binding Decision-Making',
      diagnosticQuestion:
        "Is the body's authority defined in statute or regulation? Are outputs formally authoritative? Must departures be justified?",
      rubric: [
        { score: 0, label: 'Absent', descriptions: { authority: 'No authority, advisory only, no budget, ignored by agencies.' } },
        { score: 1, label: 'Minimal', descriptions: { authority: 'Exists but vague authority, unfunded mandate, weak coordination.' } },
        { score: 2, label: 'Adequate', descriptions: { authority: 'Outputs influence decisions but are not binding, some justification for departures.' } },
        { score: 3, label: 'Strong', descriptions: { authority: 'Outputs formally authoritative, departures must be justified.' } },
      ],
    },
    {
      key: 'pathways',
      label: 'Institutional Pathways & Procedures',
      diagnosticQuestion:
        'What happens to recommendations? Do they disappear into administrative silence? Are pathways documented?',
      rubric: [
        { score: 0, label: 'Absent', descriptions: { pathways: 'Pathways absent or opaque, decision-making disconnected from participation.' } },
        { score: 1, label: 'Minimal', descriptions: { pathways: 'Pathways exist on paper but not followed in practice.' } },
        { score: 2, label: 'Adequate', descriptions: { pathways: 'Procedures exist but are unclear or inconsistently applied.' } },
        { score: 3, label: 'Strong', descriptions: { pathways: 'Clear written procedures, explicit pathways, timelines specified, stakeholders understand process.' } },
      ],
    },
    {
      key: 'review_mechanisms',
      label: 'Review & Revision Mechanisms',
      diagnosticQuestion:
        'Are there consequences if institutions ignore participatory decisions? Can stakeholders request review?',
      rubric: [
        { score: 0, label: 'Absent', descriptions: { review_mechanisms: 'Review mechanisms absent or inaccessible, decisions rarely revised.' } },
        { score: 1, label: 'Minimal', descriptions: { review_mechanisms: 'Review mechanisms exist on paper but unused.' } },
        { score: 2, label: 'Adequate', descriptions: { review_mechanisms: 'Review mechanisms exist but are rarely used, revision possible but uncommon.' } },
        { score: 3, label: 'Strong', descriptions: { review_mechanisms: 'Formal review procedures used in practice, decisions are revisable.' } },
      ],
    },
    {
      key: 'rule_revision',
      label: 'Formal Authority for Rule Revision',
      diagnosticQuestion:
        'Can rules be changed without a crisis? Is there a participatory role in revision? Are procedures institutionalised?',
      rubric: [
        { score: 0, label: 'Absent', descriptions: { rule_revision: 'Revision rare, participation absent, authority unclear.' } },
        { score: 1, label: 'Minimal', descriptions: { rule_revision: 'Revision occurs but is ad hoc, participatory role inconsistent.' } },
        { score: 2, label: 'Adequate', descriptions: { rule_revision: 'Revision occurs but is ad hoc, participatory role inconsistent, procedures undocumented.' } },
        { score: 3, label: 'Strong', descriptions: { rule_revision: 'Participatory role in revision, procedures institutionalised, revision is routine.' } },
      ],
    },
  ],
};

// ---------- Equity Performance (E) — Table 5 ----------

const E_DEF: DimensionDef = {
  dimension: 'E',
  label: 'Equity',
  fullLabel: 'Equity Performance',
  color: '#F43F5E', // Rose/coral
  icon: '⚖️',
  theoreticalFoundation:
    'Equity Performance measures whether affected groups, especially marginalised communities, are substantively represented, whether participation burdens are reduced for disadvantaged participants, and whether safeguards prevent elite capture and domination.',
  minimumSufficiency: [
    'Substantive Representation: Vulnerable groups are present beyond tokenism.',
    'Voice Distribution: Procedures prevent elite capture; minority voices influence outcomes.',
    'Burden Mitigation: Costs of participation (time, travel) are addressed.',
    'Distributional Assessment: Adaptation decisions are analysed for impact on inequality.',
  ],
  subCriteria: [
    {
      key: 'representation',
      label: 'Substantive Representation',
      diagnosticQuestion:
        'Who is missing from the room? Is it choice or barrier? Do marginalised groups have capacity to speak and be heard?',
      rubric: [
        { score: 0, label: 'Absent', descriptions: { representation: 'Elite-dominated, marginalised absent, no safeguards, inequality worsens.' } },
        { score: 1, label: 'Minimal', descriptions: { representation: 'Tokenistic inclusion, high barriers, unequal burdens.' } },
        { score: 2, label: 'Adequate', descriptions: { representation: 'Formal inclusion with mixed substantive participation and uneven influence.' } },
        { score: 3, label: 'Strong', descriptions: { representation: 'Marginalised groups substantively represented, active participation, influence on outcomes.' } },
      ],
    },
    {
      key: 'burden_mitigation',
      label: 'Mitigation of Participation Burdens',
      diagnosticQuestion:
        'Who bears the cost (time/money) of participating? Are transport, childcare, stipends provided?',
      rubric: [
        { score: 0, label: 'Absent', descriptions: { burden_mitigation: 'No mitigation, extreme costs persist, barriers exclude disadvantaged.' } },
        { score: 1, label: 'Minimal', descriptions: { burden_mitigation: 'Minimal mitigation, high costs persist, barriers remain.' } },
        { score: 2, label: 'Adequate', descriptions: { burden_mitigation: 'Partial mitigation, support inconsistent.' } },
        { score: 3, label: 'Strong', descriptions: { burden_mitigation: 'Comprehensive mitigation through compensation and accessibility, participation increases.' } },
      ],
    },
    {
      key: 'elite_safeguards',
      label: 'Safeguards Against Elite Capture',
      diagnosticQuestion:
        'Whose voices dominate the discussion? Are there quotas, independent facilitation, dispute resolution?',
      rubric: [
        { score: 0, label: 'Absent', descriptions: { elite_safeguards: 'No safeguards, elite dominance unchecked, minorities unprotected.' } },
        { score: 1, label: 'Minimal', descriptions: { elite_safeguards: 'Few safeguards, elite dominance visible, minorities unprotected, opaque processes.' } },
        { score: 2, label: 'Adequate', descriptions: { elite_safeguards: 'Some safeguards but inconsistent constraint, mixed minority protection.' } },
        { score: 3, label: 'Strong', descriptions: { elite_safeguards: 'Multiple safeguards in place, elites constrained, minorities protected, transparency strong.' } },
      ],
    },
    {
      key: 'equity_outcomes',
      label: 'Equity Outcomes',
      diagnosticQuestion:
        'Who wins and who loses from the proposed adaptation? Is distribution equitable?',
      rubric: [
        { score: 0, label: 'Absent', descriptions: { equity_outcomes: 'Inequitable outcomes, marginalised disadvantaged, vulnerability increases.' } },
        { score: 1, label: 'Minimal', descriptions: { equity_outcomes: 'Inequitable outcomes persist, marginalised disadvantaged.' } },
        { score: 2, label: 'Adequate', descriptions: { equity_outcomes: 'Some improvements but uneven outcomes, some groups still disadvantaged.' } },
        { score: 3, label: 'Strong', descriptions: { equity_outcomes: 'Distribution equitable, access improves for marginalised, vulnerability declines.' } },
      ],
    },
  ],
};

// ---------- Adaptive Performance (A) — Table 6 ----------

const A_DEF: DimensionDef = {
  dimension: 'A',
  label: 'Adaptive',
  fullLabel: 'Adaptive Performance',
  color: '#10B981', // Emerald
  icon: '🔄',
  theoreticalFoundation:
    'Adaptive Performance measures whether governance embeds monitoring of system conditions and outcomes, allows legitimate rule revision as conditions change, and maintains learning loops that connect monitoring to decision-making.',
  minimumSufficiency: [
    'Monitoring: Continuous tracking of hydrological and social variables.',
    'Revision Procedures: Clear, pre-agreed processes for changing rules when conditions shift.',
    'Triggers: Objective thresholds that trigger automatic review.',
    'Learning Loops: Outcomes of past adaptations are reviewed to inform future decisions.',
  ],
  subCriteria: [
    {
      key: 'monitoring',
      label: 'Monitoring Systems',
      diagnosticQuestion:
        'Is data collected regularly? Is it used? Does monitoring combine scientific measurement with community-based observation?',
      rubric: [
        { score: 0, label: 'Absent', descriptions: { monitoring: 'No monitoring, static rules, crisis-only revision, no triggers.' } },
        { score: 1, label: 'Minimal', descriptions: { monitoring: 'Sparse monitoring, ad hoc revisions, reactive, no learning.' } },
        { score: 2, label: 'Adequate', descriptions: { monitoring: 'Monitoring exists but with gaps, irregular data, limited community role.' } },
        { score: 3, label: 'Strong', descriptions: { monitoring: 'Comprehensive monitoring, regular data, community participation.' } },
      ],
    },
    {
      key: 'revision_legitimacy',
      label: 'Legitimacy of Rule Revision',
      diagnosticQuestion:
        'Can rules be changed without a crisis? Do stakeholders know in advance what conditions will trigger a cutback?',
      rubric: [
        { score: 0, label: 'Absent', descriptions: { revision_legitimacy: 'Revision rare or ad hoc, no formal procedures, participation absent.' } },
        { score: 1, label: 'Minimal', descriptions: { revision_legitimacy: 'Revision possible but procedures unclear, revisions infrequent.' } },
        { score: 2, label: 'Adequate', descriptions: { revision_legitimacy: 'Revision possible but procedures unclear, revisions infrequent, participation inconsistent.' } },
        { score: 3, label: 'Strong', descriptions: { revision_legitimacy: 'Revision procedures documented, grounds specified, participatory involvement, revisions occur.' } },
      ],
    },
    {
      key: 'learning_feedback',
      label: 'Learning Feedback Loops',
      diagnosticQuestion:
        'Does the system stop making the same mistakes? Does monitoring inform deliberation?',
      rubric: [
        { score: 0, label: 'Absent', descriptions: { learning_feedback: 'No feedback loops, monitoring disconnected from decisions, responses ad hoc.' } },
        { score: 1, label: 'Minimal', descriptions: { learning_feedback: 'Feedback loops informal, monitoring sometimes informs decisions, cycles uneven.' } },
        { score: 2, label: 'Adequate', descriptions: { learning_feedback: 'Feedback loops informal, monitoring sometimes informs decisions, cycles uneven.' } },
        { score: 3, label: 'Strong', descriptions: { learning_feedback: 'Feedback loops explicit, monitoring informs deliberation, decisions tracked, cycles repeat.' } },
      ],
    },
    {
      key: 'longterm_capacity',
      label: 'Adaptive Capacity Over Time',
      diagnosticQuestion:
        'Have there been multiple revision cycles? Does the institution sustain adaptive functions across funding cycles?',
      rubric: [
        { score: 0, label: 'Absent', descriptions: { longterm_capacity: 'Few revisions, little learning, commitment absent, funding ends.' } },
        { score: 1, label: 'Minimal', descriptions: { longterm_capacity: 'Some revisions but learning unclear, commitment uncertain, funding variable.' } },
        { score: 2, label: 'Adequate', descriptions: { longterm_capacity: 'Some revisions, mixed learning, commitment uncertain, funding variable.' } },
        { score: 3, label: 'Strong', descriptions: { longterm_capacity: 'Multiple successful revisions, learning evident, institutional commitment, sustained funding.' } },
      ],
    },
  ],
};

// ---------- Exports ----------

export const DIMENSION_DEFS: Record<Dimension, DimensionDef> = {
  K: K_DEF,
  I: I_DEF,
  E: E_DEF,
  A: A_DEF,
};

export const DIMENSIONS: Dimension[] = ['K', 'I', 'E', 'A'];

export const SCORE_LABELS: Record<ScoreLevel, string> = {
  0: 'Absent / Limited',
  1: 'Minimal / Fragmented',
  2: 'Adequate / Partial',
  3: 'Strong / Integrated',
};
