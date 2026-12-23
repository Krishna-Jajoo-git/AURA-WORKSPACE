/**
 * Clear the `aura_session` HttpOnly cookie to log the user out.
 */
export const handleLogout = (req, res) => {
  try {
    res.clearCookie('aura_session', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (err) {
    console.error('Logout Error:', err);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
    });
  }
};
