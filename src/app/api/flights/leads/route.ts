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

    // 1. Live FlightAware check if a real flight number was provided
    const aeroKey = process.env.FLIGHTAWARE_AEROAPI_KEY || '';
    let flightAwareMatch = false;
    let verifiedClaimable = false;
    let detectedDelayHours: number | null = null;
    let detectedCancelled = false;
    let detectedRoute = depIata && arrIata ? `${depIata} → ${arrIata}` : '';
    let aeroStatus = '';

    if (aeroKey && flightNumber && flightNumber !== 'SURVEY' && /^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(flightNumber)) {
      try {
        let aeroUrl = `https://aeroapi.flightaware.com/aeroapi/flights/${encodeURIComponent(flightNumber)}`;
        if (flightDate) {
          const d = new Date(flightDate);
          if (!isNaN(d.getTime())) {
            const start = new Date(d.getTime() - 12 * 3600000).toISOString();
            const end = new Date(d.getTime() + 24 * 3600000).toISOString();
            aeroUrl += `?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
          }
        }
        const aeroRes = await fetch(aeroUrl, {
          headers: { 'x-apikey': aeroKey, Accept: 'application/json' },
          signal: AbortSignal.timeout(7000),
        });
        if (aeroRes.ok) {
          const aeroJson = await aeroRes.json();
          const live = aeroJson?.flights?.[0];
          if (live) {
            flightAwareMatch = true;
            detectedCancelled = Boolean(live.cancelled);
            const delaySec = Number(live.arrival_delay || 0);
            detectedDelayHours = Math.round((delaySec / 3600) * 100) / 100;
            verifiedClaimable = detectedCancelled || delaySec >= 10800; // >= 3 hours
            aeroStatus = String(live.status || '');
            if (live.origin?.code_iata && live.destination?.code_iata) {
              detectedRoute = `${live.origin.code_iata} → ${live.destination.code_iata}`;
            }
          }
        }
      } catch (err: any) {
        console.warn('[API /flights/leads] FlightAware check notice:', err?.message);
      }
    }

    const isUnclaimedSurveyLead =
      disruptionType.startsWith('survey|') &&
      (disruptionType.includes('q2:never_claimed') || disruptionType.includes('q2:rejected'));

    const record = {
      leadId,
      email,
      flightNumber,
      flightDate,
      depIata,
      arrIata,
      detectedRoute,
      passengers,
      disruptionType,
      estimatedEur,
      lang,
      utmSource,
      utmCampaign,
      sourceApp: 'flykrav',
      flightAwareMatch,
      verifiedClaimable,
      detectedDelayHours,
      detectedCancelled,
      aeroStatus,
      status: verifiedClaimable ? 'VERIFIED_CLAIMABLE' : isUnclaimedSurveyLead ? 'HOT_SURVEY_LEAD' : 'CAPTURED',
      createdAt: new Date().toISOString(),
    };

    if (adminDb) {
      try {
        await adminDb.collection('claim_leads').doc(leadId).set(record);
      } catch (err) {
        console.warn('[API /flights/leads] Firestore write error:', err);
      }
    }

    // 2. Instant Founder Alert Email whenever a claimable flight or hot lead matches!
    const resendKey = process.env.RESEND_API_KEY;
    const founderEmail = process.env.FOUNDER_ALERT_EMAIL || 'paljuritzen@gmail.com';
    const widgetUrl = process.env.NEXT_PUBLIC_MYFLYRIGHT_WIDGET_URL || '';

    if (resendKey && (verifiedClaimable || flightNumber !== 'SURVEY' || isUnclaimedSurveyLead)) {
      const from = process.env.RESEND_FROM_EMAIL || 'FlyKrav Alerts <onboarding@resend.dev>';
      const alertTag = verifiedClaimable
        ? '🚨 VERIFIED CLAIMABLE FLIGHT MATCH'
        : isUnclaimedSurveyLead
          ? '⚡ HOT UNCLAIMED SURVEY LEAD'
          : '✈️ NEW FLIGHT CLAIM CHECK';

      const myflyrightEstEur = Math.round(estimatedEur * 0.07 * 100) / 100; // 28% of 25% fee
      const alertSubject = `${alertTag}: ${flightNumber}${flightDate ? ` (${flightDate})` : ''} — €${estimatedEur} | ${email}`;
      const alertText = `${alertTag}

• Lead ID: ${leadId}
• Passenger Email: ${email}
• Flight: ${flightNumber}${detectedRoute ? ` (${detectedRoute})` : ''}
• Flight Date: ${flightDate || 'Not provided'}
• Passengers: ${passengers}
• Estimated Statutory Claim: €${estimatedEur} (Est. your 28% MyFlyRight share: €${myflyrightEstEur})
• Source / UTM: ${utmSource}${utmCampaign ? ` / ${utmCampaign}` : ''} (${lang.toUpperCase()})
• Type / Survey Answers: ${disruptionType}

FlightAware Live Verification:
• Matched in FlightAware: ${flightAwareMatch ? 'YES' : 'No (historical >14d or not found)'}
• Verified Claimable (>=3h / Cancelled): ${verifiedClaimable ? 'YES — CONFIRMED!' : 'Requires manual/historical verification'}
• Delay / Cancelled: ${detectedCancelled ? 'CANCELLED' : detectedDelayHours !== null ? `${detectedDelayHours} hours` : 'N/A'} ${aeroStatus ? `(${aeroStatus})` : ''}

Saved in Firestore collection: claim_leads/${leadId}`;

      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [founderEmail], subject: alertSubject, text: alertText }),
        signal: AbortSignal.timeout(6000),
      }).catch((e) => console.warn('[API /flights/leads] Founder alert email error:', e?.message));
    }

    // 3. Send concise confirmation + ATLAS Travel Club upsell to the traveler via Resend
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
        flightAwareMatch,
        verifiedClaimable,
        detectedDelayHours,
        detectedCancelled,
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
