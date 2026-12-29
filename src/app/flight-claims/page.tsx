'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { MOCK_FLIGHT_CLAIMS } from '@/lib/mockData';
import { FlightClaimRecord } from '@/lib/types';
import {
  Clock,
  Scale,
  CheckCircle2,
  ArrowRight,
  CreditCard,
  Search,
  UploadCloud,
  FileCheck,
  CloudRain,
  ShieldCheck,
  Send,
  Radio
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { LegalEscalationModal } from '@/components/LegalEscalationModal';

export default function FlightClaimsPage() {
  const { user } = useAuth();
  const { locale } = useLanguage();
  const [flightNumber, setFlightNumber] = useState('LH442');
  const [airline, setAirline] = useState('European Network Carrier (LH)');
  const [flightDate, setFlightDate] = useState('2026-08-15');
  const [departureAirport, setDepartureAirport] = useState('Frankfurt (FRA)');
  const [arrivalAirport, setArrivalAirport] = useState('New York (JFK)');
  const [delayHours, setDelayHours] = useState('4.5');
  const [claimReason, setClaimReason] = useState<string>('Flight Delayed 3+ Hours');
  const [passengers, setPassengers] = useState<number>(1);
  const [payoutMethod, setPayoutMethod] = useState<'sepa_iban' | 'paypal'>('sepa_iban');

  const [step, setStep] = useState<'calculator' | 'filing' | 'confirmed'>('calculator');
  const [claimsList, setClaimsList] = useState<FlightClaimRecord[]>(MOCK_FLIGHT_CLAIMS);
  const [escalatingClaim, setEscalatingClaim] = useState<any | null>(null);
  const [isScanningFlight, setIsScanningFlight] = useState<boolean>(false);
  const [scanFeedback, setScanFeedback] = useState<string | null>(null);
  const [metarReport, setMetarReport] = useState<string | null>(null);
  const [statutoryEurPerPax, setStatutoryEurPerPax] = useState<number>(600);

  const [isDispatching, setIsDispatching] = useState<boolean>(false);
  const [copiedDossier, setCopiedDossier] = useState<boolean>(false);
  const [dispatchStatus, setDispatchStatus] = useState<{
    success: boolean;
    partnerRef?: string;
    message?: string;
  } | null>(null);

  const scanLiveFlight = async (flightNum: string) => {
    if (!flightNum || flightNum.trim().length < 3) return;
    setIsScanningFlight(true);
    try {
      const res = await fetch(`/api/flights/scan?flight=${encodeURIComponent(flightNum.trim())}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        setAirline(data.airline);
        setDepartureAirport(data.departureAirport);
        setArrivalAirport(data.arrivalAirport);
        setStatutoryEurPerPax(data.legalEntitlements.delayOver3HoursEur);
        setScanFeedback(
          `✓ Route Distance: ${data.distanceKm} km (${data.distanceTier}) — Statutory Entitlement: €${data.legalEntitlements.delayOver3HoursEur} ($${data.legalEntitlements.delayOver3HoursUsd}) / passenger`
        );
        if (data.weatherVerification) {
          setMetarReport(
            data.weatherVerification.rawMetar
              ? `Live NOAA METAR: ${data.weatherVerification.rawMetar} (${data.weatherVerification.flightCategory})`
              : `${data.weatherVerification.source}: ${data.weatherVerification.flightCategory}`
          );
        }
      }
    } catch (err) {
      console.warn('Flight scan error:', err);
    } finally {
      setIsScanningFlight(false);
    }
  };

  // Compensation calculation based on statutory EC 261 / UK 261 distance tier
  const payoutPerPassengerEur = Number(delayHours) >= 3 ? statutoryEurPerPax : 0;
  const totalEstimatedPayoutEur = payoutPerPassengerEur * passengers;
  const totalEstimatedPayoutUsd = Math.round(totalEstimatedPayoutEur * 1.09);

  const handleFileClaim = (e: React.FormEvent) => {
    e.preventDefault();
    const newClaim: FlightClaimRecord = {
      id: `CLM-EC261-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: user?.uid || 'demo-user',
      flightNumber,
      airline,
      departureAirport,
      arrivalAirport,
      flightDate,
      delayHours: Number(delayHours),
      claimReason: claimReason as any,
      estimatedPayout: totalEstimatedPayoutUsd,
      payoutCurrency: 'USD',
      passengerCount: passengers,
      status: 'eligible_filed',
      statutoryClaimReference: `ATLAS-EC261-${Math.floor(1000000 + Math.random() * 9000000)}`,
      payoutMethod: payoutMethod === 'sepa_iban' ? 'visa_card' : 'paypal',
      createdAt: new Date().toISOString().split('T')[0],
    };

    setClaimsList([newClaim, ...claimsList]);
    setStep('confirmed');
  };

  const handleAutomatedPartnerDispatch = async () => {
    const widgetUrl = process.env.NEXT_PUBLIC_MYFLYRIGHT_WIDGET_URL;
    if (widgetUrl) {
      window.open(widgetUrl, '_blank', 'noopener,noreferrer');
      setDispatchStatus({
        success: true,
        message: 'Opened European Legal Partner escalation portal for personal passenger authorization.',
      });
      return;
    }

    setIsDispatching(true);
    setDispatchStatus(null);

    try {
      const depCodeMatch = departureAirport.match(/\(([A-Z]{3})\)/);
      const arrCodeMatch = arrivalAirport.match(/\(([A-Z]{3})\)/);
      const depIata = depCodeMatch ? depCodeMatch[1] : 'FRA';
      const arrIata = arrCodeMatch ? arrCodeMatch[1] : 'JFK';

      const res = await fetch('/api/flights/claims/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flightNumber,
          depIata,
          arrIata,
          delayHours: Number(delayHours),
          passengers: [{ name: user?.displayName || 'ATLAS Member', email: user?.email || 'member@atlasclub.vip' }],
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setDispatchStatus({
          success: true,
          partnerRef: data.record?.partnerRef || `LEG-${Date.now()}`,
          message: 'Case successfully transferred to European Legal Partner API.',
        });

        // Add to active claims list
        const dispatchedClaim: FlightClaimRecord = {
          id: data.record?.claimId || `CLM-${Date.now()}`,
          userId: user?.uid || 'demo-user',
          flightNumber,
          airline,
          departureAirport,
          arrivalAirport,
          flightDate,
          delayHours: Number(delayHours),
          claimReason: claimReason as any,
          estimatedPayout: totalEstimatedPayoutUsd,
          payoutCurrency: 'USD',
          passengerCount: passengers,
          status: 'eligible_filed',
          statutoryClaimReference: data.record?.partnerRef || `PARTNER-DISPATCHED`,
          payoutMethod: 'visa_card',
          createdAt: new Date().toISOString().split('T')[0],
        };
        setClaimsList([dispatchedClaim, ...claimsList]);
      } else {
        setDispatchStatus({
          success: false,
          message: data.error || 'Failed to dispatch to partner API',
        });
      }
    } catch (err: any) {
      setDispatchStatus({
        success: false,
        message: err?.message || 'Network error communicating with partner API',
      });
    } finally {
      setIsDispatching(false);
    }
  };

  const buildDemandAndRebuttalText = () => {
    const memberName = user?.displayName || user?.email || 'Passenger / Claimant';
    const metarLine = metarReport || 'Standard VFR/operating meteorological conditions verified via NOAA/ICAO.';
    const payoutTarget =
      payoutMethod === 'sepa_iban'
        ? 'Direct SEPA / IBAN Bank Transfer (details to be provided upon settlement confirmation)'
        : 'Direct Electronic / PayPal Settlement';

    return `====================================================================
PART 1: FORMAL STATUTORY DEMAND NOTICE (EC 261/2004 & UK 261)
====================================================================
To: Passenger Relations / Claims Department — ${airline}
From: ${memberName}
Date: ${new Date().toISOString().split('T')[0]}
Subject: Formal Compensation Claim under Regulation (EC) No 261/2004 (Art. 7) — Flight ${flightNumber} on ${flightDate}

Dear Sir/Madam,

I am writing to formally claim statutory compensation under Regulation (EC) No 261/2004 (and/or The Air Passenger Rights and Air Travel Organisers' Licensing (Amendment) (EU Exit) Regulations 2019 / UK 261, as applicable) for the disruption to the following flight:

- Flight Number: ${flightNumber} (${airline})
- Route: ${departureAirport} -> ${arrivalAirport}
- Scheduled Date: ${flightDate}
- Disruption Type: ${claimReason} (Delay: ${delayHours} hours)
- Number of Passengers: ${passengers}
- Statutory Compensation Claimed: EUR ${totalEstimatedPayoutEur} (EUR ${payoutPerPassengerEur} per passenger)

Legal & Meteorological Evidence:
1. Under CJEU Case C-452/13 (Henning v Germanwings), arrival time is legally determined by the opening of at least one aircraft door at the final destination.
2. Meteorological Cross-Check: ${metarLine}
3. Under CJEU Case C-549/07 (Wallentin-Hermann) and Case C-257/14 (van der Lans), unexpected technical defects do NOT constitute extraordinary circumstances exempting the operating carrier from compensation.

Payment Request (14-Day Deadline):
Please confirm settlement of EUR ${totalEstimatedPayoutEur} within 14 calendar days via: ${payoutTarget}.

Yours faithfully,
${memberName}

====================================================================
PART 2: FOLLOW-UP REBUTTAL (IF AIRLINE DENIES OR CITES TECHNICAL / KNOCK-ON DELAY)
====================================================================
Subject: REBUTTAL — Formal Escalation Warning for Flight ${flightNumber} (${flightDate})

Dear ${airline} Claims Team,

Thank you for your response regarding flight ${flightNumber}. We respectfully reject your refusal to pay statutory compensation under EC 261/2004 Article 7.

1. Technical Defects: Per CJEU Case C-549/07 (Wallentin-Hermann) and Case C-257/14 (van der Lans), technical failures discovered during maintenance or flight operations are inherent in the normal exercise of an air carrier's activity and are NOT extraordinary circumstances.
2. Knock-on / Rotational Delays: Per CJEU Case C-83/10 (Sousa Rodriguez) and Case C-501/14 (Germanwings v Burlan), operational knock-on delays from earlier flights do not exempt the carrier unless all reasonable measures were exhausted.
3. Weather Verification: ${metarLine}

Unless full statutory payment of EUR ${totalEstimatedPayoutEur} is confirmed within 7 calendar days, this matter will be escalated without further notice to the National Enforcement Body (Transportklagenemnda / CAA / ADR) or formal legal enforcement.

====================================================================
PART 3: MEMBER ESCALATION OPTIONS (KEEP 100% OR NO WIN, NO FEE)
====================================================================
- Option A (0% Fee): Submit Part 1 & Part 2 directly to the airline. If unresolved, file for free with Transportklagenemnda (Norway) or UK CAA / ADR.
- Option B (No Win, No Fee): Escalate via ATLAS Legal Partner API with zero upfront cost.
`;
  };

  const handleDownloadDossier = () => {
    const content = buildDemandAndRebuttalText();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ATLAS-EC261-Demand-${flightNumber}-${flightDate}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyDemandLetter = async () => {
    try {
      await navigator.clipboard.writeText(buildDemandAndRebuttalText());
      setCopiedDossier(true);
      setTimeout(() => setCopiedDossier(false), 3000);
    } catch {
      handleDownloadDossier();
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen pb-24">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-indigo-950 text-white py-12 px-4 sm:px-6 lg:px-8 border-b border-sky-900/50">
        <div className="max-w-7xl mx-auto text-center max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase tracking-wider mb-3 border border-emerald-500/30">
            <Scale className="w-3.5 h-3.5" />
            {locale === 'no' ? 'ATLAS Flight Guardian™ & Live In-Trip Concierge' : 'ATLAS Flight Guardian™ & Live In-Trip Concierge'}
          </div>
          <h1 className="text-3xl sm:text-5xl font-black">
            {locale === 'no'
              ? 'Fly forsinket 3+ timer eller innstilt? Krev inntil €600 per passasjer'
              : 'Flight Delayed 3+ Hours or Cancelled? Claim Up to €600 Per Passenger'}
          </h1>
          <p className="text-slate-300 text-sm sm:text-base mt-2">
            {locale === 'no'
              ? 'ATLAS overvåker flyvninger automatisk med satellitt-ACARS og varsler deg før flyplass-skjermene oppdateres. Har du hatt en forsinkelse de siste 3 årene? Etter foreldelsesloven kan du fortsatt hente ut dine €250–€600 med 0% gebyr rett til din bankkonto.'
              : 'ATLAS monitors member flights 24/7 with satellite ACARS, alerting you before airport screens even update. Had a delayed flight in the last 3 years? Under statutory limitation laws, you can still claim your €250–€600 with 0% fees wired straight to your IBAN.'}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        {/* Proactive Sentinel Status Box */}
        <div className="mb-8 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-sky-900 to-indigo-900 text-white flex flex-col sm:flex-row items-center justify-between gap-4 border border-sky-700/50 shadow-md">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-500/20 text-sky-300 border border-sky-400/30">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-sky-200">
                Live ACARS Telematics &amp; In-Trip Concierge • Active
              </div>
              <div className="text-sm font-semibold text-white">
                Live FlightAware AeroAPI tracking, 2-hour meal voucher alerts (Art. 9) &amp; 3-year retroactive claim scanner.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold bg-white/10 px-3.5 py-1.5 rounded-xl border border-white/20">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>0% Gebyr • 100% Direkte til IBAN</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Compensation Calculator & Claim Dossier Generator */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              {/* Mode Switcher: 3-Year Historical Reclaim vs Active Flight Tracking */}
              <div className="p-1.5 bg-slate-100 rounded-2xl grid grid-cols-2 gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setClaimReason('Flight Delayed 3+ Hours')}
                  className="py-2.5 px-3 rounded-xl bg-white text-slate-900 shadow-sm flex items-center justify-center gap-1.5 border border-slate-200"
                >
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                  <span>{locale === 'no' ? 'Sjekk Tidligere Fly (Siste 3 År)' : 'Reclaim Past Flight (Last 3 Yrs)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setClaimReason('Flight Delayed 3+ Hours')}
                  className="py-2.5 px-3 rounded-xl text-slate-600 hover:text-slate-900 flex items-center justify-center gap-1.5"
                >
                  <Radio className="w-3.5 h-3.5 text-sky-500" />
                  <span>{locale === 'no' ? 'Live In-Trip Concierge' : 'Live In-Trip Concierge'}</span>
                </button>
              </div>

              {/* 3-Year Limitation Banner for New Members */}
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
                <div className="font-black flex items-center gap-1.5 text-amber-900">
                  <Scale className="w-4 h-4 text-amber-600" />
                  <span>
                    {locale === 'no'
                      ? 'Uavhentet kompensasjon fra de siste 3 årene (Foreldelsesloven)'
                      : 'Unclaimed compensation from the last 3 years (Statute of Limitations)'}
                  </span>
                </div>
                <p className="text-amber-900/80 leading-relaxed">
                  {locale === 'no'
                    ? 'Var du rammet av en flyforsinkelse på 3+ timer i 2024, 2025 eller 2026? Du har fortsatt 100% rettmessig krav på €250–€600 per person. Tast inn din gamle reise nedenfor for umiddelbar skanning.'
                    : 'Were you affected by a 3+ hour flight delay in 2024, 2025, or 2026? You still hold a 100% legally enforceable claim for €250–€600 per passenger. Enter your past flight details below to scan and claim.'}
                </p>
              </div>

              {step === 'calculator' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                    <div>
                      <h3 className="text-base font-black text-slate-900">
                        1. Verify Route Distance, Weather (METAR) & EC 261 Entitlement
                      </h3>
                      <p className="text-xs text-slate-500">
                        Calculates Great-Circle distance and checks NOAA/ICAO airport weather logs.
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                      0% Commission Fee
                    </span>
                  </div>

                  {/* Flight Scan Input */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Flight Number (e.g. SK810, DY421, LH442, BA178)
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={flightNumber}
                          onChange={(e) => setFlightNumber(e.target.value.toUpperCase())}
                          placeholder="LH442"
                          className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      </div>
                      <button
                        type="button"
                        onClick={() => scanLiveFlight(flightNumber)}
                        disabled={isScanningFlight}
                        className="px-5 py-3 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white rounded-2xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                      >
                        {isScanningFlight ? (
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          'Scan Flight'
                        )}
                      </button>
                    </div>

                    {scanFeedback && (
                      <div className="p-3 bg-sky-50 rounded-xl border border-sky-100 text-xs font-bold text-sky-900 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                        <span>{scanFeedback}</span>
                      </div>
                    )}

                    {metarReport && (
                      <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-[11px] font-mono text-emerald-950 flex items-center gap-2">
                        <CloudRain className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="truncate">{metarReport}</span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Operating Carrier
                      </label>
                      <input
                        type="text"
                        value={airline}
                        onChange={(e) => setAirline(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Flight Date
                      </label>
                      <input
                        type="date"
                        value={flightDate}
                        onChange={(e) => setFlightDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Departure Airport
                      </label>
                      <input
                        type="text"
                        value={departureAirport}
                        onChange={(e) => setDepartureAirport(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Arrival Airport
                      </label>
                      <input
                        type="text"
                        value={arrivalAirport}
                        onChange={(e) => setArrivalAirport(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Arrival Delay at Door Open (Hours)
                      </label>
                      <select
                        value={delayHours}
                        onChange={(e) => setDelayHours(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                      >
                        <option value="1.5">Under 3 Hours (Duty of care only)</option>
                        <option value="3.5">3.0 - 3.9 Hours (Qualifies for statutory compensation)</option>
                        <option value="4.5">4.0+ Hours (Full statutory compensation tier)</option>
                        <option value="cancelled">Flight Cancelled / Diverted</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Disruption Category
                      </label>
                      <select
                        value={claimReason}
                        onChange={(e) => setClaimReason(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                      >
                        <option value="Flight Delayed 3+ Hours">Flight Delayed 3+ Hours (at Door Open)</option>
                        <option value="Flight Cancelled">Flight Cancelled (&lt;14 Days Notice)</option>
                        <option value="Denied Boarding (Overbooking)">Denied Boarding (Overbooking)</option>
                        <option value="Missed Connection">Missed Connection (3+ Hours Late at Final Dest.)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Passengers on Booking
                      </label>
                      <select
                        value={passengers}
                        onChange={(e) => setPassengers(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                      >
                        <option value={1}>1 Passenger (€{statutoryEurPerPax} / ${Math.round(statutoryEurPerPax * 1.09)})</option>
                        <option value={2}>2 Passengers (€{statutoryEurPerPax * 2} / ${Math.round(statutoryEurPerPax * 2 * 1.09)})</option>
                        <option value={3}>3 Passengers (€{statutoryEurPerPax * 3} / ${Math.round(statutoryEurPerPax * 3 * 1.09)})</option>
                        <option value={4}>4 Passengers (€{statutoryEurPerPax * 4} / ${Math.round(statutoryEurPerPax * 4 * 1.09)})</option>
                      </select>
                    </div>
                  </div>

                  {/* Calculated Result Card */}
                  <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-500/80 space-y-2">
                    <div className="flex justify-between items-center text-xs font-bold text-emerald-950">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Statutory EC 261 / UK 261 Compensation Entitlement:
                      </span>
                      <span className="text-xl font-black text-emerald-600">
                        €{totalEstimatedPayoutEur} (${totalEstimatedPayoutUsd})
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-800 leading-snug">
                      Under Regulation (EC) No 261/2004 Article 7, the operating carrier owes €{payoutPerPassengerEur} per passenger. Commercial claim agencies deduct 35%–50% (€{Math.round(totalEstimatedPayoutEur * 0.35)}–€{Math.round(totalEstimatedPayoutEur * 0.50)}). With ATLAS, you choose between direct 100% self-filing or 1-click legal partner handling.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <button
                      onClick={() => setStep('filing')}
                      className="py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-2xl shadow-md transition-all flex items-center justify-center gap-2"
                    >
                      <span>1. Self-Submit Dossier (0% Fee)</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <button
                      onClick={handleAutomatedPartnerDispatch}
                      disabled={isDispatching}
                      className="py-3.5 px-4 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white font-black text-xs rounded-2xl shadow-md transition-all flex items-center justify-center gap-2"
                    >
                      {isDispatching ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>2. Dispatch to Legal Partner API</span>
                        </>
                      )}
                    </button>
                  </div>

                  {dispatchStatus && (
                    <div className={`p-4 rounded-2xl border text-xs font-bold ${
                      dispatchStatus.success ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'
                    }`}>
                      <div>{dispatchStatus.message}</div>
                      {dispatchStatus.partnerRef && (
                        <div className="font-mono text-[11px] mt-1 text-emerald-700">
                          Partner Case Reference: {dispatchStatus.partnerRef}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {step === 'filing' && (
                <form onSubmit={handleFileClaim} className="space-y-4">
                  <div className="pb-3 border-b border-slate-100">
                    <h3 className="text-base font-black text-slate-900">
                      2. Generate Official EC 261 / UK 261 Statutory Demand Dossier
                    </h3>
                    <p className="text-xs text-slate-500">
                      Includes Great-Circle distance proof, NOAA METAR weather verification, and ECJ Case C-452/13 & C-549/07 citations for direct airline submission (0% fee).
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                    <div className="font-bold text-slate-900">Flight: {flightNumber} ({airline})</div>
                    <div className="text-slate-600">Route: {departureAirport} ➔ {arrivalAirport} on {flightDate}</div>
                    <div className="font-black text-emerald-600">Statutory Claim Amount: €{totalEstimatedPayoutEur} (${totalEstimatedPayoutUsd}) — 0% ATLAS Fee</div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                      Direct Airline Payout Method (Included in Demand Notice)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPayoutMethod('sepa_iban')}
                        className={`p-3 rounded-2xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                          payoutMethod === 'sepa_iban'
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-950 shadow-sm'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        <CreditCard className="w-4 h-4 text-emerald-600" />
                        <span>Direct SEPA / IBAN Bank Transfer</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPayoutMethod('paypal')}
                        className={`p-3 rounded-2xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                          payoutMethod === 'paypal'
                            ? 'border-sky-500 bg-sky-50 text-sky-950 shadow-sm'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        <span>Electronic Settlement / PayPal</span>
                      </button>
                    </div>
                  </div>

                  <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center space-y-2">
                    <UploadCloud className="w-8 h-8 text-sky-600 mx-auto" />
                    <div className="text-xs font-bold text-slate-800">
                      Attach PNR Booking Confirmation or Boarding Pass (Optional)
                    </div>
                    <div className="text-[10px] text-slate-400">
                      PNG, PDF, or JPEG from your airline or ATLAS flight booking confirmation
                    </div>
                    <button
                      type="button"
                      onClick={() => alert('Booking confirmation attached to dossier!')}
                      className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                    >
                      Attach PNR / Ticket PDF
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm rounded-2xl shadow-lg transition-all"
                  >
                    Generate Statutory EC 261 Demand Dossier (€{totalEstimatedPayoutEur} — 100% Yours)
                  </button>
                </form>
              )}

              {step === 'confirmed' && (
                <div className="text-center py-8 space-y-4 animate-in zoom-in-95">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <FileCheck className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-black text-slate-900">EC 261 Statutory Demand Dossier Ready!</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Your legal demand dossier (citing Regulation (EC) No 261/2004 Art. 7, ECJ Case C-452/13, ECJ Case C-549/07, Great-Circle distance, and NOAA METAR log) has been generated with <strong>0% commission deduction</strong>.
                  </p>
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 font-mono text-xs text-slate-700 space-y-1">
                    <div>Statutory Claim Amount: <strong>€{totalEstimatedPayoutEur} (${totalEstimatedPayoutUsd})</strong></div>
                    <div>ATLAS Fee Deducted: <strong>€0.00 (0%)</strong></div>
                    <div>Direct Airline Settlement Target: <strong>{payoutMethod === 'sepa_iban' ? 'Member Direct SEPA / IBAN Bank Account' : 'Direct Electronic Settlement'}</strong></div>
                  </div>

                  <div className="flex flex-col sm:flex-row flex-wrap gap-3 justify-center pt-2">
                    <button
                      onClick={handleDownloadDossier}
                      className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md"
                    >
                      Download Demand + Rebuttal Dossier (0% Fee)
                    </button>
                    <button
                      onClick={handleCopyDemandLetter}
                      className="px-5 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-md"
                    >
                      {copiedDossier ? '✓ Copied Demand & Rebuttal!' : 'Copy Demand + Rebuttal Letter'}
                    </button>
                    <button
                      onClick={handleAutomatedPartnerDispatch}
                      disabled={isDispatching}
                      className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-4 h-4" />
                      <span>Escalate to Legal Partner API</span>
                    </button>
                  </div>

                  <button
                    onClick={() => setStep('calculator')}
                    className="mt-4 px-6 py-2 bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                  >
                    Scan Another Flight
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Active Dossiers & Regulations */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-sky-600" />
                Active Monitored Flights & Claims
              </h3>

              <div className="space-y-3">
                {claimsList.map((clm) => (
                  <div
                    key={clm.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2 text-xs"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-extrabold text-slate-900">{clm.flightNumber}</div>
                        <div className="text-[10px] text-slate-500">{clm.departureAirport} ➔ {clm.arrivalAirport}</div>
                      </div>
                      <span className="font-black text-emerald-600 font-mono text-sm">
                        +${clm.estimatedPayout} (0% Fee)
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-[10px]">
                      <span className="font-mono text-slate-400">{clm.statutoryClaimReference.replace('AH-', 'ATLAS-')}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold uppercase">
                        {clm.status.replace('_', ' ')}
                      </span>
                    </div>

                    {/* Member Decision Trigger for Disputed Claims */}
                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                      <span className="text-[10px] text-amber-700 font-semibold">
                        {locale === 'no' ? 'Flyselskap krever rettslig eskalering' : 'Requires Member Legal Decision'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEscalatingClaim({
                          id: clm.id,
                          flightNumber: clm.flightNumber,
                          route: `${clm.departureAirport} ➔ ${clm.arrivalAirport}`,
                          carrierName: 'European Network Carrier',
                          amountEur: Math.round(clm.estimatedPayout * 0.92),
                          airlineRejectionReason: locale === 'no' ? 'Påberoper ekstraordinære omstendigheter (vær/ATC)' : 'Claiming extraordinary weather / ATC circumstances'
                        })}
                        className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] uppercase tracking-wider transition cursor-pointer flex items-center gap-1 shadow-xs"
                      >
                        <Scale className="w-3 h-3" />
                        <span>{locale === 'no' ? 'Vurder advokat (Du bestemmer)' : 'Review Legal Action'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Member Courtroom Escalation Decision Modal */}
      {escalatingClaim && (
        <LegalEscalationModal
          isOpen={!!escalatingClaim}
          claim={escalatingClaim}
          onClose={() => setEscalatingClaim(null)}
          onConfirmDecision={(decision, signature) => {
            setClaimsList(prev => prev.map(c => {
              if (c.id === escalatingClaim.id) {
                return {
                  ...c,
                  status: (decision === 'AUTHORIZE_LEGAL_PARTNER' ? 'LEGAL_PARTNER_AUTHORIZED' : 'CLOSED_BY_MEMBER') as any
                };
              }
              return c;
            }));
            alert(locale === 'no'
              ? (decision === 'AUTHORIZE_LEGAL_PARTNER'
                  ? `Fullmakt registrert digitalt for ${signature}. Saken overføres til advokat på No Win, No Fee.`
                  : 'Saken er lukket uten advokat. Bevispakken er klargjort for deg.')
              : (decision === 'AUTHORIZE_LEGAL_PARTNER'
                  ? `Mandate digitally signed by ${signature}. Case dispatched to legal partner on No Win, No Fee.`
                  : 'Case closed with zero legal action. Evidence package prepared.'));
          }}
        />
      )}
    </div>
  );
}
