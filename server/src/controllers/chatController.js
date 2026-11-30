import { processAgentQuery } from '../services/ai/agentOrchestrator.js';

export const askQuestion = async (req, res) => {
  try {
    const { question, sessionId } = req.body;
    if (!question || !question.trim()) {
      return res.status(400).json({ message: 'Question cannot be empty' });
    }

    const result = await processAgentQuery({
      query: question,
      sessionId,
      patientUserId: req.user?._id,
      includeSteps: false,
    });

    return res.status(200).json({
      question,
      answer: result.answer,
      confidence: result.confidence,
      sources: result.sources || [],
    });
  } catch (err) {
    console.error('Chat ask error:', err);
    return res.status(500).json({ message: err.message });
  }
};
