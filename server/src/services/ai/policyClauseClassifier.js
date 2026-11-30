export const ClauseCategory = {
  EXCLUSION: 'EXCLUSION',
  WAITING_PERIOD: 'WAITING_PERIOD',
  COPAY: 'COPAY',
  SUB_LIMIT: 'SUB_LIMIT',
  INCLUSION: 'INCLUSION',
  GENERAL_CONDITION: 'GENERAL_CONDITION',
};

/**
 * Classifies a text chunk into insurance policy clause categories.
 */
export const classifyClause = (content) => {
  if (!content) return ClauseCategory.GENERAL_CONDITION;
  const lower = content.toLowerCase();

  if (
    lower.includes('not covered') ||
    lower.includes('shall not be liable') ||
    lower.includes('exclusion') ||
    lower.includes('excluded') ||
    lower.includes('except')
  ) {
    return ClauseCategory.EXCLUSION;
  }

  if (
    lower.includes('waiting period') ||
    lower.includes('months of continuous') ||
    lower.includes('pre-existing condition') ||
    lower.includes('first 30 days')
  ) {
    return ClauseCategory.WAITING_PERIOD;
  }

  if (
    lower.includes('copay') ||
    lower.includes('co-pay') ||
    lower.includes('cost sharing') ||
    lower.includes('% of claim')
  ) {
    return ClauseCategory.COPAY;
  }

  if (
    lower.includes('sub-limit') ||
    lower.includes('capping') ||
    lower.includes('maximum limit') ||
    lower.includes('room rent up to')
  ) {
    return ClauseCategory.SUB_LIMIT;
  }

  if (
    lower.includes('covered expenses') ||
    lower.includes('entitled to') ||
    lower.includes('reimbursement of') ||
    lower.includes('benefit')
  ) {
    return ClauseCategory.INCLUSION;
  }

  return ClauseCategory.GENERAL_CONDITION;
};

export const classifyAllChunks = (chunks) => {
  return chunks.map((chunk) => ({
    chunkId: chunk.id,
    clauseCategory: classifyClause(chunk.content),
  }));
};
