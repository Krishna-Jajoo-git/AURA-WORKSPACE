 import pool from '../../config/db.js';
import { createProjectSchema } from '../../schemas/projectSchema.js';

/**
 * Register a new project in the authenticated user's inventory (`projects`).
 * Returns the created project without exposing any encrypted credentials.
 */
export const createProject = async (req, res) => {
  try {
    const validation = createProjectSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: validation.error.issues.map((err) => err.message).join(', '),
      });
    }

    const userId = req.user.id;
    const { name, description, baseUrl, mcpUrl } = validation.data;

    const result = await pool.query(
      `INSERT INTO projects (user_id, name, description, base_url, mcp_url)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, description, base_url, mcp_url, transport, capabilities, status, created_at, updated_at`,
      [userId, name, description, baseUrl, mcpUrl || null]
    );

    return res.status(201).json({
      success: true,
      project: result.rows[0],
    });
  } catch (err) {
    console.error('Error creating project:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to create project',
    });
  }
};
