import { processAgentQuery } from '../services/ai/agentOrchestrator.js';

export const handleQuery = async (req, res) => {
  try {
    const { query, sessionId, patientUserId } = req.body;
    if (!query) return res.status(400).json({ message: 'Query is required' });

    const result = await processAgentQuery({
      query,
      sessionId,
      patientUserId: patientUserId || req.user?._id,
      includeSteps: false,
    });

    return res.status(200).json(result);
  } catch (err) {
    console.error('Query controller error:', err);
    return res.status(500).json({ message: err.message });
  }
};

export const handleDebugQuery = async (req, res) => {
  try {
    const { query, sessionId, patientUserId } = req.body;
    if (!query) return res.status(400).json({ message: 'Query is required' });

    const result = await processAgentQuery({
      query,
      sessionId,
      patientUserId: patientUserId || req.user?._id,
      includeSteps: true,
    });

    return res.status(200).json(result);
  } catch (err) {
    console.error('Query debug error:', err);
    return res.status(500).json({ message: err.message });
  }
};
