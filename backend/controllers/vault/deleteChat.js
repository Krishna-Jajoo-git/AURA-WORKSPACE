import pool from '../../config/db.js';
import { verifySignedChatToken } from '../../utils/tokenSignature.js';

/**
 * Delete a `vault_chats` thread (and cascade-delete its messages)
 * after verifying the signed token and `user_id` ownership.
 */
export const deleteChat = async (req, res) => {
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

    const result = await pool.query(
      `DELETE FROM vault_chats WHERE id = $1 AND user_id = $2 RETURNING id`,
      [chatId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    return res.status(200).json({ success: true, message: 'Chat deleted successfully' });
  } catch (err) {
    console.error('Error deleting chat:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete chat' });
  }
};
