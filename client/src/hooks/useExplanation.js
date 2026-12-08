import { useEffect, useState } from 'react';
import { buildLocalFallbackSummary } from '../engine/fallbackSummary';

/**
 * Fetches a 3-sentence plain-language summary from the backend AI endpoint,
 * debounced across live assumption/slider updates with clean abort & fallback handling.
 * @param {{ tripCount: number, summaryPayload: Object, language: string }} params
 */
export function useExplanation({ tripCount, summaryPayload, language }) {
  const [explanation, setExplanation] = useState('');
  const [explanationSource, setExplanationSource] = useState('offline-deterministic');
  const [isExplaining, setIsExplaining] = useState(false);

  const payloadKey = JSON.stringify(summaryPayload);

  useEffect(() => {
    if (tripCount === 0) {
      setExplanation('');
      return;
    }

    const parsedSummary = JSON.parse(payloadKey);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsExplaining(true);
      try {
        const res = await fetch('/api/ai/explain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ summary: parsedSummary, language }),
          signal: controller.signal,
        });
        const data = await res.json();
        if (data?.text) {
          setExplanation(data.text);
          setExplanationSource(data.source || 'offline-deterministic');
        } else {
          setExplanation(buildLocalFallbackSummary(parsedSummary));
          setExplanationSource('offline-deterministic');
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setExplanation(buildLocalFallbackSummary(parsedSummary));
          setExplanationSource('offline-deterministic');
        }
      } finally {
        setIsExplaining(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [tripCount, payloadKey, language]);

  return { explanation, explanationSource, isExplaining };
}
