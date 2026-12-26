import { rateLimit } from 'express-rate-limit';

/**
 * Rate limiter for login and registration endpoints (10 requests / 15 min per IP).
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});

/**
 * Stricter rate limiter for OTP and password-reset endpoints (5 requests / 15 min per IP).
 */
export const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many OTP requests. Please wait 15 minutes before trying again.',
  },
});
