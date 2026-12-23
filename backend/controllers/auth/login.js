import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../../config/db.js';
import { loginSchema } from '../../schemas/userSchema.js';

/**
 * Authenticate an email/password user, update `last_login`,
 * and set an HttpOnly `aura_session` cookie (7 days if `rememberMe` is true).
 */
export const handleCustomLogin = async (req, res) => {
  try {
    const validation = loginSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: validation.error.issues.map((err) => err.message).join(', '),
      });
    }

    const { email, password, rememberMe } = validation.data;

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email or password',
      });
    }

    const user = result.rows[0];

    if (!user.password) {
      return res.status(400).json({
        success: false,
        error: 'This account was registered using Google. Please sign in with Google.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email or password',
      });
    }

    await pool.query('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE email = $1', [email]);

    const tokenDuration = rememberMe ? '7d' : '24h';
    const jwtToken = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: tokenDuration }
    );

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    };

    if (rememberMe) {
      cookieOptions.maxAge = 7 * 24 * 60 * 60 * 1000;
    }

    res.cookie('aura_session', jwtToken, cookieOptions);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      user: {
        id: user.id,
        googleId: user.google_id,
        name: user.name,
        email: user.email,
        picture: user.picture,
      },
    });
  } catch (err) {
    console.error('Login Error:', err);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
    });
  }
};
