import { useRef, useState } from 'react';
import { Camera, Loader2, Plus } from 'lucide-react';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/**
 * Multimodal Gemini screenshot upload panel with editable extraction review
 * and manual single-trip quick-add fallback.
 */
export default function ScreenshotImportPanel({ onImportTrips, onAddManualTrip }) {
  const screenshotFileRef = useRef(null);
  const [platformHint, setPlatformHint] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractNotice, setExtractNotice] = useState('');
  const [extractedPreview, setExtractedPreview] = useState([]);

  const [manualGross, setManualGross] = useState('');
  const [manualKm, setManualKm] = useState('');
  const [manualDeduction, setManualDeduction] = useState('');

  function handleScreenshotUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      setExtractNotice('Screenshot is too large (max 5 MB).');
      event.target.value = '';
      return;
    }

    setExtractNotice('');
    setExtractedPreview([]);
    setIsExtracting(true);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch('/api/ai/extract-screenshot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: String(reader.result || ''),
            mimeType: file.type || 'image/png',
            platformHint,
          }),
        });
        const data = await res.json();

        if (data.source === 'gemini' && Array.isArray(data.trips) && data.trips.length > 0) {
          setExtractedPreview(data.trips);
          setExtractNotice(
            `Gemini read ${data.trips.length} trip${data.trips.length === 1 ? '' : 's'}. Review numbers below before applying.`
          );
        } else {
          setExtractNotice(
            data.reason ||
              'No trips detected automatically — add trips manually below or use CSV.'
          );
        }
      } catch {
        setExtractNotice(
          'Backend unreachable for screenshot scan — add trips manually below or use CSV.'
        );
      } finally {
        setIsExtracting(false);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  }

  function handlePreviewFieldChange(idx, field, val) {
    setExtractedPreview((prev) =>
      prev.map((row, i) =>
        i === idx ? { ...row, [field]: Math.max(0, Number(val) || 0) } : row
      )
    );
  }

  function handleConfirmExtracted() {
    if (extractedPreview.length === 0) return;
    onImportTrips(extractedPreview, 'Extracted from screenshot (Gemini AI)');
    setExtractedPreview([]);
    setExtractNotice('');
  }

  function handleQuickAddSubmit(event) {
    event.preventDefault();
    const grossPay = Number(manualGross);
    const distanceKm = Number(manualKm);
    if (!Number.isFinite(grossPay) || grossPay <= 0 || !Number.isFinite(distanceKm) || distanceKm <= 0) {
      setExtractNotice('Enter valid payout (₹) and distance (km).');
      return;
    }

    onAddManualTrip({
      id: `manual-${Date.now()}`,
      day: 'Manual',
      timeLabel: 'Today',
      timeBlock: 'Lunch (12–4)',
      platform: platformHint || 'Gig App',
      grossPay,
      distanceKm,
      activeMins: 25,
      deduction: Math.max(0, Number(manualDeduction) || 0),
    });
    setManualGross('');
    setManualKm('');
    setManualDeduction('');
    setExtractNotice('Added 1 trip to your active list.');
  }

  return (
    <div className="space-y-3">
      <label htmlFor="platformHintInput" className="sr-only">
        Optional gig platform name
      </label>
      <input
        id="platformHintInput"
        type="text"
        value={platformHint}
        onChange={(e) => setPlatformHint(e.target.value)}
        placeholder="App name (optional, e.g. Swiggy, Uber)"
        className="w-full rounded-xl border border-[#DDD5C9] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#14191D] focus:border-[#0F6B5D] focus:bg-white focus:outline-none"
      />

      <button
        type="button"
        onClick={() => screenshotFileRef.current?.click()}
        disabled={isExtracting}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#0F6B5D] bg-[#E6F4F1]/60 px-3 py-3.5 text-xs font-bold text-[#0F6B5D] transition hover:bg-[#E6F4F1] disabled:opacity-60"
      >
        {isExtracting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Reading screenshot with Gemini…
          </>
        ) : (
          <>
            <Camera className="h-4 w-4" aria-hidden="true" />
            Upload earnings screenshot (PNG / JPG)
          </>
        )}
      </button>
      <input
        ref={screenshotFileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleScreenshotUpload}
        aria-label="Upload earnings screenshot image"
        className="hidden"
      />

      {extractNotice && (
        <p role="status" className="rounded-lg bg-[#FBF0D9] px-3 py-2 text-xs font-semibold text-[#8A5600]">
          {extractNotice}
        </p>
      )}

      {extractedPreview.length > 0 && (
        <div className="space-y-2 rounded-xl border border-[#E7E0D6] bg-[#FAF7F2] p-3">
          <p className="text-xs font-bold text-[#14191D]">Verify extracted numbers:</p>
          <div className="max-h-40 space-y-2 overflow-y-auto">
            {extractedPreview.map((row, idx) => (
              <div key={row.id} className="grid grid-cols-3 gap-1.5 text-[11px]">
                <label className="font-semibold text-[#5C636A]">
                  Paid ₹
                  <input
                    type="number"
                    value={row.grossPay}
                    onChange={(e) => handlePreviewFieldChange(idx, 'grossPay', e.target.value)}
                    className="mt-0.5 w-full rounded border border-[#DDD5C9] bg-white px-1.5 py-1 text-xs font-bold text-[#14191D]"
                  />
                </label>
                <label className="font-semibold text-[#5C636A]">
                  Dist km
                  <input
                    type="number"
                    step="0.1"
                    value={row.distanceKm}
                    onChange={(e) => handlePreviewFieldChange(idx, 'distanceKm', e.target.value)}
                    className="mt-0.5 w-full rounded border border-[#DDD5C9] bg-white px-1.5 py-1 text-xs font-bold text-[#14191D]"
                  />
                </label>
                <label className="font-semibold text-[#5C636A]">
                  Cut ₹
                  <input
                    type="number"
                    value={row.deduction}
                    onChange={(e) => handlePreviewFieldChange(idx, 'deduction', e.target.value)}
                    className="mt-0.5 w-full rounded border border-[#DDD5C9] bg-white px-1.5 py-1 text-xs font-bold text-[#14191D]"
                  />
                </label>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={handleConfirmExtracted}
            className="w-full rounded-lg bg-[#0F6B5D] py-2 text-xs font-bold text-white hover:bg-[#0B5449]"
          >
            Use {extractedPreview.length} extracted trips
          </button>
        </div>
      )}

      <form onSubmit={handleQuickAddSubmit} className="rounded-xl border border-[#EFE9E0] bg-[#FAF7F2] p-3">
        <p className="text-[11px] font-bold text-[#5C636A]">Or type a single trip manually</p>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          <input
            type="number"
            aria-label="Manual trip payout in rupees"
            placeholder="Paid ₹"
            value={manualGross}
            onChange={(e) => setManualGross(e.target.value)}
            className="rounded-lg border border-[#DDD5C9] bg-white px-2 py-1.5 text-xs font-bold"
          />
          <input
            type="number"
            step="0.1"
            aria-label="Manual trip distance in kilometers"
            placeholder="Km"
            value={manualKm}
            onChange={(e) => setManualKm(e.target.value)}
            className="rounded-lg border border-[#DDD5C9] bg-white px-2 py-1.5 text-xs font-bold"
          />
          <input
            type="number"
            aria-label="Manual trip platform deduction in rupees"
            placeholder="Cut ₹"
            value={manualDeduction}
            onChange={(e) => setManualDeduction(e.target.value)}
            className="rounded-lg border border-[#DDD5C9] bg-white px-2 py-1.5 text-xs font-bold"
          />
        </div>
        <button
          type="submit"
          className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-[#14191D] bg-white py-1.5 text-xs font-bold text-[#14191D] hover:bg-slate-50"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add trip
        </button>
      </form>
    </div>
  );
}
