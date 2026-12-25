import { analyzeSnippets } from '../../services/ai/analyzeSnippets.js';

/**
 * Analyze a code block and optional stack trace, returning a summary and tags.
 */
export const analyzeCode = async (req, res) => {
  try {
    const { codeBlock, stackTrace = '' } = req.body;
    const analysis = await analyzeSnippets(codeBlock, stackTrace);
    return res.status(200).json({ success: true, analysis });
  } catch (err) {
    console.error('Error in analyzeCode:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to analyze code' });
  }
};
