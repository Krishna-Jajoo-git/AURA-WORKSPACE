import pool from '../../config/db.js';
import { verifySignedChatToken } from '../../utils/tokenSignature.js';

/**
 * Toggle the `is_pinned` flag on a `vault_chats` thread.
 */
export const togglePinChat = async (req, res) => {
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
      `UPDATE vault_chats
       SET is_pinned = NOT is_pinned, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2
       RETURNING id, is_pinned`,
      [chatId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    return res.status(200).json({ success: true, isPinned: result.rows[0].is_pinned });
  } catch (err) {
    console.error('Error toggling pin:', err);
    return res.status(500).json({ success: false, message: 'Failed to update pin' });
  }
};
