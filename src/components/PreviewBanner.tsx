'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth, PRIVATE_PREVIEW_SEARCH_LIMIT } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { ShieldCheck, Sparkles, Building2, CheckCircle2, ArrowRight } from 'lucide-react';

export default function PreviewBanner() {
  const { user, isPreview, previewSearchesRemaining, acceptCugTerms } = useAuth();
  const { locale } = useLanguage();
  const isNo = locale === 'no';

  if (!isPreview || !user) return null;

  const isInstitutional = user.previewType === 'institutional';
  const limit = user.previewSearchLimit ?? PRIVATE_PREVIEW_SEARCH_LIMIT;
  const needsCugAccept = !user.cugAcceptedAt;

  return (
    <div className="bg-slate-900 text-white border-b border-slate-800 px-4 sm:px-6 lg:px-8 py-2.5">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 font-bold">
            {isInstitutional ? (
              <Building2 className="w-3.5 h-3.5" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5" />
            )}
            <span>
              {isInstitutional
                ? (isNo ? 'Institusjonell Verifiseringskonto' : 'Institutional Preview Pass')
                : (isNo ? 'Gratis Verifiseringskonto' : 'Free Preview Account')}
            </span>
          </span>

          {user.organizationName && (
            <span className="font-semibold text-slate-200">
              {user.organizationName}
            </span>
          )}

          <span className="text-slate-300">
            {isNo ? (
              <>
                <strong className="text-white">{previewSearchesRemaining} / {limit}</strong> gratis søk igjen •{' '}
                <span className="text-emerald-300 font-semibold">Ingen tidsbegrensning</span> • Betal kun hvis du booker
              </>
            ) : (
              <>
                <strong className="text-white">{previewSearchesRemaining} / {limit}</strong> live rate searches left •{' '}
                <span className="text-emerald-300 font-semibold">No time expiry</span> • Pay only if you book
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {needsCugAccept && (
            <button
              type="button"
              onClick={acceptCugTerms}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/40 font-bold transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isNo ? 'Bekreft CUG-konfidensialitet' : 'Accept CUG Confidentiality'}</span>
            </button>
          )}

          <Link
            href={isInstitutional ? '/b2b' : '/membership'}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isInstitutional
                ? (isNo ? 'Be om bedriftsavtale' : 'Request Corporate Terms')
                : (isNo ? 'Aktiver medlemskap (1 290 kr/år)' : 'Activate Membership (€110/yr)')}
            </span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
