import { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, Square, Camera, FileSpreadsheet, Play } from 'lucide-react';
import { DEFAULT_ASSUMPTIONS, VEHICLE_PRESETS } from './config/vehiclePresets';
import { SAMPLE_WEEK } from './data/sampleWeek';
import { calculateTrueTake, simulateSkipThreshold } from './engine/calcTrueTake';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import Header from './components/Header';
import AssumptionsCard from './components/AssumptionsCard';
import TripSourceCard from './components/TripSourceCard';
import ProcessingBanner from './components/ProcessingBanner';
import HeroRevealCard from './components/HeroRevealCard';
import WaterfallChart from './components/WaterfallChart';
import TripProfitList from './components/TripProfitList';
import WhatIfSlider from './components/WhatIfSlider';
import BestHoursCard from './components/BestHoursCard';
import ExplainerCard from './components/ExplainerCard';
import EarningsReceiptModal from './components/EarningsReceiptModal';

const STORAGE_KEY = 'truetake_assumptions_v1';

function buildLocalFallbackSummary(summary) {
  return `Your app payout looks like ₹${Math.round(summary.apparentHourly)}/hr, but after petrol, vehicle wear, and waiting time you really take home ₹${Math.round(summary.realHourly)}/hr. You spent ₹${Math.round(summary.fuelAndWear)} on fuel and wear, waited ${summary.unpaidIdleHours.toFixed(1)} unpaid hours, and took ${summary.losingCount} losing trips. Skipping trips under ₹${summary.thresholdPerKm}/km lifts your real pay to ₹${Math.round(summary.afterThresholdHourly)}/hr, especially during ${summary.bestBlock || 'peak hours'}.`;
}

export default function App() {
  const [assumptions, setAssumptions] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULT_ASSUMPTIONS, ...JSON.parse(saved) } : DEFAULT_ASSUMPTIONS;
    } catch {
      return DEFAULT_ASSUMPTIONS;
    }
  });

  // Start completely fresh with zero pre-loaded trips until the worker adds data or loads Sample Week
  const [trips, setTrips] = useState([]);
  const [activeTab, setActiveTab] = useState('screenshots');
  const [dataSourceLabel, setDataSourceLabel] = useState('');
  const [apiOnline, setApiOnline] = useState(false);

  // Live What-If slider threshold (₹/km)
  const [minPayPerKm, setMinPayPerKm] = useState(9);

  // 2-second staged animation state
  const [isProcessing, setIsProcessing] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const timersRef = useRef([]);

  // Phase 3: AI Explainer + Speech + Earnings Receipt
  const [language, setLanguage] = useState('English');
  const [explanation, setExplanation] = useState('');
  const [explanationSource, setExplanationSource] = useState('offline-deterministic');
  const [isExplaining, setIsExplaining] = useState(false);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);

  const { isSpeaking, voiceNotice, toggleSpeak, stopSpeaking } = useSpeechSynthesis();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(assumptions));
    } catch {
      // Ignore storage quota issues
    }
  }, [assumptions]);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => setApiOnline(data.status === 'ok'))
      .catch(() => setApiOnline(false));
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  function runStagedAnalysis() {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    stopSpeaking();

    setIsProcessing(true);
    setStageIndex(0);

    timersRef.current.push(
      setTimeout(() => setStageIndex(1), 650),
      setTimeout(() => setStageIndex(2), 1300),
      setTimeout(() => setIsProcessing(false), 1900)
    );
  }

  const handleVehicleChange = (vehicleId) => {
    const preset = VEHICLE_PRESETS[vehicleId];
    if (!preset) return;
    setAssumptions((prev) => ({
      ...prev,
      vehicleType: vehicleId,
      fuelPrice: preset.fuelPrice,
      mileage: preset.mileage,
      wearPerKm: preset.wearPerKm,
    }));
  };

  const handleFieldChange = (field, value) => {
    const numeric = Number(value);
    setAssumptions((prev) => ({
      ...prev,
      [field]: Number.isNaN(numeric) ? 0 : numeric,
    }));
  };

  const handleLoadSampleWeek = () => {
    setTrips(SAMPLE_WEEK.trips);
    setActiveTab('sample');
    setDataSourceLabel(SAMPLE_WEEK.label);
    setAssumptions((prev) => ({
      ...prev,
      hoursLoggedIn: SAMPLE_WEEK.hoursLoggedIn,
    }));
    runStagedAnalysis();
  };

  const handleImportTrips = (importedTrips, sourceLabel) => {
    setTrips(importedTrips);
    setDataSourceLabel(sourceLabel);
    runStagedAnalysis();
  };

  const handleAddManualTrip = (newTrip) => {
    setTrips((prev) => [...prev, newTrip]);
    setDataSourceLabel('Worker-entered trips');
  };

  const handleUpdateTrip = (tripId, patch) => {
    setTrips((prev) =>
      prev.map((t) => (t.id === tripId ? { ...t, ...patch } : t))
    );
  };

  const handleDeleteTrip = (tripId) => {
    setTrips((prev) => prev.filter((t) => t.id !== tripId));
  };

  const handleStartFresh = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    stopSpeaking();
    setIsProcessing(false);
    setTrips([]);
    setDataSourceLabel('');
    setExplanation('');
    setIsReceiptOpen(false);
    setAssumptions(DEFAULT_ASSUMPTIONS);
    setMinPayPerKm(9);
  };

  const report = useMemo(
    () => calculateTrueTake(trips, assumptions),
    [trips, assumptions]
  );

  const simulation = useMemo(
    () => simulateSkipThreshold(report.enrichedTrips, assumptions, minPayPerKm),
    [report.enrichedTrips, assumptions, minPayPerKm]
  );

  const bestBlock = useMemo(() => {
    if (!report.bestHours || report.bestHours.length === 0) return 'Dinner (7–11)';
    return [...report.bestHours].sort((a, b) => b.netPerActiveHour - a.netPerActiveHour)[0]
      .timeBlock;
  }, [report.bestHours]);

  // Fetch 3-sentence plain-language explanation (Gemini when configured, deterministic fallback otherwise)
  useEffect(() => {
    if (trips.length === 0) {
      setExplanation('');
      return;
    }

    const summaryPayload = {
      apparentHourly: report.hourly.apparent,
      realHourly: report.hourly.realTakeHome,
      fuelAndWear: report.totals.fuel + report.totals.wear,
      deductions: report.totals.deductions,
      unpaidIdleHours: report.totals.unpaidIdleHours,
      losingCount: report.losingCount,
      thresholdPerKm: minPayPerKm,
      afterThresholdHourly: simulation.afterHourly,
      bestBlock,
    };

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsExplaining(true);
      try {
        const res = await fetch('/api/ai/explain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ summary: summaryPayload, language }),
          signal: controller.signal,
        });
        const data = await res.json();
        if (data?.text) {
          setExplanation(data.text);
          setExplanationSource(data.source || 'offline-deterministic');
        } else {
          setExplanation(buildLocalFallbackSummary(summaryPayload));
          setExplanationSource('offline-deterministic');
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setExplanation(buildLocalFallbackSummary(summaryPayload));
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
  }, [
    trips.length,
    report.hourly.apparent,
    report.hourly.realTakeHome,
    report.totals.fuel,
    report.totals.wear,
    report.totals.deductions,
    report.totals.unpaidIdleHours,
    report.losingCount,
    minPayPerKm,
    simulation.afterHourly,
    bestBlock,
    language,
  ]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-24 text-[#14191D] lg:pb-12">
      <Header
        dataSourceLabel={dataSourceLabel}
        hasTrips={trips.length > 0}
        apiOnline={apiOnline}
        onStartFresh={handleStartFresh}
      />

      {/* Main workspace hidden when printing the 1-page receipt */}
      <main className="no-print mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* LEFT PANEL: Assumptions + Trip Source + CTA */}
        <aside className="space-y-4 lg:col-span-4" aria-label="Inputs and assumptions">
          <AssumptionsCard
            assumptions={assumptions}
            onVehicleChange={handleVehicleChange}
            onFieldChange={handleFieldChange}
            costsPerKm={report.costsPerKm}
          />
          <TripSourceCard
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            tripCount={trips.length}
            onLoadSampleWeek={handleLoadSampleWeek}
            onImportTrips={handleImportTrips}
            onAddManualTrip={handleAddManualTrip}
            onAnalyze={runStagedAnalysis}
          />
        </aside>

        {/* RIGHT PANEL: Staged Animation OR Clean Empty State OR Full Interactive Output */}
        <section className="space-y-5 lg:col-span-8" aria-label="Earnings breakdown">
          {isProcessing ? (
            <ProcessingBanner stageIndex={stageIndex} />
          ) : trips.length === 0 ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D6CEC2] bg-white p-8 text-center sm:p-12">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#14191D] text-lg font-extrabold text-[#F5A623]">
                ₹
              </div>
              <h2 className="mt-4 text-xl font-extrabold text-[#14191D] sm:text-2xl">
                Ready to see your real take-home pay
              </h2>
              <p className="mt-2 max-w-md text-sm text-[#5C636A]">
                No sample or random numbers are loaded. Upload an earnings screenshot, import a CSV,
                type a trip manually, or test with our labeled sample week.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('screenshots')}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#DDD5C9] bg-[#FAF7F2] px-4 py-2.5 text-sm font-bold text-[#14191D] hover:bg-[#F3EDE3]"
                >
                  <Camera className="h-4 w-4 text-[#0F6B5D]" />
                  Upload screenshots
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('csv')}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#DDD5C9] bg-[#FAF7F2] px-4 py-2.5 text-sm font-bold text-[#14191D] hover:bg-[#F3EDE3]"
                >
                  <FileSpreadsheet className="h-4 w-4 text-[#0F6B5D]" />
                  Import CSV
                </button>
                <button
                  type="button"
                  onClick={handleLoadSampleWeek}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#B93C10] px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#9E320C]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Load sample week
                </button>
              </div>
            </div>
          ) : (
            <>
              <HeroRevealCard hourly={report.hourly} />

              <WaterfallChart waterfall={report.waterfall} totals={report.totals} />

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <TripProfitList
                  trips={report.enrichedTrips}
                  losingCount={report.losingCount}
                  onUpdateTrip={handleUpdateTrip}
                  onDeleteTrip={handleDeleteTrip}
                />
                <WhatIfSlider
                  minPayPerKm={minPayPerKm}
                  onChangeMinPayPerKm={setMinPayPerKm}
                  simulation={simulation}
                />
              </div>

              <BestHoursCard bestHours={report.bestHours} />

              <ExplainerCard
                explanation={explanation}
                explanationSource={explanationSource}
                isExplaining={isExplaining}
                language={language}
                onChangeLanguage={(lang) => {
                  stopSpeaking();
                  setLanguage(lang);
                }}
                isSpeaking={isSpeaking}
                voiceNotice={voiceNotice}
                onToggleSpeak={() => toggleSpeak(explanation, language)}
                onOpenReceipt={() => setIsReceiptOpen(true)}
              />
            </>
          )}
        </section>
      </main>

      {/* Mobile Sticky Bottom Action Bar matching PDF 1: [ Listen ] [ Get earnings receipt ] */}
      {trips.length > 0 && !isProcessing && (
        <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-[#E7E0D6] bg-[#FAF7F2]/95 px-4 py-3 backdrop-blur-xs lg:hidden">
          <div className="mx-auto grid max-w-md grid-cols-12 gap-3">
            <button
              type="button"
              onClick={() => toggleSpeak(explanation, language)}
              disabled={!explanation || isExplaining}
              className="col-span-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDD5C9] bg-white px-3 py-3 text-sm font-bold text-[#14191D] shadow-xs disabled:opacity-50"
            >
              {isSpeaking ? (
                <>
                  <Square className="h-4 w-4 fill-current text-[#B93C10]" />
                  Stop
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
              onClick={() => setIsReceiptOpen(true)}
              className="col-span-8 rounded-xl bg-[#B93C10] px-4 py-3 text-sm font-bold text-white shadow-xs hover:bg-[#9E320C]"
            >
              Get earnings receipt
            </button>
          </div>
        </div>
      )}

      {/* Print-Ready One-Page Earnings Receipt Modal */}
      <EarningsReceiptModal
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        report={report}
        assumptions={assumptions}
        dataSourceLabel={dataSourceLabel}
        simulation={simulation}
        minPayPerKm={minPayPerKm}
      />
    </div>
  );
}
