import { generateAuraResponse } from '../../services/ai/generateAuraResponse.js';

/**
 * Generate a direct stateless AI response without persisting to `vault_chats`.
 */
export const generateResponse = async (req, res) => {
  try {
    const { prompt, mode = 'mini', attachments = [] } = req.body;
    const aiResponse = await generateAuraResponse(prompt, mode, attachments);
    return res.status(200).json({ success: true, response: aiResponse });
  } catch (err) {
    console.error('Error in generateResponse:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to generate response' });
  }
};
