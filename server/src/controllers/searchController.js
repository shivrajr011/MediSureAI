import { vectorStoreService } from '../services/ai/vectorStoreService.js';
import { DocumentChunk } from '../models/DocumentChunk.js';
import { generateEmbedding } from '../services/ai/embeddingService.js';

export const semanticSearch = async (req, res) => {
  try {
    const { query, documentId, topK = 8 } = req.body;
    if (!query) return res.status(400).json({ message: 'Query is required' });

    const filter = { user: req.user?._id };
    if (documentId) filter.documentId = documentId;

    const results = await vectorStoreService.similaritySearch(query, topK, filter);

    return res.status(200).json({
      query,
      results: results.map((r) => ({
        id: r.id,
        documentId: r.documentId,
        fileName: r.fileName,
        content: r.content,
        similarityScore: r.similarityScore,
        metadata: r.metadata,
      })),
      totalMatches: results.length,
    });
  } catch (err) {
    console.error('Semantic search error:', err);
    return res.status(500).json({ message: err.message });
  }
};

export const generateEmbeddings = async (req, res) => {
  try {
    const { documentId, regenerate = false } = req.body;
    if (!documentId) return res.status(400).json({ message: 'documentId is required' });

    const filter = { documentId };
    if (!regenerate) {
      filter.embeddingStatus = { $ne: 'GENERATED' };
    }

    const chunks = await DocumentChunk.find(filter);
    let updatedCount = 0;

    for (const chunk of chunks) {
      try {
        const vector = await generateEmbedding(chunk.content);
        chunk.embedding = vector;
        chunk.embeddingStatus = 'GENERATED';
        chunk.embeddingGeneratedAt = new Date();
        await chunk.save();
        updatedCount++;
      } catch (e) {
        chunk.embeddingStatus = 'FAILED';
        await chunk.save();
      }
    }

    return res.status(200).json({
      success: true,
      documentId,
      updatedChunks: updatedCount,
      message: 'Embedding generation completed successfully',
    });
  } catch (err) {
    console.error('Generate embeddings error:', err);
    return res.status(500).json({ message: err.message });
  }
};

export const indexStats = async (req, res) => {
  try {
    const totalVectors = await vectorStoreService.getIndexSize();
    return res.status(200).json({
      totalVectors,
      status: 'active',
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const clearIndex = async (req, res) => {
  try {
    await vectorStoreService.clearIndex();
    return res.status(200).json({ message: 'Vector index cleared successfully' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};
