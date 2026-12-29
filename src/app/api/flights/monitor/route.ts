import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { registerFlightWithGuardian } from '@/lib/flightGuardianBridge';
import { processDisruptionClaim } from '@/lib/flights/claimAutomation';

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
 * POST /api/flights/monitor
 * Registers a member's flight (ATLAS-booked or external, including The Hemingway Desk)
 * into Firestore `tracked_flights` so the scheduled FlightAware monitor automatically
 * watches for >=3h delays or cancellations.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { flightNumber, departureDate, depIata, arrIata, memberEmail, passengerNames, pnr, userId } = body;

    if (!flightNumber || !departureDate || !memberEmail) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: flightNumber, departureDate, memberEmail' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const ok = await registerFlightWithGuardian({
      pnr: pnr || `EXT-${Date.now()}`,
      flightNumber,
      departureDate,
      depIata: depIata || '',
      arrIata: arrIata || '',
      memberEmail,
      passengerNames: Array.isArray(passengerNames) && passengerNames.length > 0 ? passengerNames : ['ATLAS Member'],
      userId: userId || undefined,
    });

    return NextResponse.json(
      {
        success: ok,
        message: ok
          ? `Flight ${flightNumber.toUpperCase()} registered for proactive EC261/UK261 monitoring`
          : 'Firestore not initialized in this environment',
      },
      { headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Monitor registration failed' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

/**
 * GET /api/flights/monitor
 * Scheduled cron endpoint (call every 1-2 hours via Cloud Scheduler with `x-cron-secret`).
 * Polls FlightAware AeroAPI for all active `tracked_flights` in Firestore,
 * detects cancellations or arrival delays >= 3 hours (10,800s), persists verified claims
 * to `flight_claims`, and alerts the member via Resend.
 */
export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const provided = req.headers.get('x-cron-secret') || new URL(req.url).searchParams.get('secret');
    if (provided !== cronSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  if (!adminDb) {
    return NextResponse.json({ error: 'Firestore Admin not initialized' }, { status: 503 });
  }

  const aeroKey = process.env.FLIGHTAWARE_AEROAPI_KEY || '';
  if (!aeroKey) {
    return NextResponse.json({ error: 'FLIGHTAWARE_AEROAPI_KEY not configured' }, { status: 503 });
  }

  try {
    const now = Date.now();
    const windowStartMs = now - 48 * 3600000; // flights departing up to 48h ago
    const windowEndMs = now + 6 * 3600000; // up to 6h ahead

    const snap = await adminDb.collection('tracked_flights').where('status', '==', 'MONITORING').limit(50).get();

    const summary = {
      checked: 0,
      claimsTriggered: 0,
      completedOnTime: 0,
      stillPending: 0,
      errors: [] as string[],
    };

    for (const doc of snap.docs) {
      const f = doc.data();
      const depMs = new Date(f.departureDate).getTime();
      if (isNaN(depMs) || depMs < windowStartMs || depMs > windowEndMs) {
        continue;
      }

      summary.checked++;
      const flightCode = String(f.flightNumber || '').toUpperCase().replace(/\s+/g, '');
      const startIso = new Date(depMs - 12 * 3600000).toISOString();
      const endIso = new Date(depMs + 24 * 3600000).toISOString();

      try {
        const res = await fetch(
          `https://aeroapi.flightaware.com/aeroapi/flights/${encodeURIComponent(flightCode)}?start=${encodeURIComponent(startIso)}&end=${encodeURIComponent(endIso)}`,
          {
            headers: { 'x-apikey': aeroKey, Accept: 'application/json' },
            signal: AbortSignal.timeout(10000),
          }
        );

        if (!res.ok) {
          summary.errors.push(`${flightCode}: AeroAPI HTTP ${res.status}`);
          continue;
        }

        const json = await res.json();
        const live = json?.flights?.[0];
        if (!live) {
          summary.stillPending++;
          continue;
        }

        const isCancelled = Boolean(live.cancelled);
        const arrivalDelaySec = Number(live.arrival_delay || 0);
        const delayHours = Math.round((arrivalDelaySec / 3600) * 100) / 100;
        const landed = Boolean(live.actual_in || live.actual_on);

        if (isCancelled || arrivalDelaySec >= 10800) {
          const paxNames: string[] = Array.isArray(f.passengerNames) && f.passengerNames.length > 0
            ? f.passengerNames
            : ['ATLAS Member'];

          const claimRecord = await processDisruptionClaim({
            orderId: doc.id,
            pnr: f.pnr || 'ATLAS',
            flightNumber: flightCode,
            carrierCode: flightCode.substring(0, 2),
            depIata: live.origin?.code_iata || f.depIata || 'OSL',
            arrIata: live.destination?.code_iata || f.arrIata || 'LHR',
            scheduledArrival: live.scheduled_in || live.scheduled_on || f.departureDate,
            actualArrival: live.actual_in || live.actual_on || live.estimated_in || new Date().toISOString(),
            delayHours: isCancelled ? Math.max(delayHours, 4) : delayHours,
            isCancelled,
            passengers: paxNames.map((name) => ({ name, email: f.memberEmail })),
          });

          await doc.ref.update({
            status: 'CLAIM_TRIGGERED',
            claimId: claimRecord.claimId,
            detectedDelayHours: delayHours,
            isCancelled,
            lastCheckedAt: new Date().toISOString(),
          });
          summary.claimsTriggered++;
        } else if (landed) {
          await doc.ref.update({
            status: 'COMPLETED_ON_TIME',
            detectedDelayHours: delayHours,
            lastCheckedAt: new Date().toISOString(),
          });
          summary.completedOnTime++;
        } else {
          await doc.ref.update({ lastCheckedAt: new Date().toISOString() });
          summary.stillPending++;
        }
      } catch (err: any) {
        summary.errors.push(`${flightCode}: ${err?.message || 'poll error'}`);
      }
    }

    return NextResponse.json({ success: true, ...summary, ranAt: new Date().toISOString() });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Monitor run failed' }, { status: 500 });
  }
}
