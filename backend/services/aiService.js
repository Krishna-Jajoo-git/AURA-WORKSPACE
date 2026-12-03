import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

if (!apiKey) {
  console.error('❌ [CRITICAL]: GEMINI_API_KEY is not defined in your .env file!');
}

const genAI = new GoogleGenerativeAI(apiKey || '');

const MODEL_TIER = {
  mini: {
    primary: 'gemini-3.5-flash',
    backup: 'gemini-3.5-flash-lite',
  },
  pro: {
    primary: 'gemini-3.7-flash',
    backup: 'gemini-3.6-flash',
  },
};

const AURA_SYSTEM_INSTRUCTION = `You are Aura AI (also known as Aura Vault), an intelligent developer copilot and core assistant built specifically for Aura Workspace.
- If asked about your identity, name, who created you, or what you are, always state clearly and confidently that you are Aura AI / Aura Vault for Aura Workspace.
- Never refer to yourself as Gemini or state that you are a default Google model.
- Maintain an expert, concise, supportive, and developer-focused tone.`;

const SLASH_COMMAND_PROMPTS = {
  '/explain': `MODE: CODE EXPLANATION (/explain)
Provide a clear, step-by-step structural breakdown of the provided code or logic:
1. High-level summary of what it does.
2. Execution flow and key responsibilities.
3. Important edge cases, side effects, or subtle behaviors.`,
  '/refactor': `MODE: CLEAN REFACTORING (/refactor)
Reorganize the provided code for clean architecture, readability, modularity, and edge-case handling without changing external business logic.
- Include a fenced \`\`\`diff code block showing the key changes when modifying existing code, followed by the full refactored snippet if helpful.
- Briefly explain why each structural improvement was made.`,
  '/optimize': `MODE: PERFORMANCE OPTIMIZATION (/optimize)
Analyze the provided code for performance bottlenecks:
1. State the current asymptotic Time and Space complexity (Big-O).
2. Identify bottlenecks, redundant allocations, or N+1/blocking patterns.
3. Provide an optimized implementation (include a \`\`\`diff block if applicable) and state the improved Time and Space complexity.`,
  '/test': `MODE: AUTOMATED TEST GENERATION (/test)
Generate comprehensive, runnable unit and integration tests for the provided code:
- Match the language and ecosystem (e.g., Jest/Vitest/Supertest for JS/TS, Pytest for Python, etc.).
- Cover happy paths, boundary conditions, invalid inputs, and error handling.
- Group tests clearly with descriptive test names and minimal mocking.`,
};

export const resolveSlashCommand = (rawPrompt = '') => {
  const trimmed = rawPrompt.trim();
  const match = trimmed.match(/^(\/(?:explain|refactor|optimize|test))(?:\s+([\s\S]*))?$/i);
  if (!match) {
    return {
      command: null,
      cleanPrompt: rawPrompt,
      systemInstruction: AURA_SYSTEM_INSTRUCTION,
    };
  }

  const command = match[1].toLowerCase();
  const remainder = (match[2] || '').trim();
  const commandGuidance = SLASH_COMMAND_PROMPTS[command];

  return {
    command,
    cleanPrompt: remainder || `Apply ${command} to the attached context or recent conversation.`,
    systemInstruction: `${AURA_SYSTEM_INSTRUCTION}\n\n${commandGuidance}`,
  };
};

const formatAttachment = (file) => {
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

// Helper to create consistent model options
const getModelInstance = (modelName, customInstruction = AURA_SYSTEM_INSTRUCTION) => {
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
  const recentHistory = conversationHistory.slice(-6);

  let formattedHistory = recentHistory.map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.text || '' }],
  }));

  // Discard any leading messages from 'model' since Gemini history must start with 'user'
  const firstUserIndex = formattedHistory.findIndex((msg) => msg.role === 'user');
  if (firstUserIndex === -1) {
    formattedHistory = [];
  } else {
    formattedHistory = formattedHistory.slice(firstUserIndex);
  }

  // Merge consecutive messages of the same role to ensure strict alternating order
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
  formattedHistory = mergedHistory;

  const messageParts = [...formattedAttachments, { text: prompt }];

  // 1. Try Primary Engine
  try {
    const model = getModelInstance(primary, customSystemInstruction);

    if (formattedHistory.length > 0) {
      const chat = model.startChat({ history: formattedHistory });
      const result = await chat.sendMessage(messageParts);
      return {
        success: true,
        modelUsed: selectedMode,
        modelName: primary,
        isFailOver: false,
        text: result.response.text(),
      };
    }

    const result = await model.generateContent(messageParts);

    return {
      success: true,
      modelUsed: selectedMode,
      modelName: primary,
      isFailOver: false,
      text: result.response.text(),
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

      if (formattedHistory.length > 0) {
        const chat = backupModel.startChat({ history: formattedHistory });
        const result = await chat.sendMessage(messageParts);
        return {
          success: true,
          modelUsed: selectedMode,
          modelName: backup,
          isFailOver: true,
          notice: 'Primary engine busy. Switched to backup engine.',
          text: result.response.text(),
        };
      }

      const result = await backupModel.generateContent(messageParts);

      return {
        success: true,
        modelUsed: selectedMode,
        modelName: backup,
        isFailOver: true,
        notice: 'Primary engine busy. Switched to backup engine.',
        text: result.response.text(),
      };
    } catch (backupError) {
      console.error(`[Aura AI Backup Error - ${backup}]:`, backupError.message || backupError);
      throw backupError;
    }
  }
};

// =========================================================================
// [TOKEN OPTIMIZATION]: One-time first-turn auto-titling helper
// Runs ONLY on turn 1 using the ultra-lightweight gemini-3.5-flash-lite.
// =========================================================================
export const generateFirstTurnTitle = async (firstPrompt, firstReply) => {
  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-3.5-flash-lite',
      generationConfig: { maxOutputTokens: 20, temperature: 0.3 },
    });

    const prompt = `Summarize the topic of this conversation into a concise title (3 to 5 words maximum).
Do not wrap in quotes. Do not include prefixes like "Title:". Be direct, professional, and descriptive.

User: ${firstPrompt || '[Uploaded an attachment/image]'}
Assistant: ${firstReply ? firstReply.slice(0, 150) : ''}`;

    const result = await model.generateContent(prompt);
    const title = result.response.text().trim().replace(/^["']|["']$/g, '');
    return title.length > 40 ? title.slice(0, 40) : title;
  } catch (err) {
    console.error('Auto-title generation failed, using fallback title:', err.message);
    return firstPrompt ? firstPrompt.slice(0, 30) : 'New Conversation';
  }
};

export const analyzeSnippets = async (codeBlock, stackTrace = '') => {
  const prompt = `Analyze the following code snippet and optional stack trace.
Provide a JSON response with two keys:
1. "explanation": A brief, 2-sentence summary of what this code or error trace does/means.
2. "tags": An array of up to 5 lowercase programming language/framework tags (e.g., ["javascript", "express", "jwt", "auth"]).

Code / Stack Trace:
${codeBlock}
${stackTrace ? `\nStack Trace:\n${stackTrace}` : ''}

Return ONLY raw JSON in this format:
{"explanation": "...", "tags": ["tag1", "tag2"]}
`;

  try {
    const res = await generateAuraResponse(
      prompt,
      'mini',
      [],
      [],
      'You are a strict JSON generator. You only output valid parseable JSON.'
    );
    const cleanJson = res.text.replace(/```json|```/g, '').trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error('Failed to auto analyze snippets:', error);
    return { explanation: '', tags: [] };
  }
};