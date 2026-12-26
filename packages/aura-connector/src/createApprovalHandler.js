import crypto from 'crypto';

/**
 * Create a two-step, one-time approval and token-exchange handler for `aura-connector`:
 * 1. `approve`: Called by the project's authenticated admin to mint a 5-minute single-use code.
 * 2. `exchange`: Called by Aura Workspace to swap that code for a scoped, revocable bearer token.
 */
export const createApprovalHandler = ({ saveToken, codeTtlMs = 5 * 60 * 1000 } = {}) => {
  if (typeof saveToken !== 'function') {
    throw new Error('createApprovalHandler requires a saveToken(record) function.');
  }

  const pendingCodes = new Map();

  const approve = (req, res) => {
    const requestedScopes = Array.isArray(req.body?.scopes) && req.body.scopes.length > 0
      ? req.body.scopes.filter((s) => s === 'read' || s === 'admin')
      : ['read'];

    const scopes = requestedScopes.length > 0 ? requestedScopes : ['read'];
    const code = crypto.randomBytes(24).toString('hex');

    pendingCodes.set(code, {
      scopes,
      expiresAt: Date.now() + codeTtlMs,
    });

    return res.status(200).json({
      success: true,
      code,
      scopes,
      expiresInSeconds: Math.floor(codeTtlMs / 1000),
    });
  };

  const exchange = async (req, res) => {
    const { code } = req.body || {};
    if (!code || typeof code !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Missing connection code.',
      });
    }

    const entry = pendingCodes.get(code);
    // Delete immediately so each code is strictly single-use
    pendingCodes.delete(code);

    if (!entry || Date.now() > entry.expiresAt) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired connection code.',
      });
    }

    const token = `aura_tok_${crypto.randomBytes(32).toString('hex')}`;
    await saveToken({
      token,
      scopes: entry.scopes,
      createdAt: new Date().toISOString(),
    });

    return res.status(200).json({
      success: true,
      token,
      scopes: entry.scopes,
    });
  };

  return { approve, exchange };
};
