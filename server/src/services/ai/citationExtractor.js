/**
 * Extracts and formats citation references from retrieved chunks.
 */
export const extractCitations = (chunks) => {
  if (!chunks || chunks.length === 0) return [];

  return chunks.map((chunk, idx) => {
    const docId = chunk.documentId || `DOC-${idx + 1}`;
    const chunkIdx = chunk.chunkIndex !== undefined ? chunk.chunkIndex : idx;
    const clauseType = chunk.clauseCategory || 'POLICY_CLAUSE';
    const textSnippet = (chunk.content || '').substring(0, 180).replace(/\s+/g, ' ').trim();

    return {
      id: `CIT-${idx + 1}`,
      reference: `[Doc: ${chunk.fileName || docId}, Section: Chunk-${chunkIdx}]`,
      documentId: docId,
      fileName: chunk.fileName || 'Policy Document',
      documentType: chunk.documentType || 'INSURANCE_POLICY',
      clauseType,
      snippet: textSnippet + '...',
      relevanceScore: chunk.finalScore || chunk.similarityScore || 0.8,
    };
  });
};
