import dotenv from 'dotenv';
dotenv.config();

const rawApiKey = (
  process.env.GROQ_API_KEY ||
  process.env.OPENAI_API_KEY ||
  process.env.OPENROUTER_API_KEY ||
  process.env.GEMINI_API_KEY ||
  ''
).trim();

// Auto-detect provider defaults based on key format
let defaultBaseUrl = 'https://api.groq.com/openai/v1';
let defaultModel = 'llama-3.3-70b-versatile';

if (process.env.GROQ_API_BASE_URL) {
  defaultBaseUrl = process.env.GROQ_API_BASE_URL;
} else if (process.env.OPENROUTER_API_KEY || rawApiKey.startsWith('sk-or-')) {
  defaultBaseUrl = 'https://openrouter.ai/api/v1';
  defaultModel = 'meta-llama/llama-3.3-70b-instruct';
} else if (process.env.GEMINI_API_KEY || rawApiKey.startsWith('AIzaSy')) {
  defaultBaseUrl = 'https://generativelanguage.googleapis.com/v1beta/openai/';
  defaultModel = 'gemini-1.5-flash';
} else if (rawApiKey.startsWith('sk-') && !rawApiKey.startsWith('sk-or-') && !rawApiKey.startsWith('gsk_')) {
  defaultBaseUrl = 'https://api.openai.com/v1';
  defaultModel = 'gpt-4o-mini';
} else if (rawApiKey.startsWith('gsk_')) {
  defaultBaseUrl = 'https://api.groq.com/openai/v1';
  defaultModel = 'llama-3.3-70b-versatile';
}

if (process.env.GROQ_MODEL) {
  defaultModel = process.env.GROQ_MODEL;
}

export const config = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/medisure_mern',
  
  jwt: {
    secret: process.env.JWT_SECRET || 'super_secret_medisure_jwt_key_2026_change_in_production',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
    refreshExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d',
  },
  
  groq: {
    apiKey: rawApiKey,
    formularyApiKey: process.env.GROQ_FORMULARY_API_KEY || rawApiKey,
    baseUrl: defaultBaseUrl,
    model: defaultModel,
  },
  
  ollama: {
    baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    chatModel: process.env.OLLAMA_CHAT_MODEL || 'llama3.2:1b',
    embedModel: process.env.OLLAMA_EMBED_MODEL || 'nomic-embed-text',
  },
  
  uploadDir: process.env.UPLOAD_DIR || './uploads',
  
  srlm: {
    reasoningPaths: parseInt(process.env.SRLM_REASONING_PATHS || '2', 10),
    temperature: parseFloat(process.env.SRLM_TEMPERATURE || '0.7'),
    defaultTopK: parseInt(process.env.SRLM_DEFAULT_TOP_K || '8', 10),
    retryTopK: parseInt(process.env.SRLM_RETRY_TOP_K || '14', 10),
    minConfidence: 6.0,
    contradictionHardReject: 0.8,
  }
};
