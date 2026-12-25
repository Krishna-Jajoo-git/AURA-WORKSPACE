import { genAI } from './aiConfig.js';

/**
 * Generate a concise 3-to-5 word conversation title on turn 1
 * using the lightweight `gemini-3.5-flash-lite` model.
 */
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
