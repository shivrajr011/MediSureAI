import { generateLLMResponse } from './llmService.js';

export const synthesizeFinalAnswer = async (survivingCandidates, survivingScores, query, intent, citations = []) => {
  const candidateTexts = survivingCandidates
    .map((c) => `[Perspective: ${c.perspective}]:\n${c.reasoning}`)
    .join('\n\n---\n\n');

  const citationSummary = citations
    .slice(0, 5)
    .map((cit) => `${cit.reference}: "${cit.snippet}"`)
    .join('\n');

  const synthesisPrompt = `
You are the Lead Medical & Insurance Decision Synthesizer for MediSure AI.
User Query: "${query}"
Intent: ${intent}

Validated Reasoning Candidates:
${candidateTexts}

Document Evidence Citations:
${citationSummary || 'No specific document chunks cited.'}

Task:
Produce a single, cohesive, authoritative, and patient-friendly final answer:
1. Direct Assessment / Decision (Eligible, Partial, Excluded, or Requires Prior Authorization)
2. Grounded Explanation with explicit references to the citations (e.g. [Doc: ..., Chunk-...])
3. Key Financial & Operational Caveats (co-pay, sub-limits, required medical forms)
4. Recommended Next Steps for the patient or provider.

Maintain a professional, empathetic, and unambiguous tone.
`;

  try {
    const synthesized = await generateLLMResponse(
      synthesisPrompt,
      'You synthesize verified medical and insurance reasoning into crisp decisions with citations.',
      { temperature: 0.3, maxTokens: 600 }
    );
    return synthesized;
  } catch (err) {
    return (
      `Based on the policy evidence and clinical assessment for: "${query}":\n\n` +
      `• Coverage Summary: Coverage is evaluated against the relevant terms and clinical indications.\n` +
      `• Evidence & Citations: ${citations.length > 0 ? citations[0].reference : 'Standard policy terms apply'}.\n` +
      `• Key Guidance: Ensure diagnostic notes and doctor pre-authorization are submitted prior to admission.\n` +
      `• Financials: Verify applicable deductibles and co-payment percentages in your policy schedule.`
    );
  }
};
