import pool from '../../config/db.js';
import { generateAuraResponse } from '../../services/ai/generateAuraResponse.js';
import { generateFirstTurnTitle } from '../../services/ai/generateFirstTurnTitle.js';
import { resolveSlashCommand } from '../../services/ai/slashCommands.js';
import { createSignedChatToken, verifySignedChatToken } from '../../utils/tokenSignature.js';
import { sendNotificationToUser } from '../../utils/socket.js';

/**
 * Persist a user prompt, handle zero-token conversational chat renames,
 * resolve slash commands, query Gemini with failover telemetry,
 * and trigger 1st-turn auto-titling in the background.
 */
export const sendVaultMessage = async (req, res) => {
  const userId = req.user.id;
  try {
    let { chatId: chatToken, prompt, mode = 'mini', attachments = [] } = req.body;

    if (!prompt && (!attachments || attachments.length === 0)) {
      return res.status(400).json({ success: false, message: 'Prompt or attachments are required' });
    }

    let isNewChat = false;
    let chatId = null;
    let currentChatRecord = null;

    if (!chatToken) {
      const newChat = await pool.query(
        `INSERT INTO vault_chats (user_id, title) VALUES ($1, 'New Conversation') RETURNING *`,
        [userId]
      );
      chatId = newChat.rows[0].id;
      currentChatRecord = newChat.rows[0];
      isNewChat = true;
    } else {
      chatId = verifySignedChatToken(chatToken, userId);
      if (!chatId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: Invalid or altered chat token.',
        });
      }

      const chatCheck = await pool.query(
        `SELECT id, title FROM vault_chats WHERE id = $1 AND user_id = $2`,
        [chatId, userId]
      );

      if (chatCheck.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Chat not found' });
      }

      currentChatRecord = chatCheck.rows[0];
    }

    // Persist user message
    const attachmentMeta = attachments.map((a) => ({ name: a.name, mimeType: a.mimeType }));
    await pool.query(
      `INSERT INTO vault_messages (chat_id, role, text, attachments) VALUES ($1, 'user', $2, $3)`,
      [chatId, prompt || '', JSON.stringify(attachmentMeta)]
    );

    // Zero-token conversational rename short-circuit
    const flexibleRenameRegex =
      /^(?:again\s+|please\s+|can\s+you\s+)?(?:rename|name)(?:\s+(?:this|the|current))?(?:\s+(?:chat|thread|conversation|session|it))?\s+(?:to|as|:)\s+["']?([a-zA-Z0-9 _-]{2,40})["']?[.\?!\\]*$/i;
    const renameMatch = prompt?.trim().match(flexibleRenameRegex);

    if (renameMatch && renameMatch[1]) {
      const manualRenameTitle = renameMatch[1].trim().replace(/\s+/g, ' ');

      await pool.query(
        `UPDATE vault_chats SET title = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND user_id = $3`,
        [manualRenameTitle, chatId, userId]
      );

      const confirmText = `Done! This chat has been renamed to **"${manualRenameTitle}"**.\n\nWhat are we building or debugging under this project today?`;

      const savedAiMsg = await pool.query(
        `INSERT INTO vault_messages (chat_id, role, text, model_tier, is_failover)
         VALUES ($1, 'assistant', $2, 'mini', false)
         RETURNING id, role, text, model_tier AS "modelTier", is_failover AS "isFailOver", created_at`,
        [chatId, confirmText]
      );

      return res.status(200).json({
        success: true,
        chatId,
        token: createSignedChatToken(chatId, userId),
        isNewChat,
        updatedTitle: manualRenameTitle,
        assistantMessage: savedAiMsg.rows[0],
      });
    }

    // Retrieve previous 6 messages for context
    const historyRes = await pool.query(
      `SELECT role, text FROM vault_messages WHERE chat_id = $1 ORDER BY created_at DESC LIMIT 6`,
      [chatId]
    );
    const conversationHistory = historyRes.rows.reverse();

    // Resolve optional slash command (/explain, /refactor, /optimize, /test)
    const { cleanPrompt, systemInstruction } = resolveSlashCommand(prompt || '');

    // Query Gemini
    const aiResponse = await generateAuraResponse(
      cleanPrompt,
      mode,
      attachments,
      conversationHistory,
      systemInstruction
    );

    // Real-time WebSocket failover telemetry
    if (aiResponse.isFailOver) {
      sendNotificationToUser(userId, 'alert:model_failover', {
        type: 'warning',
        title: 'Model Engine Failover',
        message: `Primary ${mode.toUpperCase()} engine reached capacity. Switched to backup model (${aiResponse.modelName}).`,
        timestamp: new Date().toISOString(),
      });
    }

    // Persist assistant reply
    const savedAiMsg = await pool.query(
      `INSERT INTO vault_messages (chat_id, role, text, model_tier, is_failover)
       VALUES ($1, 'assistant', $2, $3, $4)
       RETURNING id, role, text, model_tier AS "modelTier", is_failover AS "isFailOver", created_at`,
      [chatId, aiResponse.text, aiResponse.modelUsed, aiResponse.isFailOver]
    );

    // One-time automatic title generation for turn 1
    if (isNewChat || currentChatRecord?.title === 'New Conversation') {
      generateFirstTurnTitle(prompt, aiResponse.text)
        .then(async (smartTitle) => {
          try {
            await pool.query(
              `UPDATE vault_chats SET title = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND user_id = $3`,
              [smartTitle, chatId, userId]
            );
          } catch (e) {
            console.error('Failed to update smart title:', e.message);
          }
        })
        .catch((err) => console.error('First turn auto-titling error:', err.message));
    }

    await pool.query(`UPDATE vault_chats SET updated_at = CURRENT_TIMESTAMP WHERE id = $1`, [chatId]);

    return res.status(200).json({
      success: true,
      chatId,
      token: createSignedChatToken(chatId, userId),
      isNewChat,
      updatedTitle: null,
      assistantMessage: savedAiMsg.rows[0],
    });
  } catch (err) {
    console.error('Error in sendVaultMessage:', err);

    if (err.status === 429 || (err.message && err.message.includes('429'))) {
      sendNotificationToUser(userId, 'alert:rate_limit', {
        type: 'error',
        title: 'Quota Limit Exceeded',
        message: 'Your request hit Google Gemini upstream rate limits. Please wait a moment before sending your next prompt.',
        timestamp: new Date().toISOString(),
      });
    }

    return res.status(500).json({ success: false, message: err.message || 'Failed to process message' });
  }
};
