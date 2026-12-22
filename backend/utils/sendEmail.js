import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS?.replace(/\s+/g, ''),
  },
});

/**
 * Send an email via Gmail SMTP using configured environment credentials.
 * Generates a plain-text fallback from `html` when `text` is omitted.
 * Returns `{ success: true, messageId }` or `{ success: false, error }`.
 */
export const sendEmail = async ({ to, subject, html, text }) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return {
      success: false,
      error: 'Email service is not configured (missing EMAIL_USER or EMAIL_PASS).',
    };
  }

  const plainText =
    text ||
    (html
      ? html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
      : '');

  try {
    const info = await transporter.sendMail({
      from: `Aura Workspace <${process.env.EMAIL_USER}>`,
      replyTo: process.env.EMAIL_USER,
      to,
      subject,
      text: plainText,
      html,
    });

    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error('SMTP Email Error:', err);
    return {
      success: false,
      error: err.message || 'Failed to send email.',
    };
  }
};
