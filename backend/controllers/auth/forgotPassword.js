import crypto from 'crypto';
import pool from '../../config/db.js';
import { getOTP, storeOTP, deleteOTP } from '../../utils/otpStore.js';
import { sendEmail } from '../../utils/sendEmail.js';

/**
 * Look up the user by email, enforce a 2-minute OTP cooldown,
 * store a 10-minute reset OTP, and email it via SMTP.
 */
export const handleForgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Missing email',
      });
    }

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'User not found',
      });
    }
    const user = result.rows[0];
    const cachedData = getOTP(email);

    if (cachedData) {
      const COOLDOWN_MS = 2 * 60 * 1000;
      const timePassed = Date.now() - cachedData.createdAt;
      if (timePassed < COOLDOWN_MS) {
        const secondsRemaining = Math.ceil((COOLDOWN_MS - timePassed) / 1000);
        return res.status(429).json({
          success: false,
          error: `Please wait ${secondsRemaining} seconds before requesting a new OTP.`,
        });
      }
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    storeOTP(email, { name: user.name, otp }, 10 * 60 * 1000);

    const { success: emailSent, error: emailError } = await sendEmail({
      to: email,
      subject: 'Reset Your Aura Workspace Password',
      html: `
        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #e4e4e7; border-radius: 8px; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #18181b;">Password Reset Request</h2>
          <p style="color: #52525b;">Hi ${user.name}, your verification code to reset your password is:</p>
          <h1 style="background: #f4f4f5; padding: 12px; text-align: center; letter-spacing: 8px; color: #09090b; border-radius: 6px;">${otp}</h1>
          <p style="color: #71717a; font-size: 14px;">This code expires in 10 minutes. If you didn't request this, you can ignore this email.</p>
        </div>
      `,
    });

    if (!emailSent) {
      deleteOTP(email);
      return res.status(500).json({
        success: false,
        error: emailError || 'Failed to send reset code',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'OTP sent to your email',
    });
  } catch (err) {
    console.error('Forgot Password Error:', err);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
    });
  }
};
