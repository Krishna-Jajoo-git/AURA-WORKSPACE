import pool from '../../config/db.js';
import { formatChat } from './vaultHelpers.js';

/**
 * Create a new empty `vault_chats` thread for `req.user.id`
 * and return it with a signed chat token.
 */
export const createNewChat = async (req, res) => {
  try {
    const userId = req.user.id;
    const { title = 'New Conversation' } = req.body;

    const result = await pool.query(
      `INSERT INTO vault_chats (user_id, title)
       VALUES ($1, $2)
       RETURNING id, title, is_pinned, created_at, updated_at`,
      [userId, title]
    );

    const newChat = formatChat(result.rows[0], userId);
    return res.status(201).json({ success: true, chat: newChat });
  } catch (err) {
    console.error('Error creating new chat:', err);
    return res.status(500).json({ success: false, message: 'Error creating new chat' });
  }
};
