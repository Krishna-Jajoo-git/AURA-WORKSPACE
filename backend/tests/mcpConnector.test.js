import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import { createMcpRouter, healthCheckTool } from '../../packages/aura-connector/src/index.js';
import { encryptSecret } from '../utils/crypto.js';
import { callProjectMcp } from '../services/mcp/mcpClient.js';

test('aura-connector full handshake: approve -> exchange -> tools/list -> health_check -> scope block', async () => {
  const prevKey = process.env.ENCRYPTION_KEY;
  process.env.ENCRYPTION_KEY = 'mcp-integration-test-key';

  const app = express();
  app.use(express.json());

  const requireTestAdmin = (req, res, next) => {
    if (req.headers['x-test-admin'] !== 'true') {
      return res.status(403).json({ success: false, error: 'Admin only' });
    }
    return next();
  };

  app.use(
    '/aura-mcp',
    createMcpRouter({
      router: express.Router(),
      isAdmin: requireTestAdmin,
      tools: {
        health_check: healthCheckTool,
        ban_user: {
          description: 'Admin-only test action',
          scope: 'admin',
          handler: async () => ({ banned: true }),
        },
      },
    })
  );

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const mcpUrl = `http://127.0.0.1:${port}/aura-mcp`;

  try {
    // 1. Non-admin cannot approve
    const denied = await fetch(`${mcpUrl}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(denied.status, 403);

    // 2. Admin approves and gets one-time code
    const approved = await fetch(`${mcpUrl}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-test-admin': 'true' },
      body: JSON.stringify({ scopes: ['read'] }),
    });
    const approveData = await approved.json();
    assert.equal(approved.status, 200);
    assert.equal(approveData.success, true);
    assert.ok(approveData.code);

    // 3. Exchange code for scoped token
    const exchanged = await fetch(`${mcpUrl}/exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: approveData.code }),
    });
    const exchangeData = await exchanged.json();
    assert.equal(exchanged.status, 200);
    assert.ok(exchangeData.token.startsWith('aura_tok_'));

    // 4. Replay of same code must fail
    const replay = await fetch(`${mcpUrl}/exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: approveData.code }),
    });
    assert.equal(replay.status, 400);

    // 5. Encrypt token and call MCP tools via Aura's callProjectMcp
    const encryptedToken = encryptSecret(exchangeData.token);

    const listRes = await callProjectMcp({ mcpUrl, encryptedToken, method: 'tools/list' });
    assert.equal(listRes.tools.length, 2);

    const healthRes = await callProjectMcp({
      mcpUrl,
      encryptedToken,
      method: 'tools/call',
      params: { name: 'health_check', arguments: {} },
    });
    assert.equal(healthRes.content.status, 'ok');

    // 6. Read-only token must be blocked from calling admin tool
    await assert.rejects(
      () =>
        callProjectMcp({
          mcpUrl,
          encryptedToken,
          method: 'tools/call',
          params: { name: 'ban_user', arguments: {} },
        }),
      (err) => err.status === 403
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
    if (prevKey !== undefined) {
      process.env.ENCRYPTION_KEY = prevKey;
    } else {
      delete process.env.ENCRYPTION_KEY;
    }
  }
});
