import pool from '../../config/db.js';
import { verifySignedChatToken } from '../../utils/tokenSignature.js';

/**
 * Fetch all messages for a signed `chatId` token after verifying
 * HMAC signature and strict `user_id` ownership.
 */
export const getChatMessages = async (req, res) => {
  try {
    const userId = req.user.id;
    const { chatId: chatToken } = req.params;

    const chatId = verifySignedChatToken(chatToken, userId);
    if (!chatId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Invalid or altered chat token.',
      });
    }

    const chatCheck = await pool.query(
      `SELECT id FROM vault_chats WHERE id = $1 AND user_id = $2`,
      [chatId, userId]
    );

    if (chatCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    const result = await pool.query(
      `SELECT id, chat_id, role, text, model_tier AS "modelTier", is_failover AS "isFailOver", attachments, created_at
       FROM vault_messages
       WHERE chat_id = $1
       ORDER BY created_at ASC`,
      [chatId]
    );

    return res.status(200).json({ success: true, messages: result.rows });
  } catch (err) {
    console.error('Error fetching chat messages:', err);
    return res.status(500).json({ success: false, message: 'Error fetching messages' });
  }
};
