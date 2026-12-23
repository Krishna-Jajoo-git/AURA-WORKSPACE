import bcrypt from 'bcrypt';
import crypto from 'crypto';
import pool from '../../config/db.js';
import { registerSchema } from '../../schemas/userSchema.js';
import { storeOTP, deleteOTP } from '../../utils/otpStore.js';
import { sendEmail } from '../../utils/sendEmail.js';

/**
 * Validate new user registration input, cache a 10-minute OTP session
 * with the hashed password, and email the verification code via SMTP.
 */
export const handleRegister = async (req, res) => {
  try {
    const validation = registerSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: validation.error.issues.map((err) => err.message).join(', '),
      });
    }

    const { name, email, password } = validation.data;

    const userExists = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (userExists.rows.length > 0) {
      return res.status(400).json({ success: false, error: 'A user with this email already exists.' });
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    const hashedPassword = await bcrypt.hash(password, 10);

    storeOTP(email, { name, password: hashedPassword, otp }, 10 * 60 * 1000);

    const { success: emailSent, error: emailError } = await sendEmail({
      to: email,
      subject: 'Verify Your Aura Workspace Account',
      html: `
        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #e4e4e7; border-radius: 8px; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #18181b;">Welcome to Aura Workspace, ${name}!</h2>
          <p style="color: #52525b;">Your verification code is:</p>
          <h1 style="background: #f4f4f5; padding: 12px; text-align: center; letter-spacing: 8px; color: #09090b; border-radius: 6px;">${otp}</h1>
          <p style="color: #71717a; font-size: 14px;">This code is valid for 10 minutes. If you didn't request this, you can safely ignore this email.</p>
        </div>
      `,
    });

    if (!emailSent) {
      deleteOTP(email);
      return res.status(500).json({ success: false, error: emailError || 'Failed to send verification email.' });
    }

    return res.status(200).json({
      success: true,
      message: 'OTP sent to your email! Please verify to complete sign up.',
    });
  } catch (err) {
    console.error('Registration Error:', err);
    return res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};
