import { generateAuraResponse } from './generateAuraResponse.js';

/**
 * Analyze a code block and optional stack trace, returning `{ explanation, tags }`.
 */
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
