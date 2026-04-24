import { DIMENSION_DEFS } from './rubrics';
import type { Dimension, EvidenceUnit, ScoreSuggestion, SubCriteriaKey } from './types';

const OPENROUTER_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY || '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';
const OPENROUTER_MODEL = 'tencent/hy3-preview:free';

export async function generateScoreSuggestions(
  dimensions: Dimension[],
  evidenceUnits: EvidenceUnit[],
  actor = 'kiea-llm-assist'
): Promise<ScoreSuggestion[]> {
  const now = new Date().toISOString();
  
  if (evidenceUnits.length === 0) {
    return dimensions.flatMap((dimension) =>
      DIMENSION_DEFS[dimension].subCriteria.map((criterion) => ({
        id: crypto.randomUUID(),
        dimension,
        subCriteriaKey: criterion.key,
        suggestedScore: 0,
        confidence: 'insufficient',
        rationale: 'No linked evidence found; review before assigning a score.',
        evidenceRefs: [],
        modelName: OPENROUTER_MODEL,
        modelVersion: '1.0.0',
        promptVersion: 'llm-json-v1',
        createdAt: now,
        requiresReview: true,
        acceptedBy: actor,
      }))
    );
  }

  const combinedEvidence = evidenceUnits.map(u => `Source: ${u.sourceDocumentName}\nExcerpt: ${u.excerpt}`).join('\n\n');

  const prompt = `You are an expert institutional governance analyst. Evaluate the following evidence text against the Knowledge, Institutional, Equity, and Adaptive (KIEA) framework. 
For each requested dimension and sub-criterion, assign a score from 0 to 3, determine your confidence (insufficient, low, medium, high), and provide a brief rationale based strictly on the text.

EVIDENCE TEXT:
"""
${combinedEvidence}
"""

Return a JSON object strictly matching this schema, with no markdown formatting, no code blocks, and no extra conversational text. You MUST return ONLY valid JSON. (If a sub-criterion isn't mentioned in the text, score it 0 with insufficient confidence):
{
  "scores": [
    {
      "dimension": "K" | "I" | "E" | "A",
      "subCriteriaKey": "string",
      "score": 0 | 1 | 2 | 3,
      "confidence": "insufficient" | "low" | "medium" | "high",
      "rationale": "string"
    }
  ]
}

Dimensions and Sub-criteria to score:
${dimensions.map(dim => {
  return `${DIMENSION_DEFS[dim].fullLabel} (${dim}):\n` + DIMENSION_DEFS[dim].subCriteria.map(sc => ` - ${sc.key}: ${sc.diagnosticQuestion}`).join('\n');
}).join('\n\n')}
`;

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': window.location.origin,
        'X-Title': 'KIEA Diagnostic Engine'
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    if (!response.ok) {
      throw new Error(`OpenRouter API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    // Parse the content, handling potential markdown blocks
    let content = data.choices[0].message.content.trim();
    if (content.startsWith('\`\`\`json')) {
      content = content.replace(/^\`\`\`json/, '').replace(/\`\`\`$/, '').trim();
    }
    
    const parsed = JSON.parse(content);
    const allRefs = evidenceUnits.map(u => u.id);

    return dimensions.flatMap((dimension) =>
      DIMENSION_DEFS[dimension].subCriteria.map((criterion) => {
        const llmResult = parsed.scores?.find((s: any) => s.dimension === dimension && s.subCriteriaKey === criterion.key);
        return {
          id: crypto.randomUUID(),
          dimension,
          subCriteriaKey: criterion.key,
          suggestedScore: llmResult?.score ?? 0,
          confidence: llmResult?.confidence ?? 'insufficient',
          rationale: llmResult?.rationale ? `${llmResult.rationale} (Based on ${evidenceUnits.length} excerpts)` : 'No rationale provided by LLM.',
          evidenceRefs: allRefs,
          modelName: OPENROUTER_MODEL,
          modelVersion: '1.0.0',
          promptVersion: 'llm-json-v1',
          createdAt: now,
          requiresReview: true,
          acceptedBy: actor,
        } satisfies ScoreSuggestion;
      })
    );

  } catch (error) {
    console.error('LLM Scoring failed:', error);
    throw error;
  }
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
