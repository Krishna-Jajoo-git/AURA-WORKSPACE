import pool from '../../config/db.js';
import { createSignedChatToken } from '../../utils/tokenSignature.js';

/**
 * Full-text search across the logged-in user's `vault_messages` and `vault_chats` titles.
 */
export const searchVaultMessages = async (req, res) => {
  try {
    const userId = req.user.id;
    const q = (req.query.q || '').trim();

    if (!q) {
      return res.status(200).json({ success: true, results: [] });
    }

    const likePattern = `%${q}%`;
    const result = await pool.query(
      `SELECT
         c.id AS chat_id,
         c.title,
         m.id AS message_id,
         m.role,
         LEFT(m.text, 160) AS snippet,
         m.created_at
       FROM vault_messages m
       JOIN vault_chats c ON m.chat_id = c.id
       WHERE c.user_id = $1
         AND (
           to_tsvector('english', m.text) @@ plainto_tsquery('english', $2)
           OR m.text ILIKE $3
           OR c.title ILIKE $3
         )
       ORDER BY m.created_at DESC
       LIMIT 25`,
      [userId, q, likePattern]
    );

    const results = result.rows.map((row) => ({
      ...row,
      token: createSignedChatToken(row.chat_id, userId),
    }));

    return res.status(200).json({ success: true, results });
  } catch (err) {
    console.error('Error searching vault messages:', err);
    return res.status(500).json({ success: false, message: 'Failed to search messages' });
  }
};
