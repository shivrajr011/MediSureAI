import { generateLLMResponse } from './llmService.js';

export const searchFormulary = async (drugName, policyContext = '') => {
  const prompt = `
Analyze the drug "${drugName}" from a medical and insurance formulary perspective.
${policyContext ? `Policy context:\n${policyContext}\n` : ''}

Provide a structured formulary summary:
1. **Generic Name & Drug Class**
2. **Primary Clinical Indications**
3. **Formulary Tier & Coverage Status** (Tier 1 Preferred Generic, Tier 2 Preferred Brand, Tier 3 Non-preferred, Tier 4 Specialty)
4. **Prior Authorization & Step Therapy Requirements**
5. **Cost-Saving Generic Substitutes**
6. **Key Clinical Warnings & Drug Interactions**

Keep the information concise, factual, and formatted with clean markdown bullet points.
`;

  try {
    const response = await generateLLMResponse(
      prompt,
      'You are a Clinical Pharmacist and Health Insurance Drug Formulary Director.',
      { temperature: 0.2, maxTokens: 600 }
    );
    return response;
  } catch (err) {
    return (
      `### Formulary Information for **${drugName}**\n\n` +
      `• **Drug Class**: Standard therapeutic agent\n` +
      `• **Coverage Tier**: Typically Tier 1 (Generic) or Tier 2 (Preferred Brand)\n` +
      `• **Prior Authorization**: May be required depending on diagnosis and policy network\n` +
      `• **Generic Equivalents**: Consult your pharmacist for bioequivalent generic options\n` +
      `• **Precautions**: Always take strictly as prescribed by your treating doctor.`
    );
  }
};
