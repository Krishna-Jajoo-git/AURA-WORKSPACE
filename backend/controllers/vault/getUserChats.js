import pool from '../../config/db.js';
import { formatChat } from './vaultHelpers.js';

/**
 * Fetch all conversation threads belonging to `req.user.id`,
 * ordered with pinned chats first and most recently updated at the top.
 */
export const getUserChats = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT id, title, is_pinned, created_at, updated_at
       FROM vault_chats
       WHERE user_id = $1
       ORDER BY is_pinned DESC, updated_at DESC`,
      [userId]
    );

    const signedChats = result.rows.map((chat) => formatChat(chat, userId));
    return res.status(200).json({ success: true, chats: signedChats });
  } catch (err) {
    console.error('Error fetching user chats:', err);
    return res.status(500).json({ success: false, message: 'Error fetching chats' });
  }
};
