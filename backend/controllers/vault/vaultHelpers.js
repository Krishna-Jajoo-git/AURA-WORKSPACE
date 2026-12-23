import { createSignedChatToken } from '../../utils/tokenSignature.js';

/**
 * Attach an HMAC-SHA256 signed session token to a `vault_chats` row.
 */
export const formatChat = (chat, userId) => ({
  ...chat,
  token: createSignedChatToken(chat.id, userId),
});
