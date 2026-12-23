import crypto from 'crypto';
import { getOTP, storeOTP, deleteOTP } from '../../utils/otpStore.js';
import { sendEmail } from '../../utils/sendEmail.js';

/**
 * Re-issue a fresh signup verification OTP after a 2-minute cooldown.
 * Preserves the existing signup session if sending the email fails.
 */
export const handleResendOTP = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Missing email',
      });
    }

    const cacheData = getOTP(email);
    if (!cacheData) {
      return res.status(400).json({
        success: false,
        error: 'Session expired or invalid. Please fill out the sign-up form again.',
      });
    }

    const COOLDOWN_MS = 2 * 60 * 1000;
    const timePassed = Date.now() - cacheData.createdAt;
    if (timePassed < COOLDOWN_MS) {
      const secondsRemaining = Math.ceil((COOLDOWN_MS - timePassed) / 1000);
      return res.status(400).json({
        success: false,
        error: `Please wait ${secondsRemaining} seconds before requesting another OTP.`,
      });
    }

    const newOtp = crypto.randomInt(100000, 999999).toString();

    const { success: emailSent, error: emailError } = await sendEmail({
      to: email,
      subject: 'Your New Aura Workspace Verification Code',
      html: `
        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #e4e4e7; border-radius: 8px; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #18181b;">Hello ${cacheData.name}!</h2>
          <p style="color: #52525b;">Here is your new verification code:</p>
          <h1 style="background: #f4f4f5; padding: 12px; text-align: center; letter-spacing: 8px; color: #09090b; border-radius: 6px;">${newOtp}</h1>
          <p style="color: #71717a; font-size: 14px;">This code is valid for 10 minutes. The previous code has been invalidated.</p>
        </div>
      `,
    });

    if (!emailSent) {
      return res.status(500).json({
        success: false,
        error: emailError || 'Failed to send new verification code',
      });
    }

    deleteOTP(email);

    storeOTP(
      email,
      {
        name: cacheData.name,
        password: cacheData.password,
        otp: newOtp,
      },
      10 * 60 * 1000
    );

    return res.status(200).json({
      success: true,
      message: 'New OTP sent to your email',
    });
  } catch (err) {
    console.error('Resend OTP Error:', err);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
    });
  }
};
