import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { config } from './src/config/config.js';
import { connectDB } from './src/config/db.js';

// Route imports
import authRoutes from './src/routes/authRoutes.js';
import doctorRoutes from './src/routes/doctorRoutes.js';
import patientRoutes from './src/routes/patientRoutes.js';
import documentRoutes from './src/routes/documentRoutes.js';
import srlmRoutes from './src/routes/srlmRoutes.js';
import queryRoutes from './src/routes/queryRoutes.js';
import searchRoutes from './src/routes/searchRoutes.js';
import chatRoutes from './src/routes/chatRoutes.js';

import { notFound, errorHandler } from './src/middleware/errorHandler.js';

const app = express();

// Connect Database
connectDB();

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(morgan('dev'));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health Check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'MediSure AI MERN Backend',
    version: '1.0.0',
    hybridLLM: {
      cloudLLMConfigured: !!config.groq.apiKey,
      model: config.groq.model,
      baseUrl: config.groq.baseUrl,
      ollamaConfigured: !!config.ollama.baseUrl,
    }
  });
});

// Mount Routes
app.use('/auth', authRoutes);
app.use('/api/doctor', doctorRoutes);
app.use('/api/patient', patientRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/srlm', srlmRoutes);
app.use('/api/query', queryRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/chat', chatRoutes);

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

const PORT = config.port || 5000;
app.listen(PORT, () => {
  console.log(`🚀 MediSure AI MERN Server running in ${config.nodeEnv} mode on port ${PORT}`);
  console.log(`📡 Healthcheck available at: http://localhost:${PORT}/api/health`);
});

export default app;
