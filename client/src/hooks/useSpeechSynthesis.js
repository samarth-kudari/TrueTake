import { useCallback, useEffect, useState } from 'react';

export const SUPPORTED_LANGUAGES = [
  'English',
  'Hindi',
  'Kannada',
  'Marathi',
  'Tamil',
  'Telugu',
];

const LANGUAGE_TO_BCP47 = {
  English: 'en-IN',
  Hindi: 'hi-IN',
  Kannada: 'kn-IN',
  Marathi: 'mr-IN',
  Tamil: 'ta-IN',
  Telugu: 'te-IN',
};

/**
 * Browser Web Speech API hook supporting English and Indian regional languages.
 */
export function useSpeechSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState('');
  const [voices, setVoices] = useState(() =>
    typeof window !== 'undefined' && 'speechSynthesis' in window
      ? window.speechSynthesis.getVoices()
      : []
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const updateVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };
    updateVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', updateVoices);

    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', updateVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const toggleSpeak = useCallback(
    (text, language = 'English') => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setVoiceNotice('Voice read-aloud is not supported in this browser.');
        return;
      }

      if (isSpeaking) {
        stopSpeaking();
        return;
      }

      const cleanText = String(text || '').trim();
      if (!cleanText) return;

      window.speechSynthesis.cancel();

      const targetLocale = LANGUAGE_TO_BCP47[language] || 'en-IN';
      const baseLang = targetLocale.split('-')[0].toLowerCase();
      const availableVoices = voices.length ? voices : window.speechSynthesis.getVoices();

      const exactVoice = availableVoices.find(
        (v) => v.lang?.toLowerCase() === targetLocale.toLowerCase()
      );
      const prefixVoice = availableVoices.find((v) =>
        v.lang?.toLowerCase().startsWith(baseLang)
      );
      const chosenVoice = exactVoice || prefixVoice || null;

      if (availableVoices.length > 0 && !chosenVoice) {
        setVoiceNotice(
          `No ${targetLocale} voice installed on this device; using default browser voice.`
        );
      } else {
        setVoiceNotice('');
      }

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = targetLocale;
      if (chosenVoice) utterance.voice = chosenVoice;

      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    },
    [isSpeaking, stopSpeaking, voices]
  );

  return {
    isSpeaking,
    voiceNotice,
    toggleSpeak,
    stopSpeaking,
  };
}
