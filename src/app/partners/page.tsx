'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  ShieldCheck,
  TrendingUp,
  Users,
  Building2,
  DollarSign,
  CheckCircle2,
  ArrowRight,
  Calculator,
  CreditCard,
  Send,
  Zap,
  Globe,
  Award,
  Briefcase,
  Layers,
  ChevronRight
} from 'lucide-react';
import { calculatePartnerEarnings, getB2BSeatPriceNok, PARTNER_RULES } from '@/modules/affiliates/commissionModel';
import { useLanguage } from '@/context/LanguageContext';

export default function PartnersPage() {
  const { locale } = useLanguage();

  // Calculator State
  const [directMembers, setDirectMembers] = useState<number>(10);
  const [tier2Members, setTier2Members] = useState<number>(25);
  const [corporateDeals, setCorporateDeals] = useState<number>(3);
  const [avgSeatsPerDeal, setAvgSeatsPerDeal] = useState<number>(150);

  // Application Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [partnerType, setPartnerType] = useState('b2b_agent');
  const [reach, setReach] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const earnings = calculatePartnerEarnings({
    directMembers,
    tier2Members,
    corporateDeals,
    avgSeatsPerDeal,
  });

  const seatPriceNok = getB2BSeatPriceNok(avgSeatsPerDeal);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
  };

  return (
    <div className="space-y-20 pb-20 font-sans">
      {/* 1. Hero Section */}
      <section className="relative pt-16 pb-20 overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 text-white border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400/10 text-amber-300 text-xs font-black uppercase tracking-wider border border-amber-400/30">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>{locale === 'no' ? 'Atlas Partner & B2B Salgsagent Nettverk' : 'Atlas Partner & B2B Sales Agent Network'}</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-tight max-w-4xl mx-auto">
            {locale === 'no' ? (
              <>
                Tjen 25 % på Bedriftsavtaler &amp; <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-sky-300 to-emerald-300">
                  Bygg Passiv Årsinntekt (ARR)
                </span>
              </>
            ) : (
              <>
                Earn 25% on Corporate Contracts &amp; <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-sky-300 to-emerald-300">
                  Build Compounding Annual Recurring Revenue
                </span>
              </>
            )}
          </h1>

          <p className="text-sm sm:text-lg text-slate-300 max-w-3xl mx-auto font-normal leading-relaxed">
            {locale === 'no' ? (
              <>
                Bli uavhengig salgsagent eller ambassadør for ATLAS. Selg private grossistpriser på hotell og ferie som
                en eksklusiv ansattgode til bedrifter: <strong>25 % provisjon første år</strong> +{' '}
                <strong>10 % årlig fornyelse</strong>, kombinert med <strong>«3 &amp; Free» og 2-tier affiliate</strong> på privatmarkedet.
              </>
            ) : (
              <>
                Join ATLAS as an independent B2B sales agent or ambassador. License private net wholesale travel perks to
                companies: <strong>25% Year 1 ACV commission</strong> + <strong>10% annual recurring renewal</strong>,
                plus <strong>"3 &amp; Free" with 2-tier recurring payouts</strong> for individual members.
              </>
            )}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <a
              href="#kalkulator"
              className="px-6 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm transition-all shadow-xl flex items-center gap-2 cursor-pointer"
            >
              <Calculator className="w-4 h-4" />
              <span>{locale === 'no' ? 'Åpne Provisjonskalkulatoren' : 'Open Commission Calculator'}</span>
            </a>
            <a
              href="#bli-partner"
              className="px-6 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 font-bold text-sm transition-all flex items-center gap-2 cursor-pointer"
            >
              <span>{locale === 'no' ? 'Bli Salgsagent / Partner' : 'Apply as Agent / Partner'}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* 2. De To Inntektsmodellene */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase text-amber-400 tracking-wider">
            {locale === 'no' ? 'To Høyavkastende Salgskanaler' : 'Two High-Yield Revenue Channels'}
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900">
            {locale === 'no' ? 'Velg Ditt Fokusområde' : 'Select Your Focus Area'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {locale === 'no'
              ? 'Jobber du med bedriftskunder eller mot privatmarkedet og sosiale medier? ATLAS støtter begge deler.'
              : 'Whether you consult for corporate HR or share with a personal community, ATLAS powers your recurring cash flow.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Channel 1: B2B Corporate Perks Agent */}
          <div id="b2b-modellen" className="p-8 rounded-3xl bg-slate-900 border-2 border-amber-400/40 space-y-6 flex flex-col justify-between shadow-xl">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-[11px] font-black uppercase">
                <Briefcase className="w-3.5 h-3.5" />
                {locale === 'no' ? 'For Salgsagenter &amp; B2B-Meglere' : 'For B2B Sales Agents &amp; Brokers'}
              </div>
              <h3 className="text-2xl font-black text-white">
                {locale === 'no' ? 'B2B Bedrifts- &amp; Ansattgoder' : 'B2B Corporate Travel Perks'}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {locale === 'no'
                  ? 'Gå i møte med ledere og HR-sjefer. Gi hele staben tilgang til rå grossistpriser på over 1,2 millioner hoteller verden over. Én signert avtale gir 50–1 500 lisenser på et øyeblikk.'
                  : 'Pitch CEOs and HR Directors. Grant entire workforces 0 kr markup wholesale travel access across 1.2M+ properties. One signature closes 50 to 1,500+ seat licenses at once.'}
              </p>
              <ul className="space-y-3 text-xs text-slate-200">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>{locale === 'no' ? '25 % Første År (ACV):' : '25% Year 1 ACV:'}</strong>{' '}
                    {locale === 'no'
                      ? 'Få 25 % utbetalt med en gang bedriftsfakturaen er innbetalt.'
                      : 'Receive 25% cash commission immediately upon annual invoice settlement.'}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>{locale === 'no' ? '10 % Årlig Fornyelses-Trail:' : '10% Compounding Renewal Trail:'}</strong>{' '}
                    {locale === 'no'
                      ? 'Når bedriften fornyer året etter (vanligvis 85–90 % fornyelse), mottar du 10 % passivt.'
                      : 'When the client renews annually (85–90% retention rate), you receive 10% passively.'}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>{locale === 'no' ? 'Automatisert Domene-Innlogging:' : 'Automated Domain Whitelisting:'}</strong>{' '}
                    {locale === 'no'
                      ? 'Ansatte logger inn med jobbens e-post (@bedrift.no). Null administrasjon for HR.'
                      : 'Employees sign in with their corporate email. Zero roster administration for HR.'}
                  </span>
                </li>
              </ul>
            </div>
            <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-[11px] text-amber-400 font-mono font-bold">
              <span>{locale === 'no' ? 'Typisk provisjon per 250 ansatte: ~20 000 kr' : 'Avg. commission on 250 seats: ~€2,000'}</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>

          {/* Channel 2: B2C Ambassador & Viral Loop */}
          <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-6 flex flex-col justify-between shadow-xl">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-400/20 text-sky-300 text-[11px] font-black uppercase">
                <Users className="w-3.5 h-3.5" />
                {locale === 'no' ? 'For Skapere &amp; Ambassadører' : 'For Creators &amp; Community Ambassadors'}
              </div>
              <h3 className="text-2xl font-black text-white">
                {locale === 'no' ? 'Privat «3 &amp; Free» + 2-Tier ARR' : 'B2C "3 &amp; Free" + 2-Tier Squad'}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {locale === 'no'
                  ? 'Del ATLAS med venner og følgere som reiser. Når de sparer tusenlapper på sin aller første tur, verver de andre. Du tjener faste årlige provisjoner på to nivåer.'
                  : 'Share ATLAS with travelers and followers. When they save hundreds on their first hotel stay, they refer friends. You earn recurring payouts across two clean tiers.'}
              </p>
              <ul className="space-y-3 text-xs text-slate-200">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>{locale === 'no' ? '«3 &amp; Free»:' : '"3 &amp; Free":'}</strong>{' '}
                    {locale === 'no'
                      ? 'Verv 3 medlemmer ➔ ditt eget medlemskap er 100 % gratis så lenge de er aktive.'
                      : 'Refer 3 active paying members ➔ your own membership is 100% free forever.'}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>{locale === 'no' ? '270 kr per medlem/år (fra #4):' : '€24 / $27 per member/year:'}</strong>{' '}
                    {locale === 'no'
                      ? 'Fra fjerde medlem mottar du 270 kr i ren kontantprovisjon hvert eneste år.'
                      : 'From member 4 onwards, earn direct cash commissions upon every renewal.'}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>{locale === 'no' ? '90 kr Squad Override (Tier 2):' : '€8 / $9 Squad Override (Tier 2):'}</strong>{' '}
                    {locale === 'no'
                      ? 'Motta 90 kr/år passivt for hvert medlem som melder seg inn via ditt nettverk.'
                      : 'Earn passive annual overrides on all members referred by your direct team.'}
                  </span>
                </li>
              </ul>
            </div>
            <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-[11px] text-sky-400 font-mono font-bold">
              <span>{locale === 'no' ? 'Null MLM-stigma • Kun 2 rene ledd' : 'Zero MLM stigma • Transparent 2 tiers'}</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        </div>
      </section>

      {/* 3. B2B Headcount Pricing Reference Table */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase text-amber-400 tracking-wider">
            {locale === 'no' ? 'Bedriftspriser for Salgsagenter' : 'Corporate Seat Price Schedule'}
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            {locale === 'no' ? 'Hva Koster Det for Bedriften?' : 'How B2B Licensing is Priced'}
          </h2>
          <p className="text-xs text-slate-500">
            {locale === 'no'
              ? 'Pris per ansatt synker med volumet, noe som gjør det lett å lukke store selskaper.'
              : 'Per-seat pricing decreases with volume, making larger headcount agreements frictionless to close.'}
          </p>
        </div>

        <div className="overflow-x-auto rounded-3xl border border-slate-800 bg-slate-900 shadow-xl">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase font-bold text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-4 px-6">{locale === 'no' ? 'Størrelse (Ansatte)' : 'Bracket (Seats)'}</th>
                <th className="py-4 px-6">{locale === 'no' ? 'Pris per Ansatt/År' : 'Price / Seat / Year'}</th>
                <th className="py-4 px-6">{locale === 'no' ? 'Typisk Avtaleverdi (ACV)' : 'Typical ACV'}</th>
                <th className="py-4 px-6 text-amber-400">{locale === 'no' ? 'Din Provisjon År 1 (25 %)' : 'Your Year 1 Cut (25%)'}</th>
                <th className="py-4 px-6 text-emerald-400">{locale === 'no' ? 'Årlig Fornyelse (10 %)' : 'Annual Renewal (10%)'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              <tr className="hover:bg-slate-800/40 transition-colors">
                <td className="py-4 px-6 font-bold text-white">50 {locale === 'no' ? 'ansatte' : 'seats'}</td>
                <td className="py-4 px-6">500 NOK (€45)</td>
                <td className="py-4 px-6 font-bold text-slate-200">25 000 NOK (€2,250)</td>
                <td className="py-4 px-6 font-bold text-amber-400">6 250 NOK (€562)</td>
                <td className="py-4 px-6 font-bold text-emerald-400">2 500 NOK/år (€225)</td>
              </tr>
              <tr className="hover:bg-slate-800/40 transition-colors">
                <td className="py-4 px-6 font-bold text-white">150 {locale === 'no' ? 'ansatte' : 'seats'}</td>
                <td className="py-4 px-6">360 NOK (€32)</td>
                <td className="py-4 px-6 font-bold text-slate-200">54 000 NOK (€4,800)</td>
                <td className="py-4 px-6 font-bold text-amber-400">13 500 NOK (€1,200)</td>
                <td className="py-4 px-6 font-bold text-emerald-400">5 400 NOK/år (€480)</td>
              </tr>
              <tr className="hover:bg-slate-800/40 transition-colors">
                <td className="py-4 px-6 font-bold text-white">500 {locale === 'no' ? 'ansatte' : 'seats'}</td>
                <td className="py-4 px-6">250 NOK (€22)</td>
                <td className="py-4 px-6 font-bold text-slate-200">125 000 NOK (€11,000)</td>
                <td className="py-4 px-6 font-bold text-amber-400">31 250 NOK (€2,750)</td>
                <td className="py-4 px-6 font-bold text-emerald-400">12 500 NOK/år (€1,100)</td>
              </tr>
              <tr className="hover:bg-slate-800/40 transition-colors">
                <td className="py-4 px-6 font-bold text-white">1 500 {locale === 'no' ? 'ansatte' : 'seats'}</td>
                <td className="py-4 px-6">170 NOK (€15)</td>
                <td className="py-4 px-6 font-bold text-slate-200">255 000 NOK (€22,500)</td>
                <td className="py-4 px-6 font-bold text-amber-400">63 750 NOK (€5,625)</td>
                <td className="py-4 px-6 font-bold text-emerald-400">25 500 NOK/år (€2,250)</td>
              </tr>
              <tr className="hover:bg-slate-800/40 transition-colors">
                <td className="py-4 px-6 font-bold text-white">5 000+ {locale === 'no' ? 'forbund / konsern' : 'enterprise / union'}</td>
                <td className="py-4 px-6">110 NOK (€10)</td>
                <td className="py-4 px-6 font-bold text-slate-200">550 000 NOK (€48,500)</td>
                <td className="py-4 px-6 font-bold text-amber-400">137 500 NOK (€12,125)</td>
                <td className="py-4 px-6 font-bold text-emerald-400">55 000 NOK/år (€4,850)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Interaktiv Partner- & Salgskalkulator */}
      <section id="kalkulator" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-900 border-2 border-slate-800 rounded-3xl p-6 sm:p-10 shadow-2xl space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase text-amber-400 tracking-wider">
              {locale === 'no' ? 'Dynamisk Inntekts-Simulator' : 'Dynamic Earnings Simulator'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-white">
              {locale === 'no' ? 'Beregn Din Provisjon' : 'Calculate Your Commissions'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              {locale === 'no'
                ? 'Juster glidebryterne for å se både umiddelbar kontantprovisjon i År 1 og passiv gjentakende inntekt fra År 2.'
                : 'Adjust the sliders to view your Year 1 immediate cash payout and compounding Year 2+ recurring trail.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Slider 1: B2B Corporate Deals */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-amber-300">
                  {locale === 'no' ? 'Bedriftsavtaler (B2B):' : 'Corporate Deals (B2B):'}
                </span>
                <span className="text-amber-400 font-mono font-black text-base">{corporateDeals}</span>
              </div>
              <input
                type="range"
                min={0}
                max={15}
                value={corporateDeals}
                onChange={(e) => setCorporateDeals(Number(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />
              <span className="text-[10px] text-slate-500 block">
                {locale === 'no' ? '25 % provisjon År 1 / 10 % fornyelse' : '25% Year 1 ACV / 10% annual renewal'}
              </span>
            </div>

            {/* Slider 2: Average Seats per Deal */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-amber-300">
                  {locale === 'no' ? 'Snitt Ansatte per Avtale:' : 'Avg. Headcount / Deal:'}
                </span>
                <span className="text-amber-400 font-mono font-black text-base">{avgSeatsPerDeal}</span>
              </div>
              <input
                type="range"
                min={25}
                max={1000}
                step={25}
                value={avgSeatsPerDeal}
                onChange={(e) => setAvgSeatsPerDeal(Number(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />
              <span className="text-[10px] text-slate-500 block">
                {seatPriceNok} NOK {locale === 'no' ? 'per ansatt/år i denne klassen' : 'per seat/yr at this tier'}
              </span>
            </div>

            {/* Slider 3: Direct B2C Members */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-sky-300">
                  {locale === 'no' ? 'Direkte B2C Medlemmer:' : 'Direct B2C Members:'}
                </span>
                <span className="text-sky-400 font-mono font-black text-base">{directMembers}</span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                value={directMembers}
                onChange={(e) => setDirectMembers(Number(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
              />
              <span className="text-[10px] text-slate-500 block">
                {locale === 'no' ? '270 kr per medlem/år (fra #4)' : '€24 / yr recurring (after 3)'}
              </span>
            </div>

            {/* Slider 4: Squad Tier 2 Members */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-sky-300">
                  {locale === 'no' ? 'Squad Medlemmer (Tier 2):' : 'Squad Members (Tier 2):'}
                </span>
                <span className="text-sky-400 font-mono font-black text-base">{tier2Members}</span>
              </div>
              <input
                type="range"
                min={0}
                max={150}
                step={5}
                value={tier2Members}
                onChange={(e) => setTier2Members(Number(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
              />
              <span className="text-[10px] text-slate-500 block">
                {locale === 'no' ? '90 kr per medlem/år passivt' : '€8 / yr passive squad override'}
              </span>
            </div>
          </div>

          {/* Results Summary Box */}
          <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 border-2 border-amber-400/80 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-center">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  {locale === 'no' ? 'Generert B2B Avtaleverdi' : 'Total B2B Contract Value'}
                </span>
                <div className="text-xl font-bold text-white font-mono mt-1">
                  {locale === 'no'
                    ? `${earnings.b2bTotalContractValueNok.toLocaleString()} NOK`
                    : `€${Math.round(earnings.b2bTotalContractValueNok / 11.2).toLocaleString()}`}
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-amber-400 block">
                  {locale === 'no' ? 'B2B Provisjon År 1 (25 %)' : 'B2B Year 1 Cash (25%)'}
                </span>
                <div className="text-xl font-bold text-amber-400 font-mono mt-1">
                  {locale === 'no'
                    ? `${earnings.b2bCorporateYear1IncomeNok.toLocaleString()} NOK`
                    : `€${Math.round(earnings.b2bCorporateYear1IncomeNok / 11.2).toLocaleString()}`}
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-sky-400 block">
                  {locale === 'no' ? 'Privat B2C + Squad ARR' : 'B2C Direct + Squad ARR'}
                </span>
                <div className="text-xl font-bold text-sky-400 font-mono mt-1">
                  {locale === 'no'
                    ? `${(earnings.b2cDirectAnnualIncomeNok + earnings.b2cTier2AnnualIncomeNok).toLocaleString()} NOK`
                    : `€${Math.round((earnings.b2cDirectAnnualIncomeNok + earnings.b2cTier2AnnualIncomeNok) / 11.2).toLocaleString()}`}
                </div>
              </div>

              <div className="bg-emerald-500/10 p-3 rounded-2xl border border-emerald-500/30">
                <span className="text-[10px] font-bold uppercase text-emerald-400 block">
                  {locale === 'no' ? 'Månedlig Snitt (År 1)' : 'Monthly Average (Yr 1)'}
                </span>
                <div className="text-2xl font-black text-emerald-400 font-mono mt-0.5">
                  {locale === 'no'
                    ? `${earnings.monthlyAverageYear1Nok.toLocaleString()} kr`
                    : `€${Math.round(earnings.monthlyAverageYear1Nok / 11.2).toLocaleString()}`}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div>
                <span className="text-xs text-slate-400 font-bold block">
                  {locale === 'no' ? 'DIN TOTALE UTBETALING ÅR 1:' : 'YOUR TOTAL YEAR 1 EARNINGS:'}
                </span>
                <div className="text-3xl sm:text-4xl font-black text-amber-400 font-mono">
                  {locale === 'no'
                    ? `${earnings.totalYear1IncomeNok.toLocaleString()} NOK`
                    : `€${Math.round(earnings.totalYear1IncomeNok / 11.2).toLocaleString()}`}
                </div>
                <span className="text-[11px] text-slate-400 block mt-1">
                  {locale === 'no'
                    ? `Passiv fornyelse fra År 2: ca. ${earnings.totalRenewalIncomeNok.toLocaleString()} NOK / år`
                    : `Passive compounding renewal from Year 2: ~€${Math.round(earnings.totalRenewalIncomeNok / 11.2).toLocaleString()} / yr`}
                </span>
              </div>

              <div className="flex justify-end">
                <a
                  href="#bli-partner"
                  className="px-6 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition-all shadow-md flex items-center gap-2 cursor-pointer"
                >
                  <span>{locale === 'no' ? 'Søk Salgsagentstatus Nå' : 'Apply for Agent Access'}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Fintech Oppgjør & Utbetaling */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2 text-sky-400 text-xs font-bold uppercase tracking-wider">
              <Zap className="w-4 h-4" /> {locale === 'no' ? 'Automatisert Provisjonsoppgjør' : 'Automated Commission Settlement'}
            </div>
            <h3 className="text-xl font-black text-white">
              {locale === 'no' ? 'Raske Utbetalinger via Wise Platform API' : 'Fast Wire Payouts via Wise Platform API'}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {locale === 'no'
                ? 'Glem forsinkede provisjoner eller manuell fakturering. Dine provisjoner overføres automatisk direkte til din bankkonto, Revolut eller Wise-konto i NOK, EUR eller GBP innen få dager etter at kundens faktura er betalt.'
                : 'Eliminate manual invoicing delays. Your sales commissions are wired directly to your domestic bank account, Revolut, or Wise in EUR, GBP, or NOK within days of client settlement.'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs font-mono text-slate-400 shrink-0">
            <div className="text-emerald-400 font-bold">
              {locale === 'no' ? '✓ Automatisert månedlig oppgjør' : '✓ Automated scheduled payouts'}
            </div>
            <div>{locale === 'no' ? '✓ Ingen gebyrer på bankoverføring' : '✓ Zero intermediary wire fees'}</div>
            <div>{locale === 'no' ? '✓ Eget agentdashboard med sanntidssporing' : '✓ Real-time telemetry dashboard'}</div>
          </div>
        </div>
      </section>

      {/* 6. Søknadsskjema */}
      <section id="bli-partner" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 border border-amber-500/30 rounded-3xl p-8 sm:p-12 shadow-2xl space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h3 className="text-2xl sm:text-3xl font-black text-white">
              {locale === 'no' ? 'Bli Sertifisert Agent eller Partner' : 'Apply For Certified Agent / Partner Status'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-300">
              {locale === 'no'
                ? 'Fyll ut skjemaet nedenfor for å motta ditt salgskit, presentasjonsmateriell og tilgang til agentportalen.'
                : 'Complete the registration below to unlock your sales kit, executive 1-pager, and partner portal credentials.'}
            </p>
          </div>

          {isSubmitted ? (
            <div className="p-6 rounded-2xl bg-emerald-950/80 border border-emerald-500/40 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <h4 className="text-base font-black text-white">
                {locale === 'no' ? 'Søknad Mottatt & Agentprofil Opprettet!' : 'Application Received & Account Provisioned!'}
              </h4>
              <p className="text-xs text-emerald-200/90 max-w-md mx-auto">
                {locale === 'no'
                  ? `Takk, ${fullName}! Vi har registrert din profil under ATLAS Partner Network. Du mottar en e-post på ${email} med ditt komplette salgskit og lenke til partner-dashboardet.`
                  : `Thank you, ${fullName}! Your agent profile has been registered. You will receive an onboarding package and sales enablement kit at ${email} shortly.`}
              </p>
            </div>
          ) : (
            <form onSubmit={handleApply} className="space-y-4 max-w-2xl mx-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                    {locale === 'no' ? 'Fullt Navn' : 'Full Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Jane Doe"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                    {locale === 'no' ? 'E-postadresse' : 'Email Address'}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jane@example.com"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                    {locale === 'no' ? 'Telefonnummer' : 'Phone Number'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+47 400 00 000"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                    {locale === 'no' ? 'Partnerprofil / Fokusområde' : 'Partner Profile / Focus'}
                  </label>
                  <select
                    value={partnerType}
                    onChange={(e) => setPartnerType(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none focus:border-amber-400"
                  >
                    <option value="b2b_agent">{locale === 'no' ? 'B2B Salgsagent / Bedriftsavtaler' : 'B2B Corporate Sales Agent'}</option>
                    <option value="digital_creator">{locale === 'no' ? 'Digital Skaper / Reiseliv / Influencer' : 'Digital Creator / Travel Media / Influencer'}</option>
                    <option value="travel_professional">{locale === 'no' ? 'Reiseleder / Konsulent / Forening' : 'Travel Consultant / Affinity Association'}</option>
                    <option value="community_leader">{locale === 'no' ? 'Nettverksbygger / Ambassadør' : 'Community Leader / Executive Networker'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                  {locale === 'no' ? 'Kort om ditt nettverk / rekkevidde (valgfritt)' : 'Audience / Network Reach (Optional)'}
                </label>
                <input
                  type="text"
                  value={reach}
                  onChange={(e) => setReach(e.target.value)}
                  placeholder={locale === 'no' ? 'F.eks. «Uavhengig bedriftsmegler med 40 bedriftskunder», «Konsulentselskap» osv.' : 'e.g. "Commercial broker with 40 corporate accounts", "HR consultancy"'}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none focus:border-amber-400"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm transition-all shadow-xl flex items-center justify-center gap-2 cursor-pointer mt-4"
              >
                <Send className="w-4 h-4" />
                <span>
                  {locale === 'no' ? 'Send Søknad & Motta Salgskit' : 'Submit Application & Receive Sales Kit'}
                </span>
              </button>
            </form>
          )}

          {/* Legal Compliance Footer */}
          <div className="pt-6 border-t border-slate-800/80 text-[10px] text-slate-500 text-center font-mono space-y-1">
            <div>Operated by HARD ROCK CAPITAL LTD (UK Co. No. 16833237) • London, WC2H 9JQ</div>
            <div>All hotel inventory distributed at net institutional wholesale rates under closed-user-group compliance.</div>
          </div>
        </div>
      </section>
    </div>
  );
}
