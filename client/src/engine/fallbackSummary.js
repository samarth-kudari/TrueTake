/**
 * Deterministic client-side fallback summary used only if the API is unreachable.
 * Keeps offline UX functional without calling any LLM.
 * @param {Object} summary
 * @returns {string}
 */
export function buildLocalFallbackSummary(summary) {
  return `Your app payout looks like ₹${Math.round(summary.apparentHourly)}/hr, but after petrol, vehicle wear, and waiting time you really take home ₹${Math.round(summary.realHourly)}/hr. You spent ₹${Math.round(summary.fuelAndWear)} on fuel and wear, waited ${summary.unpaidIdleHours.toFixed(1)} unpaid hours, and took ${summary.losingCount} losing trips. Skipping trips under ₹${summary.thresholdPerKm}/km lifts your real pay to ₹${Math.round(summary.afterThresholdHourly)}/hr, especially during ${summary.bestBlock || 'peak hours'}.`;
}
