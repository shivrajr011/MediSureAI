/**
 * Identifies direct factual contradictions between candidate reasoning and retrieved policy evidence.
 */
export const detectContradictions = (candidatePath, query, retrievedChunks) => {
  const reasoningLower = (candidatePath.reasoning || '').toLowerCase();
  const contradictions = [];

  for (const chunk of retrievedChunks) {
    const chunkLower = chunk.content.toLowerCase();

    // Contradiction Pattern 1: Claiming full coverage when chunk has explicit exclusion
    if (
      chunkLower.includes('excluded') ||
      chunkLower.includes('not covered') ||
      chunkLower.includes('shall not be liable')
    ) {
      if (
        reasoningLower.includes('fully covered') ||
        reasoningLower.includes('eligible for 100%') ||
        reasoningLower.includes('unconditionally covered')
      ) {
        contradictions.push({
          type: 'EXCLUSION_OVERRIDE',
          severity: 'HIGH',
          evidenceSnippet: chunk.content.substring(0, 150),
          reason: 'Candidate claims full coverage despite explicit exclusion clause in evidence.',
        });
      }
    }

    // Contradiction Pattern 2: Ignoring waiting periods
    if (chunkLower.includes('waiting period') && reasoningLower.includes('immediate reimbursement')) {
      contradictions.push({
        type: 'WAITING_PERIOD_VIOLATION',
        severity: 'MEDIUM',
        evidenceSnippet: chunk.content.substring(0, 150),
        reason: 'Candidate promises immediate reimbursement disregarding mandatory waiting period.',
      });
    }
  }

  const contradictionScore = contradictions.reduce((acc, c) => acc + (c.severity === 'HIGH' ? 0.5 : 0.25), 0);

  return {
    pathId: candidatePath.pathId,
    hasContradictions: contradictions.length > 0,
    contradictionScore: Math.min(1.0, contradictionScore),
    contradictions,
  };
};
