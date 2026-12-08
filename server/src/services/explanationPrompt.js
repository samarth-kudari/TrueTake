/**
 * Shared prompt builder for plain-language 3-sentence explanations.
 * Used identically by Gemini (primary) and Groq (backup) services.
 * @param {{ summary: Object, language: string }} params
 * @returns {string}
 */
export function buildExplanationPrompt({ summary, language = 'English' }) {
  return `You are explaining a gig worker's real take-home pay calculation in simple, respectful, everyday ${language}.
Write EXACTLY 3 short sentences. No bullet points, no markdown, no jargon, no emojis.
Sentence 1: Compare what the app makes it look like (₹${Math.round(summary.apparentHourly)}/hr) vs what they really take home (₹${Math.round(summary.realHourly)}/hr).
Sentence 2: Point out where most money leaked (₹${Math.round(summary.fuelAndWear)} on petrol & vehicle wear, ₹${Math.round(summary.deductions)} in deductions, ${summary.unpaidIdleHours.toFixed(1)} unpaid waiting hours, and ${summary.losingCount} trips that cost money).
Sentence 3: Give one practical action based on their data (skip trips paying under ₹${summary.thresholdPerKm}/km to lift pay to ₹${Math.round(summary.afterThresholdHourly)}/hr, and focus on ${summary.bestBlock || 'peak dinner/lunch'} hours).`;
}
