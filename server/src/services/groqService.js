import { env } from '../config/env.js';
import { buildExplanationPrompt } from './explanationPrompt.js';

/**
 * Checks whether a real Groq API key is present.
 * @returns {boolean}
 */
export function isGroqConfigured() {
  return (
    Boolean(env.groqApiKey) &&
    env.groqApiKey !== 'your_groq_api_key_here'
  );
}

/**
 * Generates a 3-sentence plain-language explanation via Groq OpenAI-compatible API.
 * Used as an LLM backup if Gemini is unconfigured or rate-limited.
 * @param {{ summary: Object, language: string }} params
 * @returns {Promise<string>}
 */
export async function generateGroqExplanation({ summary, language = 'English' }) {
  if (!isGroqConfigured()) {
    throw new Error('GROQ_NOT_CONFIGURED');
  }

  const prompt = buildExplanationPrompt({ summary, language });

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.groqApiKey}`,
    },
    body: JSON.stringify({
      model: env.groqModel,
      temperature: 0.3,
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Groq HTTP ${response.status}: ${errText.slice(0, 200)}`);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error('Empty Groq response');
  }
  return String(text).trim();
}
