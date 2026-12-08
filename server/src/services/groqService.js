import { env } from '../config/env.js';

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

  const prompt = `You are explaining a gig worker's real take-home pay calculation in simple, respectful, everyday ${language}.
Write EXACTLY 3 short sentences. No bullet points, no markdown, no jargon, no emojis.
Sentence 1: Compare what the app makes it look like (₹${Math.round(summary.apparentHourly)}/hr) vs what they really take home (₹${Math.round(summary.realHourly)}/hr).
Sentence 2: Point out where most money leaked (₹${Math.round(summary.fuelAndWear)} on petrol & vehicle wear, ₹${Math.round(summary.deductions)} in deductions, ${summary.unpaidIdleHours.toFixed(1)} unpaid waiting hours, and ${summary.losingCount} trips that cost money).
Sentence 3: Give one practical action based on their data (skip trips paying under ₹${summary.thresholdPerKm}/km to lift pay to ₹${Math.round(summary.afterThresholdHourly)}/hr, and focus on ${summary.bestBlock || 'peak dinner/lunch'} hours).`;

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
