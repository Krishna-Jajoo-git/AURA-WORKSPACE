import { requireConnectorToken } from './requireConnectorToken.js';
import { createApprovalHandler } from './createApprovalHandler.js';

const createDefaultTokenStore = () => {
  const tokens = new Map();
  return {
    save: (record) => tokens.set(record.token, record),
    find: (token) => tokens.get(token) || null,
    revoke: (token) => tokens.delete(token),
  };
};

/**
 * Create an Express router implementing `aura-connector`'s approval handshake
 * and Streamable HTTP MCP tool dispatcher (`tools/list`, `tools/call`).
 */
export const createMcpRouter = ({ router, isAdmin, tools = {}, tokenStore } = {}) => {
  if (!router || typeof router.post !== 'function') {
    throw new Error('createMcpRouter requires an Express router instance (e.g. express.Router()).');
  }
  const store = tokenStore || createDefaultTokenStore();

  const authMw = requireConnectorToken((token) => store.find(token));
  const approval = createApprovalHandler({
    saveToken: (record) => store.save(record),
  });

  const adminGuard = typeof isAdmin === 'function'
    ? isAdmin
    : (_req, res) => res.status(403).json({
        success: false,
        error: 'Connector isAdmin middleware is not configured.',
      });

  // 1. One-time onboarding & token lifecycle
  router.post('/approve', adminGuard, approval.approve);
  router.post('/exchange', approval.exchange);
  router.post('/revoke', authMw, async (req, res) => {
    const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
    await store.revoke(token);
    return res.status(200).json({ success: true, message: 'Connector token revoked.' });
  });

  // 2. Streamable HTTP MCP endpoint (`tools/list` and `tools/call`)
  router.post('/', authMw, async (req, res) => {
    const { id = null, method, params = {} } = req.body || {};

    if (method === 'tools/list') {
      const list = Object.entries(tools).map(([name, def]) => ({
        name,
        description: def.description || '',
        scope: def.scope === 'admin' ? 'admin' : 'read',
        inputSchema: def.inputSchema || { type: 'object', properties: {} },
      }));
      return res.status(200).json({ jsonrpc: '2.0', id, result: { tools: list } });
    }

    if (method === 'tools/call') {
      const toolName = params?.name;
      const tool = toolName ? tools[toolName] : null;
      if (!tool || typeof tool.handler !== 'function') {
        return res.status(404).json({
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Unknown tool: ${toolName}` },
        });
      }

      const requiredScope = tool.scope === 'admin' ? 'admin' : 'read';
      if (requiredScope === 'admin' && !req.auraAuth.scopes.includes('admin')) {
        return res.status(403).json({
          jsonrpc: '2.0',
          id,
          error: { code: -32003, message: 'Forbidden: admin scope required for this tool.' },
        });
      }

      try {
        const output = await tool.handler(params.arguments || {});
        return res.status(200).json({
          jsonrpc: '2.0',
          id,
          result: { content: output },
        });
      } catch (err) {
        console.error(`MCP tool error (${toolName}):`, err);
        return res.status(500).json({
          jsonrpc: '2.0',
          id,
          error: { code: -32000, message: err.message || 'Tool execution failed.' },
        });
      }
    }

    return res.status(400).json({
      jsonrpc: '2.0',
      id,
      error: { code: -32600, message: `Unsupported MCP method: ${method}` },
    });
  });

  return router;
};
