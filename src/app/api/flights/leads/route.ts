import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';

export const dynamic = 'force-dynamic';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

/**
 * POST /api/flights/leads
 * Captures public flight-compensation leads from FlyKrav / FlightClaim,
 * persists them into Firestore `claim_leads`, and dispatches a bilingual
 * confirmation + ATLAS Travel Club upsell email via Resend.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const flightNumber = String(body.flightNumber || '').trim().toUpperCase().replace(/\s+/g, '');
    const flightDate = String(body.flightDate || '').trim();
    const depIata = String(body.depIata || '').trim().toUpperCase();
    const arrIata = String(body.arrIata || '').trim().toUpperCase();
    const passengers = Math.max(1, Math.min(9, Number(body.passengers) || 1));
    const disruptionType = String(body.disruptionType || 'delay_3h').trim();
    const estimatedEur = Number(body.estimatedEur) || 250 * passengers;
    const lang = body.lang === 'en' ? 'en' : 'no';
    const utmSource = String(body.utmSource || 'direct').slice(0, 80);
    const utmCampaign = String(body.utmCampaign || '').slice(0, 80);

    if (!email || !email.includes('@') || !flightNumber) {
      return NextResponse.json(
        { success: false, error: 'Valid email and flightNumber are required' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const leadId = `LEAD-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const record = {
      leadId,
      email,
      flightNumber,
      flightDate,
      depIata,
      arrIata,
      passengers,
      disruptionType,
      estimatedEur,
      lang,
      utmSource,
      utmCampaign,
      sourceApp: 'flykrav',
      status: 'CAPTURED',
      createdAt: new Date().toISOString(),
    };

    if (adminDb) {
      try {
        await adminDb.collection('claim_leads').doc(leadId).set(record);
      } catch (err) {
        console.warn('[API /flights/leads] Firestore write error:', err);
      }
    }

    // Send concise confirmation + ATLAS Travel Club upsell via Resend (non-blocking)
    const resendKey = process.env.RESEND_API_KEY;
    const widgetUrl = process.env.NEXT_PUBLIC_MYFLYRIGHT_WIDGET_URL || '';
    if (resendKey) {
      const from = process.env.RESEND_FROM_EMAIL || 'FlyKrav / ATLAS <onboarding@resend.dev>';
      const subject =
        lang === 'no'
          ? `Din flysjekk for ${flightNumber}: Inntil €${estimatedEur} i mulig erstatning`
          : `Your flight check for ${flightNumber}: Up to €${estimatedEur} potential compensation`;

      const text =
        lang === 'no'
          ? `Hei,

Takk for at du sjekket flygning ${flightNumber}${flightDate ? ` (${flightDate})` : ''} hos FlyKrav (drevet av HARD ROCK CAPITAL LTD).

Estimert lovfestet krav (EC 261/2004 / UK 261):
• Flygning: ${flightNumber}${depIata && arrIata ? ` (${depIata} → ${arrIata})` : ''}
• Passasjerer: ${passengers}
• Estimert utbetaling: Inntil €${estimatedEur} (ca. ${Math.round(estimatedEur * 11.7).toLocaleString('no-NO')} kr)
• Referanse: ${leadId}

${widgetUrl ? `Fullfør kravet nå (0 kr i forskudd, No Win No Fee):\n${widgetUrl}\n\n` : ''}Tips for fremtidige reiser — ATLAS Travel Club:
Én enkelt godkjent kortdistanse-erstatning (€250) dekker over 2 års medlemskap i vår private reiseklubb ATLAS Travel Club (1 290 kr / €110 per år) — med automatisk Flight Guardian-overvåking på alle fremtidige flygninger og rå engrospriser på hotell og reise (0 kr påslag, 100% verdigaranti på gjennomførte reiser):
https://atlasclub.web.app

Med vennlig hilsen,
FlyKrav / HARD ROCK CAPITAL LTD (UK Company No. 16833237)`
          : `Hello,

Thank you for checking flight ${flightNumber}${flightDate ? ` (${flightDate})` : ''} with FlightClaim (operated by HARD ROCK CAPITAL LTD).

Estimated statutory entitlement (EC 261/2004 & UK 261):
• Flight: ${flightNumber}${depIata && arrIata ? ` (${depIata} → ${arrIata})` : ''}
• Passengers: ${passengers}
• Estimated payout: Up to €${estimatedEur}
• Reference: ${leadId}

${widgetUrl ? `Complete your claim now (£0 upfront, No Win No Fee):\n${widgetUrl}\n\n` : ''}Protect every future trip — ATLAS Travel Club:
Just one recovered short-haul flight (€250) pays for over 2 years of ATLAS Travel Club (€110/year) — including automatic Flight Guardian disruption monitoring and raw wholesale net rates on hotels and travel (0% markup, 100% Money-Back Value Guarantee on completed bookings):
https://atlasclub.web.app

Best regards,
FlightClaim / HARD ROCK CAPITAL LTD (UK Company No. 16833237)`;

      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [email], subject, text }),
        signal: AbortSignal.timeout(6000),
      }).catch((e) => console.warn('[API /flights/leads] Resend error:', e?.message));
    }

    return NextResponse.json(
      {
        success: true,
        leadId,
        myflyrightWidgetUrl: widgetUrl,
      },
      { headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Lead capture failed' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
