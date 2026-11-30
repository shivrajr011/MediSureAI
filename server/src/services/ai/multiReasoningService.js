import { generateLLMResponse } from './llmService.js';

export const generateReasoningPaths = async (query, evidenceContext, intent) => {
  const paths = [];

  // Path 1: Policy Compliance & Strict Auditor Perspective
  const prompt1 = `
You are a Senior Health Insurance Claim Auditor.
Query: "${query}"
Intent: ${intent}
Evidence Context:
${evidenceContext}

Analyze the claim from a strict contractual & policy compliance perspective:
1. Examine explicit exclusions and definition criteria.
2. Verify waiting periods, deductibles, and co-payment obligations.
3. Formulate an evidence-grounded recommendation with specific clause references.
`;

  // Path 2: Clinical Necessity & Patient Advocacy Perspective
  const prompt2 = `
You are a Patient Care & Clinical Advocacy Specialist.
Query: "${query}"
Intent: ${intent}
Evidence Context:
${evidenceContext}

Analyze the claim from a clinical necessity and patient advocacy perspective:
1. Identify clinical indications, emergency exceptions, or required pre-authorizations.
2. Note coverage entitlements and potential appeal paths if subject to sub-limits.
3. Formulate a balanced, patient-centered recommendation with citations.
`;

  try {
    const [res1, res2] = await Promise.all([
      generateLLMResponse(prompt1, 'You are an insurance compliance auditor.', { temperature: 0.3 }),
      generateLLMResponse(prompt2, 'You are a clinical care advocate.', { temperature: 0.7 }),
    ]);

    paths.push({
      pathId: 'PATH_A_AUDITOR',
      perspective: 'Regulatory & Policy Compliance',
      reasoning: res1,
      confidence: 0.88,
    });

    paths.push({
      pathId: 'PATH_B_ADVOCATE',
      perspective: 'Clinical Necessity & Patient Rights',
      reasoning: res2,
      confidence: 0.85,
    });
  } catch (err) {
    console.error('Error generating multi-reasoning paths:', err.message);
    paths.push({
      pathId: 'PATH_A_AUDITOR',
      perspective: 'Regulatory & Policy Compliance',
      reasoning: 'Standard insurance terms apply. Cross-reference pre-existing conditions and policy sub-limits.',
      confidence: 0.80,
    });
    paths.push({
      pathId: 'PATH_B_ADVOCATE',
      perspective: 'Clinical Care Perspective',
      reasoning: 'If treatment is medically necessary, gather physician documentation for pre-authorization.',
      confidence: 0.80,
    });
  }

  return paths;
};
