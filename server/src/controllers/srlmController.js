import { processSRLMQuery } from '../services/ai/srlmOrchestrator.js';

export const handleSRLMQuery = async (req, res) => {
  try {
    const { query, sessionId } = req.body;
    if (!query) return res.status(400).json({ message: 'Query is required' });

    const result = await processSRLMQuery({
      query,
      sessionId,
      filter: { user: req.user?._id },
      includeSteps: false,
    });

    return res.status(200).json(result);
  } catch (err) {
    console.error('SRLM controller error:', err);
    return res.status(500).json({ message: err.message });
  }
};

export const handleSRLMDebugQuery = async (req, res) => {
  try {
    const { query, sessionId } = req.body;
    if (!query) return res.status(400).json({ message: 'Query is required' });

    const result = await processSRLMQuery({
      query,
      sessionId,
      filter: { user: req.user?._id },
      includeSteps: true,
    });

    return res.status(200).json(result);
  } catch (err) {
    console.error('SRLM debug error:', err);
    return res.status(500).json({ message: err.message });
  }
};
