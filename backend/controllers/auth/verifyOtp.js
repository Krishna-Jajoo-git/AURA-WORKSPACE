import jwt from 'jsonwebtoken';
import pool from '../../config/db.js';
import { getOTP, deleteOTP } from '../../utils/otpStore.js';

/**
 * Verify the signup OTP, insert the new user into PostgreSQL,
 * and issue an HttpOnly `aura_session` JWT cookie.
 */
export const handleVerifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!otp || !email) {
      return res.status(400).json({
        success: false,
        error: 'Missing OTP or email',
      });
    }

    const cacheData = getOTP(email);

    if (!cacheData) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired OTP session',
      });
    }

    if (cacheData.otp !== otp) {
      return res.status(400).json({
        success: false,
        error: 'Invalid OTP',
      });
    }

    const insertQuery = `
      INSERT INTO users (name, email, password, last_login)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      RETURNING id, google_id, name, email, picture;
    `;

    const result = await pool.query(insertQuery, [cacheData.name, email, cacheData.password]);
    const user = result.rows[0];

    deleteOTP(email);

    const jwtToken = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.cookie('aura_session', jwtToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.status(201).json({
      success: true,
      message: 'OTP verified successfully',
      user: {
        id: user.id,
        googleId: user.google_id,
        name: user.name,
        email: user.email,
        picture: user.picture,
      },
    });
  } catch (err) {
    console.error('Verify OTP Error:', err);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
    });
  }
};
