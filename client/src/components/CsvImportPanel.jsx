import { useRef, useState } from 'react';
import { Upload, FileSpreadsheet } from 'lucide-react';
import { parseTripsCsv, SAMPLE_CSV_TEMPLATE } from '../engine/parseTripsCsv';

const MAX_CSV_BYTES = 2 * 1024 * 1024;

/**
 * CSV upload and paste panel for bulk trip import.
 */
export default function CsvImportPanel({ onImportTrips }) {
  const [csvText, setCsvText] = useState('');
  const [csvError, setCsvError] = useState('');
  const csvFileRef = useRef(null);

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
    if (file.size > MAX_CSV_BYTES) {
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

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => csvFileRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD5C9] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-bold text-[#14191D] hover:bg-[#F3EDE3]"
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          Upload .csv
        </button>
        <button
          type="button"
          onClick={handleUseExampleCsv}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#0F6B5D] hover:underline"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
          Try example CSV
        </button>
        <input
          ref={csvFileRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleCsvFileUpload}
          aria-label="Upload trips CSV file"
          className="hidden"
        />
      </div>

      <label htmlFor="csvPasteInput" className="sr-only">
        Paste CSV rows
      </label>
      <textarea
        id="csvPasteInput"
        rows={4}
        value={csvText}
        onChange={(e) => setCsvText(e.target.value)}
        placeholder="Paste CSV: day,time,platform,grossPay,distanceKm,activeMins,deduction"
        className="w-full rounded-xl border border-[#DDD5C9] bg-[#FAF7F2] p-2.5 font-mono text-[11px] text-[#14191D] focus:border-[#0F6B5D] focus:bg-white focus:outline-none"
      />

      {csvError && (
        <p role="alert" className="text-xs font-semibold text-[#B93C10]">
          {csvError}
        </p>
      )}

      <button
        type="button"
        onClick={() => handleParseCsv(csvText)}
        className="w-full rounded-xl border border-[#14191D] bg-white py-2 text-xs font-bold text-[#14191D] hover:bg-[#FAF7F2]"
      >
        Import pasted CSV
      </button>
    </div>
  );
}
