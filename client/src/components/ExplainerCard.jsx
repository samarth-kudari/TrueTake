import { Volume2, Square, FileText, Sparkles } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../hooks/useSpeechSynthesis';

/**
 * Plain-language 3-sentence AI explainer card with language switcher,
 * free Browser Web Speech API "Listen" button, and "Get earnings receipt" trigger.
 */
export default function ExplainerCard({
  explanation,
  explanationSource,
  isExplaining,
  language,
  onChangeLanguage,
  isSpeaking,
  voiceNotice,
  onToggleSpeak,
  onOpenReceipt,
}) {
  return (
    <div className="rounded-2xl border border-[#E7E0D6] bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#0F6B5D]" />
          <h3 className="text-base font-bold text-[#14191D]">What this means for you</h3>
          <span className="rounded-full bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5C636A]">
            {explanationSource === 'gemini'
              ? 'Gemini AI'
              : explanationSource === 'groq'
                ? 'Groq AI'
                : 'Plain summary'}
          </span>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-[#5C636A]">
          <span>Language</span>
          <select
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value)}
            aria-label="Choose explanation language"
            className="rounded-lg border border-[#DDD5C9] bg-[#FAF7F2] px-2.5 py-1 text-xs font-bold text-[#14191D] focus:border-[#0F6B5D] focus:outline-none"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-[#2C3238]">
        {isExplaining ? 'Writing a clear 3-sentence summary…' : explanation}
      </p>

      {voiceNotice && (
        <p className="mt-2 text-xs font-medium text-[#8A5600]">{voiceNotice}</p>
      )}

      {/* Desktop Action Buttons (Mobile uses the sticky bottom bar matching PDF 1) */}
      <div className="mt-4 hidden flex-wrap items-center gap-3 lg:flex">
        <button
          type="button"
          onClick={onToggleSpeak}
          disabled={!explanation || isExplaining}
          className="inline-flex items-center gap-2 rounded-xl border border-[#DDD5C9] bg-white px-4 py-2.5 text-sm font-bold text-[#14191D] transition hover:bg-[#FAF7F2] disabled:opacity-50"
        >
          {isSpeaking ? (
            <>
              <Square className="h-4 w-4 fill-current text-[#B93C10]" />
              Stop listening
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4 text-[#0F6B5D]" />
              Listen
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenReceipt}
          className="inline-flex items-center gap-2 rounded-xl bg-[#B93C10] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#9E320C]"
        >
          <FileText className="h-4 w-4" />
          Get earnings receipt
        </button>
      </div>
    </div>
  );
}
