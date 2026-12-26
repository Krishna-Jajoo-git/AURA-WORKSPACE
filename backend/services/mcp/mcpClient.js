import { decryptSecret } from '../../utils/crypto.js';

/**
 * Send a Streamable HTTP JSON-RPC MCP request (`tools/list` or `tools/call`)
 * to a connected project's `mcp_url` using its AES-256-GCM decrypted token.
 */
export const callProjectMcp = async ({
  mcpUrl,
  encryptedToken,
  method,
  params = {},
  timeoutMs = 6000,
}) => {
  if (!mcpUrl || !/^https?:\/\//i.test(mcpUrl)) {
    throw new Error('Project MCP URL is missing or invalid.');
  }
  if (!encryptedToken) {
    throw new Error('Project is not connected (missing scoped token).');
  }

  const bearerToken = decryptSecret(encryptedToken);

  const response = await fetch(mcpUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: Date.now(),
      method,
      params,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || payload?.error) {
    const errMsg =
      payload?.error?.message ||
      payload?.error ||
      `MCP request failed with status ${response.status}`;
    const err = new Error(errMsg);
    err.status = response.status;
    throw err;
  }

  return payload?.result;
};
