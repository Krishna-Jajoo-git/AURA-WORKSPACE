import pool from '../../config/db.js';

/**
 * List all projects owned by `req.user.id`, ordered by most recently updated.
 * Never returns `encrypted_token`—exposes only a safe `hasToken` boolean.
 */
export const getProjects = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT
         id,
         name,
         description,
         base_url,
         mcp_url,
         transport,
         capabilities,
         status,
         (encrypted_token IS NOT NULL) AS "hasToken",
         created_at,
         updated_at
       FROM projects
       WHERE user_id = $1
       ORDER BY updated_at DESC`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      projects: result.rows,
    });
  } catch (err) {
    console.error('Error fetching projects:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch projects',
    });
  }
};
