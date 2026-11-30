import { config } from '../../config/config.js';

/**
 * Computes overall candidate scores and filters out contradictory paths.
 */
export const scoreCandidates = (candidates, reflections, contradictionMap) => {
  return candidates.map((cand) => {
    const reflection = reflections.find((r) => r.pathId === cand.pathId) || { validityScore: 7.5 };
    const contradiction = contradictionMap[cand.pathId] || { hasContradictions: false, contradictionScore: 0 };

    const baseScore = reflection.validityScore || 7.5;
    const penalty = contradiction.contradictionScore * 4.0; // scale up penalty
    const overallScore = Math.max(0, Math.min(10, baseScore - penalty));

    const isRejected = contradiction.contradictionScore >= config.srlm.contradictionHardReject || overallScore < config.srlm.minConfidence;
    const rejectionReason = isRejected
      ? contradiction.hasContradictions
        ? 'Contradicted key policy exclusions or terms'
        : 'Score fell below minimum confidence threshold'
      : null;

    return {
      pathId: cand.pathId,
      perspective: cand.perspective,
      baseScore,
      contradictionScore: contradiction.contradictionScore,
      overallScore: parseFloat(overallScore.toFixed(2)),
      isRejected,
      rejectionReason,
    };
  });
};
