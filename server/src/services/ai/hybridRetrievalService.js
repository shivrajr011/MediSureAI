import { vectorStoreService } from './vectorStoreService.js';

const POLICY_CUES = [
  'covered', 'exclusion', 'excluded', 'waiting period', 'deductible', 'copay',
  'co-pay', 'sub-limit', 'claim', 'authorization', 'incurred', 'pre-existing',
  'inpatient', 'outpatient', 'cashless', 'room rent', 'maternity', 'critical illness'
];

/**
 * Calculates keyword relevance score between query and chunk text.
 */
function calculateKeywordScore(query, content) {
  if (!query || !content) return 0;
  const qTokens = query.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  if (qTokens.length === 0) return 0;

  const contentLower = content.toLowerCase();
  let matches = 0;
  qTokens.forEach((token) => {
    if (contentLower.includes(token)) matches++;
  });

  return matches / qTokens.length;
}

/**
 * Hybrid Retrieval combining vector cosine similarity with keyword & policy cue boosting.
 */
export const hybridRetrieve = async (query, topK = 8, filter = {}) => {
  // 1. Get vector similarity candidates
  const candidates = await vectorStoreService.similaritySearch(query, topK * 2, filter);

  if (candidates.length === 0) return [];

  // 2. Score with hybrid weights and cues
  const scored = candidates.map((item) => {
    const vectorScore = item.similarityScore || 0;
    const keywordScore = calculateKeywordScore(query, item.content);
    
    // Direct match check (boosts exact sentence or phrase match)
    const hasDirectMatch = query.length > 3 && item.content.toLowerCase().includes(query.toLowerCase());
    const directBoost = hasDirectMatch ? 0.25 : 0.0;

    // Policy cue check
    const contentLower = item.content.toLowerCase();
    const hasPolicyCue = POLICY_CUES.some((cue) => contentLower.includes(cue));
    const cueBoost = hasPolicyCue ? 0.08 : 0.0;

    // Adaptive weighting: if vector score is high, blend 60/40; otherwise emphasize keywords
    const finalScore = vectorScore > 0.05
      ? vectorScore * 0.6 + keywordScore * 0.4 + directBoost + cueBoost
      : keywordScore * 0.8 + directBoost + cueBoost;

    return {
      ...item,
      finalScore: Math.min(1.0, Math.max(0.0, finalScore)),
      keywordScore,
      hasDirectMatch,
      hasPolicyCue,
    };
  });

  // 3. Rerank by final score descending
  scored.sort((a, b) => b.finalScore - a.finalScore);
  return scored.slice(0, topK);
};
