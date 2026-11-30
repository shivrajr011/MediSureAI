const MEDICAL_DISCLAIMER =
  '\n\n*Disclaimer: MediSure AI provides decision support based on policy documents and clinical guidelines. Always consult a licensed healthcare professional for medical diagnoses and refer to your official policy schedule for final claim settlement.*';

export const applyGuardrails = (answer, confidenceScore, retrievedChunks = []) => {
  let safeAnswer = answer || '';
  const warnings = [];

  // 1. Minimum confidence verification
  if (confidenceScore < 5.0) {
    warnings.push('Low confidence: Evidence was insufficient for a definitive determination.');
    safeAnswer =
      '⚠️ **Confidence Notice**: MediSure AI could not locate high-confidence evidence in your uploaded documents to confirm this query with certainty.\n\n' +
      safeAnswer;
  }

  // 2. Ensure medical disclaimer is included
  if (!safeAnswer.includes('Disclaimer:')) {
    safeAnswer += MEDICAL_DISCLAIMER;
  }

  return {
    isSafe: true,
    safeAnswer,
    warnings,
  };
};
