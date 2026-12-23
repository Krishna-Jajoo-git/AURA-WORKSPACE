import pool from '../../config/db.js';
import { verifySignedChatToken } from '../../utils/tokenSignature.js';

/**
 * Manually rename a `vault_chats` thread after verifying signed token & ownership.
 */
export const updateChatTitle = async (req, res) => {
  try {
    const userId = req.user.id;
    const { chatId: chatToken } = req.params;
    const { title } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Title cannot be empty' });
    }

    const chatId = verifySignedChatToken(chatToken, userId);
    if (!chatId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Invalid or altered chat token.',
      });
    }

    const cleanTitle = title.trim().replace(/\s+/g, ' ').slice(0, 40);
    const result = await pool.query(
      `UPDATE vault_chats
       SET title = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND user_id = $3
       RETURNING id, title`,
      [cleanTitle, chatId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    return res.status(200).json({ success: true, title: result.rows[0].title });
  } catch (err) {
    console.error('Error renaming chat:', err);
    return res.status(500).json({ success: false, message: 'Failed to rename chat' });
  }
};
