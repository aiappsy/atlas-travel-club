import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.LITEAPI_PROD_KEY || process.env.LITEAPI_SANDBOX_KEY || '';
    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: 'Nuitée Connect API key not configured.' },
        { status: 500, headers: CORS_HEADERS }
      );
    }

    const body = await req.json();
    const origin = String(body.origin || '').trim().toUpperCase();
    const destination = String(body.destination || '').trim().toUpperCase();
    const departureDate = String(body.departureDate || '').trim();
    const returnDate = String(body.returnDate || '').trim();
    const adults = Math.max(1, Number(body.adults) || 1);
    const currency = String(body.currency || 'GBP').trim().toUpperCase();
    const cabinClass = String(body.cabinClass || '').trim().toUpperCase();

    if (!origin || !destination || !departureDate) {
      return NextResponse.json(
        { success: false, error: 'Origin, destination, and departureDate are required.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const legs: Array<{ origin: string; destination: string; date: string }> = [
      { origin, destination, date: departureDate },
    ];
    if (returnDate) {
      legs.push({ origin: destination, destination: origin, date: returnDate });
    }

    const payload: Record<string, any> = {
      legs,
      adults,
      currency,
    };
    if (cabinClass && cabinClass !== 'ALL') {
      payload.cabinClass = cabinClass;
    }

    const res = await fetch('https://api.liteapi.travel/v3.0/flights/rates', {
      method: 'POST',
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { success: false, error: `Nuitée Flights HTTP ${res.status}: ${errText.slice(0, 220)}` },
        { status: res.status, headers: CORS_HEADERS }
      );
    }

    const raw = await res.json();
    const block = Array.isArray(raw?.data) ? raw.data[0] : raw?.data;
    const journeys = Array.isArray(block?.journeys) ? block.journeys : [];

    const offers = journeys.slice(0, 25).map((j: any) => {
      const cheapest = j.cheapestOffer || (Array.isArray(j.offers) ? j.offers[0] : {}) || {};
      const disp = cheapest.pricing?.display || {};
      const segs = Array.isArray(j.segments) ? j.segments : [];
      const outboundSegs = segs.filter((s: any) => s.direction === 'OUTBOUND');
      const inboundSegs = segs.filter((s: any) => s.direction === 'INBOUND');
      const firstOut = outboundSegs[0] || segs[0] || {};
      const lastOut = outboundSegs[outboundSegs.length - 1] || firstOut;
      const carrier = firstOut.carrier || {};
      const flight = firstOut.flight || {};

      const stopsOut = Math.max(0, outboundSegs.length - 1);
      const stopsIn = inboundSegs.length > 0 ? Math.max(0, inboundSegs.length - 1) : null;

      return {
        offerId: cheapest.offerId || j.journeyKey || '',
        airline: carrier.marketingName || carrier.operatingName || carrier.marketingCode || 'Airline',
        carrierCode: carrier.marketingCode || '',
        flightNumber: `${carrier.marketingCode || ''}${flight.marketingNumber || ''}`,
        origin: firstOut.originCode || origin,
        destination: lastOut.destinationCode || destination,
        departureTime: firstOut.departureTime || '',
        arrivalTime: lastOut.arrivalTime || '',
        outboundStops: stopsOut,
        inboundStops: stopsIn,
        totalDurationMinutes: j.totalDuration?.minutes || firstOut.duration?.minutes || 0,
        price: Number(disp.total ?? 0),
        base: Number(disp.base ?? 0),
        taxes: Number(disp.taxes ?? 0),
        currency: disp.currency || currency,
        cabin: cheapest.cabinClass || cabinClass || 'ECONOMY',
        hasCarryOnBag: Boolean(cheapest.baggage?.hasCarryOnBag),
        hasCheckedBag: Boolean(cheapest.baggage?.hasCheckedBag),
        segmentsCount: segs.length,
      };
    });

    offers.sort((a: any, b: any) => a.price - b.price);

    return NextResponse.json(
      {
        success: true,
        provider: 'Nuitée Connect Flights (Live)',
        count: offers.length,
        offers,
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err: any) {
    console.error('[HEMINGWAY FLIGHTS] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Flight search failed.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
