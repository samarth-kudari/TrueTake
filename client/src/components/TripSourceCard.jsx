import { useRef, useState } from 'react';
import { Upload, FileSpreadsheet, Camera, Loader2, Plus } from 'lucide-react';
import { parseTripsCsv, SAMPLE_CSV_TEMPLATE } from '../engine/parseTripsCsv';

/**
 * Trip input selector card (Left Panel, bottom) + primary Terracotta CTA button.
 * Phase 3: Adds Gemini multimodal screenshot extraction with editable review
 * and manual quick-add fallback.
 */
export default function TripSourceCard({
  activeTab,
  onSelectTab,
  tripCount,
  onLoadSampleWeek,
  onImportTrips,
  onAddManualTrip,
  onAnalyze,
}) {
  const [csvText, setCsvText] = useState('');
  const [csvError, setCsvError] = useState('');
  const csvFileRef = useRef(null);

  // Screenshot extraction state
  const screenshotFileRef = useRef(null);
  const [platformHint, setPlatformHint] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractNotice, setExtractNotice] = useState('');
  const [extractedPreview, setExtractedPreview] = useState([]);

  // Manual quick-add fallback state
  const [manualGross, setManualGross] = useState('');
  const [manualKm, setManualKm] = useState('');
  const [manualDeduction, setManualDeduction] = useState('');

  const tabs = [
    { id: 'screenshots', label: 'Screenshots' },
    { id: 'csv', label: 'CSV' },
    { id: 'sample', label: 'Sample week' },
  ];

  function handleTabClick(tabId) {
    setCsvError('');
    setExtractNotice('');
    onSelectTab(tabId);
  }

  function handleParseCsv(textToParse) {
    const { trips, error } = parseTripsCsv(textToParse);
    if (error) {
      setCsvError(error);
      return;
    }
    setCsvError('');
    onImportTrips(trips, 'Imported from CSV');
  }

  function handleCsvFileUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setCsvError('CSV file is too large (max 2 MB).');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setCsvText(content);
      handleParseCsv(content);
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  function handleUseExampleCsv() {
    setCsvText(SAMPLE_CSV_TEMPLATE);
    handleParseCsv(SAMPLE_CSV_TEMPLATE);
  }

  function handleScreenshotUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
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
              'No GEMINI_API_KEY configured or no trips detected — add trips manually below.'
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

  function handleQuickAddSubmit(e) {
    e.preventDefault();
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
      deduction: Number(manualDeduction) || 0,
    });
    setManualGross('');
    setManualKm('');
    setManualDeduction('');
    setExtractNotice('Added 1 trip to your active list.');
  }

  return (
    <div className="space-y-3.5">
      <div className="rounded-2xl border border-[#E7E0D6] bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-[#14191D]">Your trips</h2>

        {/* Segmented 3-way pill selector */}
        <div
          role="tablist"
          aria-label="Trip import method"
          className="mt-3 grid grid-cols-3 gap-1.5"
        >
          {tabs.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleTabClick(tab.id)}
                className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                  isSelected
                    ? 'border-[#14191D] bg-[#14191D] text-white'
                    : 'border-[#DDD5C9] bg-white text-[#3C4248] hover:bg-[#FAF7F2]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        <div className="mt-3.5">
          {activeTab === 'sample' && (
            <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-[#FAF7F2] px-3.5 py-4 text-center">
              <p className="text-xs font-medium text-[#5C636A]">
                {tripCount > 0
                  ? `${tripCount} trips currently loaded. You can load the 21-trip illustrative sample week anytime.`
                  : 'Test TrueTake instantly with 21 clearly labeled illustrative sample trips.'}
              </p>
              <button
                type="button"
                onClick={onLoadSampleWeek}
                className="mt-2.5 rounded-xl bg-[#14191D] px-4 py-2 text-xs font-bold text-white hover:bg-[#273038]"
              >
                Load sample week (21 trips)
              </button>
            </div>
          )}

          {activeTab === 'csv' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => csvFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD5C9] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-bold text-[#14191D] hover:bg-[#F3EDE3]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload .csv
                </button>
                <button
                  type="button"
                  onClick={handleUseExampleCsv}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0F6B5D] hover:underline"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Try example CSV
                </button>
                <input
                  ref={csvFileRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvFileUpload}
                  className="hidden"
                />
              </div>

              <textarea
                rows={4}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="Paste CSV: day,time,platform,grossPay,distanceKm,activeMins,deduction"
                className="w-full rounded-xl border border-[#DDD5C9] bg-[#FAF7F2] p-2.5 font-mono text-[11px] text-[#14191D] focus:border-[#0F6B5D] focus:bg-white focus:outline-none"
              />

              {csvError && (
                <p className="text-xs font-semibold text-[#B93C10]">{csvError}</p>
              )}

              <button
                type="button"
                onClick={() => handleParseCsv(csvText)}
                className="w-full rounded-xl border border-[#14191D] bg-white py-2 text-xs font-bold text-[#14191D] hover:bg-[#FAF7F2]"
              >
                Import pasted CSV
              </button>
            </div>
          )}

          {activeTab === 'screenshots' && (
            <div className="space-y-3">
              <input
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
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Reading screenshot with Gemini…
                  </>
                ) : (
                  <>
                    <Camera className="h-4 w-4" />
                    Upload earnings screenshot (PNG / JPG)
                  </>
                )}
              </button>
              <input
                ref={screenshotFileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleScreenshotUpload}
                className="hidden"
              />

              {extractNotice && (
                <p className="rounded-lg bg-[#FBF0D9] px-3 py-2 text-xs font-semibold text-[#8A5600]">
                  {extractNotice}
                </p>
              )}

              {/* Editable review for Gemini extracted rows */}
              {extractedPreview.length > 0 && (
                <div className="space-y-2 rounded-xl border border-[#E7E0D6] bg-[#FAF7F2] p-3">
                  <p className="text-xs font-bold text-[#14191D]">
                    Verify extracted numbers:
                  </p>
                  <div className="max-h-40 space-y-2 overflow-y-auto">
                    {extractedPreview.map((row, idx) => (
                      <div key={row.id} className="grid grid-cols-3 gap-1.5 text-[11px]">
                        <label className="font-semibold text-[#5C636A]">
                          Paid ₹
                          <input
                            type="number"
                            value={row.grossPay}
                            onChange={(e) =>
                              handlePreviewFieldChange(idx, 'grossPay', e.target.value)
                            }
                            className="mt-0.5 w-full rounded border border-[#DDD5C9] bg-white px-1.5 py-1 text-xs font-bold text-[#14191D]"
                          />
                        </label>
                        <label className="font-semibold text-[#5C636A]">
                          Dist km
                          <input
                            type="number"
                            step="0.1"
                            value={row.distanceKm}
                            onChange={(e) =>
                              handlePreviewFieldChange(idx, 'distanceKm', e.target.value)
                            }
                            className="mt-0.5 w-full rounded border border-[#DDD5C9] bg-white px-1.5 py-1 text-xs font-bold text-[#14191D]"
                          />
                        </label>
                        <label className="font-semibold text-[#5C636A]">
                          Cut ₹
                          <input
                            type="number"
                            value={row.deduction}
                            onChange={(e) =>
                              handlePreviewFieldChange(idx, 'deduction', e.target.value)
                            }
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

              {/* Manual quick-add fallback */}
              <form
                onSubmit={handleQuickAddSubmit}
                className="rounded-xl border border-[#EFE9E0] bg-[#FAF7F2] p-3"
              >
                <p className="text-[11px] font-bold text-[#5C636A]">
                  Or type a single trip manually
                </p>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  <input
                    type="number"
                    placeholder="Paid ₹"
                    value={manualGross}
                    onChange={(e) => setManualGross(e.target.value)}
                    className="rounded-lg border border-[#DDD5C9] bg-white px-2 py-1.5 text-xs font-bold"
                  />
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Km"
                    value={manualKm}
                    onChange={(e) => setManualKm(e.target.value)}
                    className="rounded-lg border border-[#DDD5C9] bg-white px-2 py-1.5 text-xs font-bold"
                  />
                  <input
                    type="number"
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
                  <Plus className="h-3.5 w-3.5" />
                  Add trip
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Primary Terracotta CTA */}
      <button
        type="button"
        onClick={onAnalyze}
        disabled={tripCount === 0}
        className="w-full rounded-2xl bg-[#B93C10] px-5 py-3.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#9E320C] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#D6CEC2] disabled:text-[#6B7280]"
      >
        {tripCount === 0
          ? 'Add at least 1 trip above to analyse'
          : `Show my real hourly pay (${tripCount} trips)`}
      </button>
    </div>
  );
}
