import pool from '../../config/db.js';
import { encryptSecret } from '../../utils/crypto.js';
import { callProjectMcp } from '../../services/mcp/mcpClient.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const READ_ONLY_TOOLS = new Set([
  'health_check',
  'get_schema',
  'run_readonly_query',
  'get_recent_errors',
  'get_api_metrics',
  'get_api_limits',
  'list_users',
]);

/**
 * Complete the one-time `aura-connector` approval handshake for a project:
 * exchange `code` for a scoped token, encrypt it with AES-256-GCM,
 * discover MCP tools via `tools/list`, and update `projects`.
 */
export const connectProject = async (req, res) => {
  try {
    const userId = req.user.id;
    const { projectId } = req.params;
    const { code, mcpUrl: bodyMcpUrl } = req.body || {};

    if (!projectId || !UUID_REGEX.test(projectId)) {
      return res.status(400).json({ success: false, error: 'Invalid project ID' });
    }
    if (!code || typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({ success: false, error: 'Connection code is required' });
    }

    const existing = await pool.query(
      `SELECT id, base_url, mcp_url FROM projects WHERE id = $1 AND user_id = $2`,
      [projectId, userId]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    const project = existing.rows[0];
    const resolvedMcpUrl = (
      bodyMcpUrl ||
      project.mcp_url ||
      `${project.base_url.replace(/\/+$/, '')}/aura-mcp`
    ).replace(/\/+$/, '');

    if (!/^https?:\/\//i.test(resolvedMcpUrl)) {
      return res.status(400).json({ success: false, error: 'Invalid MCP URL' });
    }

    // 1. Exchange one-time code for scoped token
    const exchangeRes = await fetch(`${resolvedMcpUrl}/exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: code.trim() }),
      signal: AbortSignal.timeout(6000),
    });

    const exchangeData = await exchangeRes.json().catch(() => null);
    if (!exchangeRes.ok || !exchangeData?.success || !exchangeData?.token) {
      return res.status(400).json({
        success: false,
        error: exchangeData?.error || 'Failed to exchange connection code with project.',
      });
    }

    // 2. Encrypt scoped token at rest
    const encryptedToken = encryptSecret(exchangeData.token);

    // 3. Discover tools and classify scope on Aura's side
    const listResult = await callProjectMcp({
      mcpUrl: resolvedMcpUrl,
      encryptedToken,
      method: 'tools/list',
    });

    const discoveredTools = Array.isArray(listResult?.tools)
      ? listResult.tools.map((t) => ({
          name: t.name,
          description: t.description || '',
          classification: READ_ONLY_TOOLS.has(t.name) ? 'read' : 'admin',
        }))
      : [];

    // 4. Persist connection state without ever returning encrypted_token
    const updated = await pool.query(
      `UPDATE projects
       SET mcp_url = $1,
           encrypted_token = $2,
           capabilities = $3,
           status = 'connected',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4 AND user_id = $5
       RETURNING id, name, description, base_url, mcp_url, transport, capabilities, status,
                 (encrypted_token IS NOT NULL) AS "hasToken", created_at, updated_at`,
      [resolvedMcpUrl, encryptedToken, JSON.stringify(discoveredTools), projectId, userId]
    );

    return res.status(200).json({
      success: true,
      project: updated.rows[0],
    });
  } catch (err) {
    console.error('Error connecting project:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to connect project',
    });
  }
};
