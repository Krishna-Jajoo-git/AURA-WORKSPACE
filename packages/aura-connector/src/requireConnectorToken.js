import crypto from 'crypto';

const safeTokenEquals = (provided, expected) => {
  if (!provided || !expected) return false;
  const a = Buffer.from(String(provided), 'utf8');
  const b = Buffer.from(String(expected), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

/**
 * Express middleware that authenticates incoming requests from Aura Workspace
 * using `Authorization: Bearer <token>` and a constant-time token check.
 * `validateToken` receives the raw bearer token and returns `{ scopes }` or `null`.
 */
export const requireConnectorToken = (validateToken) => {
  if (typeof validateToken !== 'function') {
    throw new Error('requireConnectorToken requires a validateToken(token) function.');
  }

  return async (req, res, next) => {
    const authHeader = req.headers?.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    const token = match ? match[1].trim() : '';

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: missing connector bearer token.',
      });
    }

    try {
      const record = await validateToken(token);
      if (!record || (record.token && !safeTokenEquals(token, record.token))) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized: invalid or revoked connector token.',
        });
      }

      req.auraAuth = {
        scopes: Array.isArray(record.scopes) ? record.scopes : ['read'],
      };
      return next();
    } catch (err) {
      console.error('Connector auth error:', err);
      return res.status(500).json({
        success: false,
        error: 'Connector authentication failed.',
      });
    }
  };
};
