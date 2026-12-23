import bcrypt from 'bcrypt';
import pool from '../../config/db.js';
import { resetPasswordSchema } from '../../schemas/userSchema.js';
import { getOTP, deleteOTP } from '../../utils/otpStore.js';

/**
 * Validate the password-reset OTP, hash the new password,
 * update the user's password in PostgreSQL, and clear the OTP.
 */
export const handleResetPassword = async (req, res) => {
  try {
    const validation = resetPasswordSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: validation.error.issues.map((err) => err.message).join(', '),
      });
    }

    const { email, otp, newPassword } = validation.data;

    const cacheData = getOTP(email);
    if (!cacheData || cacheData.otp !== otp) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired OTP.',
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await pool.query('UPDATE users SET password = $1 WHERE email = $2', [hashedPassword, email]);

    deleteOTP(email);

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully! You can now log in with your new password.',
    });
  } catch (err) {
    console.error('Reset Password Error:', err);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
    });
  }
};
