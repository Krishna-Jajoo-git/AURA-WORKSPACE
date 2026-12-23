import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import pool from '../../config/db.js';
import { googleUserSchema } from '../../schemas/userSchema.js';

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/**
 * Authenticate or register a user via Google OAuth 2.0 ID token
 * and issue an HttpOnly `aura_session` JWT cookie.
 */
export const handleGoogleLogin = async (req, res) => {
  try {
    const { credential, nickname } = req.body;

    // Honeypot intercept for automated bots
    if (nickname) {
      return res.status(200).json({
        success: true,
        message: 'Authenticated Successfully',
      });
    }

    if (!credential) {
      return res.status(400).json({
        success: false,
        error: 'Missing credential',
      });
    }

    const token = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = token.getPayload();

    const userData = googleUserSchema.safeParse({
      googleId: payload['sub'],
      name: payload['name'],
      email: payload['email'],
      picture: payload['picture'],
    });

    if (!userData.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user data',
        error: userData.error.issues.map((err) => err.message).join(','),
      });
    }

    const { googleId, name, email, picture } = userData.data;

    // RETURNING id is essential for signing session & chat tokens
    const upsertUserQuery = `
      INSERT INTO users (google_id, name, email, picture, last_login)
      VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
      ON CONFLICT (email)
      DO UPDATE SET
        google_id = COALESCE(users.google_id, EXCLUDED.google_id),
        name = EXCLUDED.name,
        picture = EXCLUDED.picture,
        last_login = CURRENT_TIMESTAMP
      RETURNING id, google_id, name, email, picture
    `;

    const result = await pool.query(upsertUserQuery, [googleId, name, email, picture]);
    const user = result.rows[0];

    const jwtToken = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.cookie('aura_session', jwtToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: 'Authenticated Successfully',
      user: {
        id: user.id,
        googleId: user.google_id,
        name: user.name,
        email: user.email,
        picture: user.picture,
      },
    });
  } catch (err) {
    console.error('Google Login Error:', err);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
    });
  }
};
