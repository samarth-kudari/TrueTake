# TrueTake — Your Real Take-Home Pay

> **Live App:** https://truetake-coral.vercel.app/
> **One-liner:** Gig workers see a big daily payout, but nobody shows them what they actually take home per hour after petrol, vehicle wear, waiting time, and platform deductions. **TrueTake** makes that number visible in seconds, shows which trips and hours are worth taking, and generates a print-ready Earnings Receipt.

---

## Chosen Vertical

- **Challenge:** PromptWars | Build Solutions That Matter
- **Vertical / Beneficiary:** **Gig Economy & Delivery / Ride-Hailing Workers** (making real net hourly earnings transparent in the moment without scraping or GPS tracking).

---

## Problem Statement

Delivery and ride-hailing gig workers in India make fast accept/reject decisions under time pressure while looking only at gross trip payouts shown inside platform apps. Those headline numbers hide:
- **Fuel burn** across pickup + drop distances
- **Vehicle wear and maintenance** (`₹/km` depreciation, tyres, servicing)
- **Platform deductions** (commissions, payout fees, TDS)
- **Unpaid idle/waiting time** between orders while logged into the app

As a result, many long-distance or low-fare trips actually **lose money**, and workers underestimate how much below local minimum wage their true hourly take-home falls.

---

## Solution Overview

### Approach and Logic
TrueTake separates **deterministic financial math** from **scoped AI assistance** so workers never receive hallucinated rupee calculations:
- **Deterministic Core Math ([`calcTrueTake.js`](client/src/engine/calcTrueTake.js)):** Pure functions compute fuel cost per km (`fuelPrice / mileage`), wear per km, per-trip net profit (`grossPay - deduction - fuelCost - wearCost`), unpaid idle time (`hoursLoggedIn - activeHours`), shift block efficiency (`computeBestHours`), and live threshold filtering (`simulateSkipThreshold`).
- **Scoped Multimodal & Plain-Language AI ([`geminiService.js`](server/src/services/geminiService.js) + [`groqService.js`](server/src/services/groqService.js)):** Gemini (`gemini-3.5-flash-lite`) parses unstructured payout screenshots into an editable review table and writes a 3-sentence plain-language summary, with Groq (`openai/gpt-oss-20b`) and a deterministic offline explainer ([`fallbackExplainer.js`](server/src/services/fallbackExplainer.js)) as resilient fallbacks.

### How the Solution Works
1. **Input (Left Panel):** Workers adjust vehicle/cost assumptions (saved in `localStorage`) and load trips via **Screenshots** (Gemini OCR + manual quick-add), **CSV upload/paste**, or the clearly labeled **Sample week (21 trips)**.
2. **Process (~2s Staged Analysis):** Visual progress (`Reading trips → Calculating costs → Finding patterns`) executes the deterministic engine and prepares the plain-language explanation.
3. **Output (Right Panel):** Reveals **Hero Card** (`App payout ₹/hr → Real take-home ₹/hr`), **Waterfall Chart**, **Red/Green Trip List** (with inline edit/delete), live **What-If Slider** (*"Skip trips under ₹X/km"*), **Best Hours** chart, multilingual **Listen** read-aloud (Web Speech API), and a 1-page printable **Earnings Receipt (PDF)**.

## Assumptions Made

Every assumption is explicitly displayed and user-editable in the UI ([`vehiclePresets.js`](client/src/config/vehiclePresets.js)):
- **Petrol Bike / Scooter (Default):** `₹105/L` petrol, `45 km/L` mileage (`₹2.33/km` fuel), `₹1.50/km` wear & tear, `48` logged-in hours/week, `₹120/hr` minimum wage reference, and `5%` fallback platform cut when per-trip deductions aren't explicitly provided.
- **Alternative Vehicle Presets:** Electric Scooter (`₹25/charge`, `75 km/charge`, `₹1.10/km` wear), Auto / 3-Wheeler CNG (`₹80/kg`, `28 km/kg`, `₹2.50/km` wear), and Cab / Car (`₹95/unit`, `18 km/unit`, `₹4.00/km` wear).
- **Sample Data Disclosure:** Sample trips ([`sampleWeek.js`](client/src/data/sampleWeek.js)) are illustrative only and labeled `"Sample week, not real platform data"`—never presented as live platform claims.

---

## Key Features

- **Editable Vehicle & Wage Assumptions:** Presets for Petrol Bike/Scooter, Electric Scooter, Auto/3-Wheeler (CNG), and Cab/Car, with all inputs editable and saved locally in `localStorage`.
- **Three Flexible Trip Inputs:**
  - **Screenshots (Gemini Multimodal AI):** Upload Swiggy/Zomato/Uber/Ola/Rapido/Porter payout screenshots; Gemini extracts trips into an editable review table, with a manual quick-add fallback.
  - **CSV Import:** Upload a `.csv` file, paste CSV text, or load a 1-click example CSV.
  - **Sample Week (Demo Mode):** 21 clearly labeled illustrative trips including realistic profitable peak orders and hidden money-losers.
- **2-Second Staged Analysis:** Visual progress (`Reading trips → Calculating costs → Finding patterns`) before revealing the breakdown.
- **Hero Reveal Card:** High-contrast comparison — `"You think you earn ₹X/hr → You really take home ₹Y/hr"` plus `"% lost to costs and idle time"`.
- **Waterfall Breakdown Chart:** Visualizes `Gross → Platform cut → Fuel → Vehicle wear → Take-home` (stepped vertical waterfall on desktop, horizontal bars on mobile).
- **Red/Green Trip Profitability List:** Flags trips that cost more than they paid (`−₹ net`) and lets workers edit or delete any row live.
- **Interactive What-If Slider:** `"Skip trips paying under ₹X per km"` recalculates skipped trips and real hourly pay in real time.
- **Best Hours to Work Chart:** Compares real net take-home per active hour across Morning, Lunch, Afternoon, and Dinner blocks.
- **3-Sentence Plain-Language Explainer + Free Voice Read-Aloud:** Generates a 3-sentence takeaway in English, Hindi, Kannada, Marathi, Tamil, or Telugu (via Gemini with a clearly separated deterministic offline fallback) and reads it aloud using the browser's free Web Speech API.
- **One-Page Earnings Receipt:** Print-ready / Save-as-PDF summary modal with complete income/cost ledger, vehicle assumptions, and shift efficiency notes.

---

## System Architecture

```mermaid
flowchart LR
    U["Gig Worker (Mobile / Desktop)"] -->|"1. Edit assumptions & load trips"| UI["React + Tailwind Frontend (Vite)"]
    UI -->|"CSV / Sample Week / Manual Trips"| ENG["Deterministic Math Engine (calcTrueTake.js)"]
    UI -->|"POST /api/ai/extract-screenshot"| API["Express Backend Proxy (server/src/index.js)"]
    UI -->|"POST /api/ai/explain"| API
    API -->|"GEMINI_API_KEY configured"| GEM["Google Gemini API (@google/genai)"]
    API -->|"No key or API unavailable"| FB["Offline Deterministic Fallback (fallbackExplainer.js)"]
    ENG -->|"Waterfall, Red/Green Trips, What-If, Best Hours"| UI
    UI -->|"Read aloud (Web Speech API)"| SPK["Browser Speech Synthesis"]
    UI -->|"window.print()"| PDF["One-Page Earnings Receipt (PDF)"]
```

### Modular Folder Structure

```text
TrueTake/
├── .env.example                 # Environment variable template (no secrets committed)
├── .gitignore                   # Ignores .env, node_modules, dist, logs
├── package.json                 # Root workspace scripts (postinstall, dev, test, build)
├── vercel.json                  # Vercel Services routing (/api/* -> Express, /* -> Vite)
├── client/                      # React + Vite + Tailwind frontend
│   └── src/
│       ├── config/vehiclePresets.js
│       ├── data/sampleWeek.js
│       ├── utils/formatCurrency.js
│       ├── engine/
│       │   ├── calcTrueTake.js
│       │   ├── calcTrueTake.test.mjs
│       │   ├── fallbackSummary.js
│       │   └── parseTripsCsv.js
│       ├── hooks/
│       │   ├── useExplanation.js
│       │   └── useSpeechSynthesis.js
│       └── components/
│           ├── Header.jsx
│           ├── AssumptionsCard.jsx
│           ├── TripSourceCard.jsx
│           ├── CsvImportPanel.jsx
│           ├── ScreenshotImportPanel.jsx
│           ├── ProcessingBanner.jsx
│           ├── HeroRevealCard.jsx
│           ├── WaterfallChart.jsx
│           ├── TripProfitList.jsx
│           ├── WhatIfSlider.jsx
│           ├── BestHoursCard.jsx
│           ├── ExplainerCard.jsx
│           └── EarningsReceiptModal.jsx
└── server/                      # Node + Express API proxy
    └── src/
        ├── app.js
        ├── index.js
        ├── server.test.mjs
        ├── config/env.js
        ├── middleware/rateLimit.js
        ├── routes/
        │   ├── health.js
        │   └── ai.js
        └── services/
            ├── explanationPrompt.js
            ├── geminiService.js
            ├── groqService.js
            └── fallbackExplainer.js
```

---

## Tech Stack

- **Frontend:** React 19, Vite 7, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide Icons, Noto Sans + Indic script typography, Browser Web Speech API, `localStorage`
- **Backend:** Node.js, Express 4, `@google/genai` (Gemini `gemini-3.5-flash-lite` default), `dotenv`, `cors`
- **Testing:** Node built-in test runner (`node --test`) for deterministic calculation and CSV parsing verification

---

## Setup Instructions

### 1. Clone & Install Dependencies

```bash
npm run install:all
```

*(If your network uses a local/corporate root CA certificate on Node 26+, run `$env:NODE_OPTIONS="--use-system-ca"; npm run install:all` in PowerShell.)*

### 2. Configure Environment Variables

Copy `.env.example` to `.env` in the project root:

```bash
cp .env.example .env
```

Edit `.env` and add your Google Gemini API key (optional — the deterministic engine, CSV import, Sample Week, What-If slider, Web Speech audio, and Earnings Receipt also run offline via the cleanly separated fallback):

```env
PORT=3001
CLIENT_ORIGIN=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

### 3. Run Locally

```bash
npm run dev
```

- **Web App:** `http://localhost:5173`
- **API Health Check:** `http://localhost:3001/api/health`

### 4. Run Tests & Production Build

```bash
npm test
npm run build
```

---

## Constraint Compliance & Guardrails

| Requirement / Guardrail | Implementation Status |
| :--- | :--- |
| **No Swiggy/Zomato/Uber/Ola scraping or login** | Compliant — uses screenshots, CSV upload/paste, or illustrative Sample Week only. |
| **No GPS or background trip tracking** | Compliant — zero location permissions or background listeners. |
| **No user accounts, leaderboards, or tax/loan scoring** | Compliant — zero-bloat single-screen tool using `localStorage` only. |
| **Every assumption visible & editable** | Compliant — vehicle type, fuel price, mileage, wear `₹/km`, logged-in hours, and min-wage target are all editable. |
| **Demo data honestly labeled** | Compliant — header badge and data label explicitly state `Sample week, not real platform data`. |
| **No hardcoded API keys** | Compliant — secrets read exclusively on the backend via `dotenv`; `.gitignore` excludes `.env`. |
| **Real AI + cleanly separated fallback** | Compliant — `@google/genai` lives in `server/src/services/geminiService.js`; Groq backup in `groqService.js`; deterministic offline summary in `fallbackExplainer.js`. |
| **Accessibility & Inclusive UX** | Compliant — high-contrast palette, `Noto Sans` + Devanagari/Kannada/Tamil/Telugu fonts, semantic ARIA labels, keyboard-accessible `<dialog>`, and free Web Speech audio read-aloud. |
| **Security & Efficiency** | Compliant — Express security headers (`X-Frame-Options`, `nosniff`, `Permissions-Policy`), strict CORS, 30 req/min IP rate limiter, prompt/MIME allowlisting, and 0 `npm audit` vulnerabilities. |
| **Automated Testing** | Compliant — `npm test` runs 8 unit/security tests across deterministic math, CSV sanitization, prompt guards, and rate limiting. |

---

## Real-World Impact & Scalability

- **Immediate Financial Clarity:** Helps India's millions of delivery and ride-hailing partners identify money-losing trips (`₹/km` below running cost) and shift hours toward high-yield time blocks.
- **Portable Worker Evidence:** The printable one-page **Earnings Receipt** gives gig workers structured documentation of gross pay, deductions, and vehicle expenses for platform comparisons, fee disputes, or micro-credit verification.
- **Scalable Architecture:** Because all heavy calculations run deterministically on the client and only screenshot OCR/short explanations hit the stateless Express + Gemini endpoint, TrueTake can serve thousands of workers with minimal API cost and works reliably even on flaky mobile connections.
- **Future Roadmap:** Opt-in GPS shift logging (with explicit worker consent), cooperative anonymized city benchmarks, and vernacular WhatsApp receipt sharing.
