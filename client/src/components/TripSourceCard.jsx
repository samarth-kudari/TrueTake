import CsvImportPanel from './CsvImportPanel';
import ScreenshotImportPanel from './ScreenshotImportPanel';

const TABS = [
  { id: 'screenshots', label: 'Screenshots' },
  { id: 'csv', label: 'CSV' },
  { id: 'sample', label: 'Sample week' },
];

/**
 * Trip input selector card with accessible keyboard-navigable tabs
 * and the primary Terracotta CTA button.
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
  function handleTabKeyDown(event, index) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const nextIndex =
      event.key === 'ArrowRight'
        ? (index + 1) % TABS.length
        : (index - 1 + TABS.length) % TABS.length;
    onSelectTab(TABS[nextIndex].id);
  }

  return (
    <div className="space-y-3.5">
      <div className="rounded-2xl border border-[#E7E0D6] bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-[#14191D]">Your trips</h2>

        <div
          role="tablist"
          aria-label="Trip import method"
          className="mt-3 grid grid-cols-3 gap-1.5"
        >
          {TABS.map((tab, idx) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`panel-${tab.id}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => onSelectTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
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

        <div
          id={`panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
          className="mt-3.5"
        >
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

          {activeTab === 'csv' && <CsvImportPanel onImportTrips={onImportTrips} />}

          {activeTab === 'screenshots' && (
            <ScreenshotImportPanel
              onImportTrips={onImportTrips}
              onAddManualTrip={onAddManualTrip}
            />
          )}
        </div>
      </div>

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
