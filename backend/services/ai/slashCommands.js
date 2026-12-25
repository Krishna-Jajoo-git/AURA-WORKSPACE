import { AURA_SYSTEM_INSTRUCTION } from './aiConfig.js';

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

/**
 * Parse a leading slash command (`/explain`, `/refactor`, `/optimize`, `/test`)
 * and return the cleaned prompt plus mode-specific system instructions.
 */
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
