'use client';

import React, { useState } from 'react';
import {
  Scale,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  FileText,
  ArrowRight,
  X,
  Download,
  AlertTriangle,
  Lock,
  UserCheck
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export interface LegalEscalationModalProps {
  isOpen: boolean;
  onClose: () => void;
  claim: {
    id: string;
    flightNumber: string;
    route: string;
    carrierName: string;
    amountEur: number;
    airlineRejectionReason?: string;
  };
  onConfirmDecision: (decision: 'AUTHORIZE_LEGAL_PARTNER' | 'DECLINE_LEGAL_ACTION', signature?: string) => void;
}

export const LegalEscalationModal: React.FC<LegalEscalationModalProps> = ({
  isOpen,
  onClose,
  claim,
  onConfirmDecision,
}) => {
  const { locale } = useLanguage();
  const isNo = locale === 'no';

  const [selectedOption, setSelectedOption] = useState<'PARTNER' | 'SELF' | null>(null);
  const [signatureName, setSignatureName] = useState('');
  const [hasAgreedTerms, setHasAgreedTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const partnerNetPayout = Math.round(claim.amountEur * 0.85); // 85% to member, 15% partner contingency

  const handleSubmit = () => {
    if (!selectedOption) return;
    if (selectedOption === 'PARTNER' && (!signatureName.trim() || !hasAgreedTerms)) return;

    setIsSubmitting(true);
    setTimeout(() => {
      onConfirmDecision(
        selectedOption === 'PARTNER' ? 'AUTHORIZE_LEGAL_PARTNER' : 'DECLINE_LEGAL_ACTION',
        selectedOption === 'PARTNER' ? signatureName.trim() : undefined
      );
      setIsSubmitting(false);
      onClose();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-6 sm:p-7 relative">
          <button
            onClick={onClose}
            className="absolute right-5 top-5 text-slate-400 hover:text-white p-1 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold uppercase tracking-wider border border-amber-500/30 mb-3">
            <Scale className="w-3.5 h-3.5 text-amber-400" />
            {isNo ? 'Medlemsbeslutning: Rettslig Prosess' : 'Member Decision: Legal Action'}
          </div>

          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            {isNo ? 'Flyselskapet avviser kravet – Du bestemmer veien videre' : 'Airline Disputed Voluntary Payout – It Is 100% Your Choice'}
          </h2>

          <p className="text-slate-300 text-xs sm:text-sm mt-1 leading-relaxed">
            {isNo
              ? `Flyselskapet (${claim.carrierName}) har avslått vårt standardkrav for flygning ${claim.flightNumber} (${claim.route}). Vi overlater ALDRI en sak til eksterne advokater uten ditt uttrykkelige samtykke.`
              : `The airline (${claim.carrierName}) has rejected voluntary settlement for flight ${claim.flightNumber} (${claim.route}). As an ATLAS member, we will NEVER assign your case to a law firm without your explicit permission.`}
          </p>
        </div>

        {/* Claim Summary Strip */}
        <div className="bg-slate-100/80 px-6 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-slate-700">
          <div>
            <strong>{isNo ? 'Krav:' : 'Claim:'}</strong> #{claim.id} • {claim.flightNumber}
          </div>
          <div className="text-emerald-700 font-bold">
            <strong>{isNo ? 'Lovfestet beløp:' : 'Statutory Amount:'}</strong> €{claim.amountEur}
          </div>
          {claim.airlineRejectionReason && (
            <div className="w-full text-[11px] text-rose-700 font-sans flex items-center gap-1.5 pt-1">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{isNo ? 'Flyselskapets påstand:' : "Airline's claim:"} "{claim.airlineRejectionReason}"</span>
            </div>
          )}
        </div>

        {/* 2 Transparent Options */}
        <div className="p-6 sm:p-7 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {isNo ? 'Velg hvordan du ønsker å gå videre:' : 'Select how you want to proceed:'}
          </p>

          {/* Option A: Authorize Legal Partner */}
          <div
            onClick={() => setSelectedOption('PARTNER')}
            className={`p-5 rounded-2xl border-2 transition cursor-pointer relative ${
              selectedOption === 'PARTNER'
                ? 'border-sky-600 bg-sky-50/50 shadow-md shadow-sky-500/10'
                : 'border-slate-200 hover:border-slate-300 bg-white'
            }`}
          >
            <div className="flex items-start gap-3">
              <input
                type="radio"
                name="escalation_choice"
                checked={selectedOption === 'PARTNER'}
                onChange={() => setSelectedOption('PARTNER')}
                className="mt-1 w-4 h-4 text-sky-600 focus:ring-sky-500"
              />
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <Scale className="w-4 h-4 text-sky-600" />
                    <span>{isNo ? 'Alternativ A: Overfør til spesialisert flyadvokat (Rettslig Prosess)' : 'Option A: Authorize Licensed Aviation Law Firm (Courtroom Action)'}</span>
                  </h4>
                  <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800 text-[10px] font-bold uppercase">
                    No Win, No Fee
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {isNo
                    ? 'Vår lisensierte europeiske juridiske partner tar saken til Forliksrådet / Small-Claims Court. Flyselskapet må fremlegge offisielle tekniske logger og radar under ed.'
                    : 'Our licensed European legal partner files formal summons in small-claims court. The carrier must produce sworn technical logs under court penalty.'}
                </p>

                <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] font-mono">
                  <div className="p-2 rounded-lg bg-white border border-slate-200">
                    <span className="text-slate-500 block">{isNo ? 'Dersom saken tapes:' : 'If case is lost:'}</span>
                    <strong className="text-slate-900">{isNo ? '0 kr (Null risiko)' : '0 kr (Zero cost/risk)'}</strong>
                  </div>
                  <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200">
                    <span className="text-emerald-700 block">{isNo ? 'Ved seier (15% partnersats):' : 'Upon victory (15% partner rate):'}</span>
                    <strong className="text-emerald-900">€{partnerNetPayout} {isNo ? 'utbetales til din IBAN' : 'wired to your IBAN'}</strong>
                    <span className="text-[9px] text-slate-500 block mt-0.5">{isNo ? '(Markedet tar 35–50%)' : '(Market takes 35–50%)'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Signature & Confirmation Form (Visible when Option A is selected) */}
            {selectedOption === 'PARTNER' && (
              <div className="mt-4 pt-4 border-t border-sky-200/80 space-y-3 bg-white p-4 rounded-xl border border-sky-100">
                <div className="flex items-start gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    id="agree_terms"
                    checked={hasAgreedTerms}
                    onChange={(e) => setHasAgreedTerms(e.target.checked)}
                    className="mt-0.5 rounded text-sky-600 focus:ring-sky-500"
                  />
                  <label htmlFor="agree_terms" className="leading-snug cursor-pointer">
                    {isNo
                      ? `Jeg gir herved fullmakt til at ATLAS og deres lisensierte juridiske partner representerer meg i det rettslige kravet på €${claim.amountEur} mot ${claim.carrierName} på No Win, No Fee-vilkår.`
                      : `I hereby authorize ATLAS and its licensed legal partner to represent me in the statutory court claim of €${claim.amountEur} against ${claim.carrierName} on a No Win, No Fee basis.`}
                  </label>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    {isNo ? 'Fullt navn (Digital Signatur):' : 'Full Legal Name (Digital Signature):'}
                  </label>
                  <input
                    type="text"
                    value={signatureName}
                    onChange={(e) => setSignatureName(e.target.value)}
                    placeholder={isNo ? 'F.eks. Pål Juritzen' : 'e.g. John Doe'}
                    className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Option B: Decline Legal Action / Self-Service */}
          <div
            onClick={() => setSelectedOption('SELF')}
            className={`p-5 rounded-2xl border-2 transition cursor-pointer ${
              selectedOption === 'SELF'
                ? 'border-slate-800 bg-slate-50 shadow-md shadow-slate-900/10'
                : 'border-slate-200 hover:border-slate-300 bg-white'
            }`}
          >
            <div className="flex items-start gap-3">
              <input
                type="radio"
                name="escalation_choice"
                checked={selectedOption === 'SELF'}
                onChange={() => setSelectedOption('SELF')}
                className="mt-1 w-4 h-4 text-slate-800 focus:ring-slate-700"
              />
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-slate-600" />
                    <span>{isNo ? 'Alternativ B: Avslutt saken & Last ned bevispakken (0 kr)' : 'Option B: Close Case & Download Certified Evidence Package (0 kr)'}</span>
                  </h4>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold uppercase">
                    {isNo ? 'Kostnadsfritt' : 'Free'}
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {isNo
                    ? 'Ingen advokat kontaktes. Saken lukkes hos ATLAS, og du mottar hele den tekniske bevispakken (ACARS-dørlogger, METAR-værbevis og Henning-dommen) for å eventuelt forfølge saken selv.'
                    : 'No law firm will be engaged. Your case closes at ATLAS with zero fees. You download the complete certified evidence dossier (ACARS telemetry, METAR weather, and case citations) to pursue privately if you wish.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-slate-50 p-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>{isNo ? 'Kryptert og juridisk bindende valg' : 'Encrypted & legally binding choice'}</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
            >
              {isNo ? 'Avbryt' : 'Cancel'}
            </button>

            <button
              type="button"
              disabled={
                !selectedOption ||
                (selectedOption === 'PARTNER' && (!signatureName.trim() || !hasAgreedTerms)) ||
                isSubmitting
              }
              onClick={handleSubmit}
              className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold uppercase tracking-wider transition shadow-sm flex items-center justify-center gap-1.5"
            >
              {isSubmitting ? (
                <span>{isNo ? 'Registrerer...' : 'Saving...'}</span>
              ) : (
                <>
                  <span>{isNo ? 'Bekreft valg' : 'Confirm Choice'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
