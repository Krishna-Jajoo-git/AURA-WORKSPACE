import pool from '../../config/db.js';

/**
 * Fetch the currently authenticated user's public profile from PostgreSQL.
 * Expects `req.user.id` populated by the `requireAuth` middleware.
 */
export const getMe = async (req, res) => {
  try {
    const query = 'SELECT id, google_id, name, email, picture FROM users WHERE id = $1';
    const result = await pool.query(query, [req.user.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      user: result.rows[0],
    });
  } catch (err) {
    console.error('GetMe Error:', err);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
    });
  }
};
