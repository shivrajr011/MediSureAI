import axios from 'axios';
import { config } from '../../config/config.js';

/**
 * Generate 768-dimensional deterministic hash embedding as high-quality local fallback.
 * Maps n-grams to unit-normalized vector coordinates.
 */
function generateLocalFeatureVector(text, dimensions = 768) {
  const vector = new Float32Array(dimensions);
  if (!text || typeof text !== 'string') return Array.from(vector);

  const clean = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const words = clean.split(/\s+/).filter(Boolean);

  // Unigram & Bigram hashing
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    let hash = 0;
    for (let c = 0; c < word.length; c++) {
      hash = (hash << 5) - hash + word.charCodeAt(c);
      hash |= 0;
    }
    const idx = Math.abs(hash) % dimensions;
    vector[idx] += 1.0;

    if (i < words.length - 1) {
      const bigram = `${word}_${words[i + 1]}`;
      let bHash = 0;
      for (let c = 0; c < bigram.length; c++) {
        bHash = (bHash << 5) - bHash + bigram.charCodeAt(c);
        bHash |= 0;
      }
      const bIdx = Math.abs(bHash) % dimensions;
      vector[bIdx] += 1.5;
    }
  }

  // Normalize to unit vector
  let norm = 0;
  for (let i = 0; i < dimensions; i++) {
    norm += vector[i] * vector[i];
  }
  norm = Math.sqrt(norm);
  if (norm > 0) {
    for (let i = 0; i < dimensions; i++) {
      vector[i] /= norm;
    }
  }

  return Array.from(vector);
}

let ollamaEmbedStatusLogged = false;

/**
 * Generate embedding vector using Ollama, OpenAI/Groq or local fallback, along with model metadata.
 */
export const generateEmbeddingWithMeta = async (text) => {
  if (!text || typeof text !== 'string') {
    return { embedding: generateLocalFeatureVector(''), model: 'local/empty' };
  }

  // 1. Try Ollama (primary embedding engine)
  try {
    // Try Ollama v0.1.30+ /api/embed endpoint first
    try {
      const embedRes = await axios.post(
        `${config.ollama.baseUrl}/api/embed`,
        {
          model: config.ollama.embedModel,
          input: text,
        },
        { timeout: 20000 }
      );
      if (embedRes.data?.embeddings?.[0]) {
        if (!ollamaEmbedStatusLogged) {
          console.log(`[Ollama Embeddings] Connected successfully using "${config.ollama.embedModel}" via /api/embed`);
          ollamaEmbedStatusLogged = true;
        }
        return {
          embedding: embedRes.data.embeddings[0],
          model: `ollama/${config.ollama.embedModel}`,
        };
      }
    } catch (endpointErr) {
      // If /api/embed is 404 or unsupported, fall back to /api/embeddings
    }

    const response = await axios.post(
      `${config.ollama.baseUrl}/api/embeddings`,
      {
        model: config.ollama.embedModel,
        prompt: text,
      },
      { timeout: 20000 }
    );
    if (response.data && response.data.embedding) {
      if (!ollamaEmbedStatusLogged) {
        console.log(`[Ollama Embeddings] Connected successfully using "${config.ollama.embedModel}" via /api/embeddings`);
        ollamaEmbedStatusLogged = true;
      }
      return {
        embedding: response.data.embedding,
        model: `ollama/${config.ollama.embedModel}`,
      };
    }
  } catch (err) {
    if (!ollamaEmbedStatusLogged) {
      console.warn(`[Ollama Embeddings] Ollama not responding at ${config.ollama.baseUrl} (${err.message}). Ensure "ollama run ${config.ollama.embedModel}" is active.`);
      ollamaEmbedStatusLogged = true;
    }
  }

  // 2. Try OpenAI embedding if key is provided
  if (config.groq.apiKey && config.groq.apiKey.startsWith('sk-')) {
    try {
      const response = await axios.post(
        'https://api.openai.com/v1/embeddings',
        {
          model: 'text-embedding-3-small',
          input: text,
        },
        {
          headers: { Authorization: `Bearer ${config.groq.apiKey}` },
          timeout: 8000,
        }
      );
      if (response.data?.data?.[0]?.embedding) {
        return {
          embedding: response.data.data[0].embedding,
          model: 'openai/text-embedding-3-small',
        };
      }
    } catch (e) {
      // Fallback
    }
  }

  // 3. High quality local vector embedding fallback
  return {
    embedding: generateLocalFeatureVector(text, 768),
    model: 'local/feature-hash-768d',
  };
};

/**
 * Generate embedding vector (backward-compatible function returning array directly)
 */
export const generateEmbedding = async (text) => {
  const result = await generateEmbeddingWithMeta(text);
  return result.embedding;
};

/**
 * Calculate cosine similarity between two numeric vectors.
 */
export const cosineSimilarity = (vecA, vecB) => {
  if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0) return 0;
  const len = Math.min(vecA.length, vecB.length);
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < len; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;
  return dotProduct / denominator;
};
