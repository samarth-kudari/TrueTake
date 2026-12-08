/**
 * Deterministic offline fallback explainer.
 * Cleanly separated from Gemini AI service so reviewers and users always know
 * when offline template logic is used instead of a live LLM call.
 */

export function buildDeterministicFallbackExplanation({ summary, language = 'English' }) {
  const apparent = Math.round(summary.apparentHourly || 0);
  const real = Math.round(summary.realHourly || 0);
  const fuelAndWear = Math.round(summary.fuelAndWear || 0);
  const idleHours = Number(summary.unpaidIdleHours || 0).toFixed(1);
  const losingCount = Number(summary.losingCount || 0);
  const threshold = Number(summary.thresholdPerKm || 9);
  const afterHourly = Math.round(summary.afterThresholdHourly || real);
  const bestBlock = summary.bestBlock || 'Dinner (7–11)';

  if (language === 'Hindi') {
    return `ऐप की कमाई ₹${apparent} प्रति घंटे दिखती है, लेकिन पेट्रोल, गाड़ी के खर्च और इंतज़ार के बाद आप असल में ₹${real} प्रति घंटे घर ले जाते हैं। इसमें से ₹${fuelAndWear} ईंधन और रखरखाव में गए, ${idleHours} घंटे बिना कमाई के इंतज़ार में बीते, और ${losingCount} ट्रिप में नुकसान हुआ। ₹${threshold} प्रति किमी से कम की ट्रिप छोड़ने पर आपकी कमाई ₹${afterHourly} प्रति घंटे तक बढ़ सकती है, खासकर ${bestBlock} के समय।`;
  }

  return `Your app payout looks like ₹${apparent}/hr, but after petrol, vehicle wear, and waiting time you really take home ₹${real}/hr. You spent ₹${fuelAndWear} on fuel and wear, waited ${idleHours} unpaid hours, and took ${losingCount} trip${losingCount === 1 ? '' : 's'} that cost more than they paid. Skipping trips under ₹${threshold}/km lifts your real pay to ₹${afterHourly}/hr, especially during ${bestBlock}.`;
}
