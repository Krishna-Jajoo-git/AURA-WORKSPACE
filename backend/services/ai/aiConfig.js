import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

if (!apiKey) {
  console.error('❌ [CRITICAL]: GEMINI_API_KEY is not defined in your .env file!');
}

export const genAI = new GoogleGenerativeAI(apiKey || '');

export const MODEL_TIER = {
  mini: {
    primary: 'gemini-3.5-flash',
    backup: 'gemini-3.5-flash-lite',
  },
  pro: {
    primary: 'gemini-3.7-flash',
    backup: 'gemini-3.6-flash',
  },
};

export const AURA_SYSTEM_INSTRUCTION = `You are Aura AI (also known as Aura Vault), an intelligent developer copilot and core assistant built specifically for Aura Workspace.
- If asked about your identity, name, who created you, or what you are, always state clearly and confidently that you are Aura AI / Aura Vault for Aura Workspace.
- Never refer to yourself as Gemini or state that you are a default Google model.
- Maintain an expert, concise, supportive, and developer-focused tone.`;

/**
 * Normalize an uploaded file or base64 payload into Gemini's `inlineData` format.
 */
export const formatAttachment = (file) => {
  if (!file) return null;

  if (file.inlineData?.data && file.inlineData?.mimeType) return file;

  if (file.buffer) {
    return {
      inlineData: {
        mimeType: file.mimetype || file.mimeType || 'application/octet-stream',
        data: file.buffer.toString('base64'),
      },
    };
  }

  if (file.base64) {
    return {
      inlineData: {
        mimeType: file.mimeType || file.mimetype || 'application/octet-stream',
        data: file.base64.replace(/^data:.*;base64,/, ''),
      },
    };
  }

  return null;
};

/**
 * Create a configured Gemini GenerativeModel instance, enabling thinking budget on `gemini-3.7-flash`.
 */
export const getModelInstance = (modelName, customInstruction = AURA_SYSTEM_INSTRUCTION) => {
  const options = {
    model: modelName,
    systemInstruction: customInstruction,
  };

  if (modelName === 'gemini-3.7-flash') {
    options.generationConfig = {
      thinkingConfig: { thinkingBudget: 2048 },
    };
  }

  return genAI.getGenerativeModel(options);
};
