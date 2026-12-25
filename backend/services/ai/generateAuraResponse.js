import {
  MODEL_TIER,
  AURA_SYSTEM_INSTRUCTION,
  formatAttachment,
  getModelInstance,
} from './aiConfig.js';

const buildFormattedHistory = (conversationHistory = []) => {
  const recentHistory = conversationHistory.slice(-6);

  let formattedHistory = recentHistory.map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.text || '' }],
  }));

  // Gemini history must begin with a 'user' turn
  const firstUserIndex = formattedHistory.findIndex((msg) => msg.role === 'user');
  if (firstUserIndex === -1) {
    return [];
  }
  formattedHistory = formattedHistory.slice(firstUserIndex);

  // Merge consecutive turns of the same role to maintain strict alternation
  const mergedHistory = [];
  for (const msg of formattedHistory) {
    if (mergedHistory.length === 0) {
      mergedHistory.push(msg);
    } else {
      const lastMsg = mergedHistory[mergedHistory.length - 1];
      if (lastMsg.role === msg.role) {
        lastMsg.parts[0].text += '\n' + msg.parts[0].text;
      } else {
        mergedHistory.push(msg);
      }
    }
  }

  return mergedHistory;
};

const runModelPrompt = async (model, messageParts, formattedHistory) => {
  if (formattedHistory.length > 0) {
    const chat = model.startChat({ history: formattedHistory });
    const result = await chat.sendMessage(messageParts);
    return result.response.text();
  }
  const result = await model.generateContent(messageParts);
  return result.response.text();
};

/**
 * Send a prompt (with optional attachments and history) to the selected Gemini tier
 * (`mini` or `pro`), automatically failing over to the backup model on transient errors.
 */
export const generateAuraResponse = async (
  prompt,
  mode = 'mini',
  attachments = [],
  conversationHistory = [],
  customSystemInstruction = AURA_SYSTEM_INSTRUCTION
) => {
  const selectedMode = MODEL_TIER[mode] ? mode : 'mini';
  const { primary, backup } = MODEL_TIER[selectedMode];

  const formattedAttachments = attachments.map(formatAttachment).filter(Boolean);
  const formattedHistory = buildFormattedHistory(conversationHistory);
  const messageParts = [...formattedAttachments, { text: prompt }];

  // 1. Try Primary Engine
  try {
    const model = getModelInstance(primary, customSystemInstruction);
    const text = await runModelPrompt(model, messageParts, formattedHistory);
    return {
      success: true,
      modelUsed: selectedMode,
      modelName: primary,
      isFailOver: false,
      text,
    };
  } catch (error) {
    const isTransientError =
      error.status === 429 ||
      error.status === 503 ||
      error.status === 504 ||
      error.status === 500 ||
      (error.message && (
        error.message.includes('429') ||
        error.message.includes('503') ||
        error.message.includes('Rate Limit Exceeded') ||
        error.message.includes('high demand') ||
        error.message.includes('Service Unavailable')
      ));

    if (!isTransientError) {
      console.error(`[Aura AI Primary Error - ${primary}]:`, error.message || error);
      throw error;
    }

    console.warn(`[Aura AI]: Primary model (${primary}) failed. Failing over to backup (${backup})...`);

    // 2. Try Backup Engine
    try {
      const backupModel = getModelInstance(backup, customSystemInstruction);
      const text = await runModelPrompt(backupModel, messageParts, formattedHistory);
      return {
        success: true,
        modelUsed: selectedMode,
        modelName: backup,
        isFailOver: true,
        notice: 'Primary engine busy. Switched to backup engine.',
        text,
      };
    } catch (backupError) {
      console.error(`[Aura AI Backup Error - ${backup}]:`, backupError.message || backupError);
      throw backupError;
    }
  }
};
