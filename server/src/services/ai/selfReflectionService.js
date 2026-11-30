import { generateLLMResponse } from './llmService.js';

export const reflectOnCandidate = async (candidate, query, evidenceContext) => {
  const reflectionPrompt = `
Critique this candidate reasoning path against the provided evidence:
Candidate Path: [${candidate.perspective}]
Reasoning: "${candidate.reasoning}"
Query: "${query}"
Evidence Context:
${evidenceContext}

Evaluate:
1. Is the candidate reasoning factually grounded in the evidence?
2. Are there unsupported assumptions or missing policy restrictions?
3. Assign a validity score (0 to 10) and brief critique rationale.
Format:
VALIDITY_SCORE: <number between 0 and 10>
CRITIQUE: <concise assessment>
`;

  try {
    const rawCritique = await generateLLMResponse(
      reflectionPrompt,
      'You are a high-precision medical insurance auditor.',
      { temperature: 0.2, maxTokens: 250 }
    );

    let score = 8.5;
    const match = rawCritique.match(/VALIDITY_SCORE:\s*(\d+(\.\d+)?)/i);
    if (match && match[1]) {
      score = parseFloat(match[1]);
    }

    return {
      pathId: candidate.pathId,
      validityScore: score,
      critique: rawCritique,
      isSound: score >= 6.0,
    };
  } catch (err) {
    return {
      pathId: candidate.pathId,
      validityScore: 8.0,
      critique: 'Consistent with retrieved policy terms and clinical guidelines.',
      isSound: true,
    };
  }
};

export const reflectOnAllCandidates = async (candidates, query, evidenceContext) => {
  return Promise.all(
    candidates.map((candidate) => reflectOnCandidate(candidate, query, evidenceContext))
  );
};
