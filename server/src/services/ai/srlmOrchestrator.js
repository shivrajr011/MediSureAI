import { detectIntent } from './intentDetectionService.js';
import { hybridRetrieve } from './hybridRetrievalService.js';
import { classifyClause } from './policyClauseClassifier.js';
import { generateReasoningPaths } from './multiReasoningService.js';
import { detectContradictions } from './contradictionDetectionService.js';
import { reflectOnAllCandidates } from './selfReflectionService.js';
import { scoreCandidates } from './scoringService.js';
import { synthesizeFinalAnswer } from './synthesisService.js';
import { extractCitations } from './citationExtractor.js';
import { applyGuardrails } from './guardrailService.js';

export const processSRLMQuery = async ({ query, sessionId, filter = {}, includeSteps = false }) => {
  const startTime = Date.now();
  console.log(`[SRLM] Processing query: "${query}" (sessionId: ${sessionId})`);

  // 1. Intent Detection
  const intentResult = detectIntent(query);
  const intent = intentResult.intent;

  // 2. Hybrid Retrieval
  let retrievedChunks = await hybridRetrieve(query, 8, filter);

  // If no chunks found, try retrieval without user filter (e.g. general policies)
  if (retrievedChunks.length === 0 && filter.user) {
    retrievedChunks = await hybridRetrieve(query, 8, {});
  }

  // 3. Policy Clause Classification
  const enrichedChunks = retrievedChunks.map((chunk) => ({
    ...chunk,
    clauseCategory: classifyClause(chunk.content),
  }));

  // Build evidence context string
  const evidenceContext = enrichedChunks.length > 0
    ? enrichedChunks
        .map((c, i) => `[Chunk-${i + 1} (${c.clauseCategory}) from ${c.fileName}]:\n${c.content}`)
        .join('\n\n')
    : 'No specific policy chunks retrieved. Standard health insurance terms and clinical guidelines apply.';

  // 4. Multi-path Reasoning
  const candidates = await generateReasoningPaths(query, evidenceContext, intent);

  // 5. Parallel Self-Reflection and Contradiction Detection
  const [reflections, contradictionReports] = await Promise.all([
    reflectOnAllCandidates(candidates, query, evidenceContext),
    Promise.resolve(
      candidates.map((c) => detectContradictions(c, query, enrichedChunks))
    ),
  ]);

  const contradictionMap = {};
  contradictionReports.forEach((report) => {
    contradictionMap[report.pathId] = report;
  });

  // 6. Scoring and Rejection
  const scores = scoreCandidates(candidates, reflections, contradictionMap);
  const survivingCandidates = candidates.filter((c) => {
    const scoreObj = scores.find((s) => s.pathId === c.pathId);
    return scoreObj && !scoreObj.isRejected;
  });
  const survivingScores = scores.filter((s) => !s.isRejected);

  // Candidate fallback if all rejected
  const activeCandidates = survivingCandidates.length > 0 ? survivingCandidates : candidates;
  const activeScores = survivingScores.length > 0 ? survivingScores : scores;

  // 7. Citation Extraction
  const citations = extractCitations(enrichedChunks);

  // 8. Synthesis
  const rawAnswer = await synthesizeFinalAnswer(
    activeCandidates,
    activeScores,
    query,
    intent,
    citations
  );

  // 9. Guardrails & Safety
  const highestScore = activeScores.length > 0
    ? Math.max(...activeScores.map((s) => s.overallScore))
    : 7.5;
  const { safeAnswer } = applyGuardrails(rawAnswer, highestScore, enrichedChunks);

  const processingTimeMs = Date.now() - startTime;

  return {
    query,
    answer: safeAnswer,
    finalAnswer: safeAnswer,
    intent,
    confidence: highestScore,
    citations,
    reasoningCandidates: candidates,
    reflections,
    scores,
    contradictionReports,
    rejectedPaths: scores.filter((s) => s.isRejected).map((s) => `${s.pathId}: ${s.rejectionReason}`),
    processingTimeMs,
    includeSteps,
  };
};
