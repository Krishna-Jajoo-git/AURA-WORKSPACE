import express from 'express';
import { handleGoogleLogin } from '../controllers/auth/googleLogin.js';
import { handleRegister } from '../controllers/auth/register.js';
import { handleVerifyOTP } from '../controllers/auth/verifyOtp.js';
import { handleCustomLogin } from '../controllers/auth/login.js';
import { handleResendOTP } from '../controllers/auth/resendOtp.js';
import { handleForgotPassword } from '../controllers/auth/forgotPassword.js';
import { handleResetPassword } from '../controllers/auth/resetPassword.js';
import { handleLogout } from '../controllers/auth/logout.js';
import { getMe } from '../controllers/user/getMe.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { authLimiter, otpLimiter } from '../middlewares/rateLimiter.js';

const router = express.Router();

router.post('/google-login', authLimiter, handleGoogleLogin);
router.post('/register', authLimiter, handleRegister);
router.post('/login', authLimiter, handleCustomLogin);
router.post('/verify-otp', otpLimiter, handleVerifyOTP);
router.post('/resend-otp', otpLimiter, handleResendOTP);
router.post('/forgot-password', otpLimiter, handleForgotPassword);
router.post('/reset-password', otpLimiter, handleResetPassword);
router.get('/me', requireAuth, getMe);
router.post('/logout', handleLogout);

export default router;
