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

const router = express.Router();

router.post('/google-login', handleGoogleLogin);
router.post('/register', handleRegister);
router.post('/login', handleCustomLogin);
router.post('/verify-otp', handleVerifyOTP);
router.post('/resend-otp', handleResendOTP);
router.post('/forgot-password', handleForgotPassword);
router.post('/reset-password', handleResetPassword);
router.get('/me', requireAuth, getMe);
router.post('/logout', handleLogout);

export default router;
