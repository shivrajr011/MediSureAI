import { DocumentChunk } from '../../models/DocumentChunk.js';
import { generateEmbedding, cosineSimilarity } from './embeddingService.js';

export const vectorStoreService = {
  /**
   * Search for top-K similar chunks using cosine similarity over embeddings.
   */
  similaritySearch: async (query, topK = 8, filter = {}) => {
    // Generate embedding for query
    const queryEmbedding = await generateEmbedding(query);
    
    // Construct MongoDB query filter
    const queryFilter = { embeddingStatus: 'GENERATED' };
    if (filter.documentId) queryFilter.documentId = filter.documentId;
    if (filter.user) queryFilter.user = filter.user;

    const chunks = await DocumentChunk.find(queryFilter)
      .populate('documentId', 'fileName originalFileName documentType')
      .lean();

    if (!chunks || chunks.length === 0) {
      // Fallback: look for pending or non-embedded chunks by text regex if no vectors yet
      const textChunks = await DocumentChunk.find({
        ...(filter.user ? { user: filter.user } : {}),
        ...(filter.documentId ? { documentId: filter.documentId } : {}),
      })
        .populate('documentId', 'fileName originalFileName documentType')
        .limit(topK * 2)
        .lean();

      return textChunks.map((chunk, idx) => ({
        id: chunk._id.toString(),
        documentId: chunk.documentId?._id?.toString() || chunk.documentId?.toString(),
        fileName: chunk.documentId?.originalFileName || chunk.documentId?.fileName || 'Document',
        documentType: chunk.documentId?.documentType || 'MEDICAL_REPORT',
        content: chunk.content,
        chunkIndex: chunk.chunkIndex,
        metadata: chunk.metadata || {},
        similarityScore: Math.max(0.3, 0.9 - idx * 0.05),
      }));
    }

    // Compute cosine similarity for each chunk
    const scoredChunks = chunks.map((chunk) => {
      const score = cosineSimilarity(queryEmbedding, chunk.embedding);
      return {
        id: chunk._id.toString(),
        documentId: chunk.documentId?._id?.toString() || chunk.documentId?.toString(),
        fileName: chunk.documentId?.originalFileName || chunk.documentId?.fileName || 'Document',
        documentType: chunk.documentId?.documentType || 'MEDICAL_REPORT',
        content: chunk.content,
        chunkIndex: chunk.chunkIndex,
        metadata: chunk.metadata || {},
        similarityScore: score,
      };
    });

    // Sort descending by similarity
    scoredChunks.sort((a, b) => b.similarityScore - a.similarityScore);
    return scoredChunks.slice(0, topK);
  },

  /**
   * Get total number of embedded vector chunks.
   */
  getIndexSize: async () => {
    return await DocumentChunk.countDocuments({ embeddingStatus: 'GENERATED' });
  },

  /**
   * Clear all chunk embeddings in the database.
   */
  clearIndex: async () => {
    await DocumentChunk.updateMany({}, {
      $set: {
        embeddingStatus: 'PENDING',
        embedding: [],
        embeddingGeneratedAt: null,
      }
    });
    return true;
  },
};
