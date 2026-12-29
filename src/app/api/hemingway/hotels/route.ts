import { NextRequest, NextResponse } from 'next/server';
import { ratehawkProvider } from '@/lib/providers/ratehawk';
import { webbedsProvider } from '@/lib/providers/webbeds';
import { liteapiProvider } from '@/lib/providers/liteapi';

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
    const body = await req.json();
    const destination = String(body.destination || '').trim();
    const checkIn = String(body.checkIn || '').trim();
    const checkOut = String(body.checkOut || '').trim();
    const adults = Math.max(1, parseInt(String(body.adults || '2'), 10) || 2);
    const rooms = Math.max(1, parseInt(String(body.rooms || '1'), 10) || 1);
    const currency = String(body.currency || 'EUR').trim().toUpperCase();

    if (!destination || !checkIn || !checkOut) {
      return NextResponse.json(
        { error: 'destination, checkIn, and checkOut are required.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const [liteapiRates, ratehawkRates, webbedsRates] = await Promise.all([
      liteapiProvider
        .searchWholesaleRates(destination, checkIn, checkOut, {
          adults,
          rooms,
          children: 0,
          currency,
        })
        .then((list) => list.map((r) => ({ ...r, source: 'LiteAPI / Nuitée' })))
        .catch(() => []),
      ratehawkProvider
        .searchWholesaleRates(destination, checkIn, checkOut, {
          adults,
          rooms,
          children: 0,
        })
        .then((list) => list.map((r) => ({ ...r, source: 'RateHawk' })))
        .catch(() => []),
      webbedsProvider
        .searchWholesaleRates(destination, checkIn, checkOut, {
          adults,
          rooms,
          children: 0,
          currency,
        })
        .then((list) => list.map((r) => ({ ...r, source: 'WebBeds' })))
        .catch(() => []),
    ]);

    const combined = [...liteapiRates, ...ratehawkRates, ...webbedsRates]
      .filter((r) => r && r.hotelName && Number(r.rawWholesaleNetPrice) > 0)
      .sort((a, b) => Number(a.rawWholesaleNetPrice) - Number(b.rawWholesaleNetPrice))
      .slice(0, 60)
      .map((r) => ({
        hotelName: r.hotelName,
        roomType: r.roomType || 'Standard Room',
        netPrice: Math.round(Number(r.rawWholesaleNetPrice)),
        currency: (r.currency || currency).toUpperCase(),
        source: r.source,
      }));

    return NextResponse.json(
      {
        count: combined.length,
        providers: {
          liteapi: liteapiRates.length,
          ratehawk: ratehawkRates.length,
          webbeds: webbedsRates.length,
        },
        results: combined,
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err) {
    console.error('[Hemingway Hotels API] Error:', err);
    return NextResponse.json(
      { error: 'Failed to search wholesale hotel rates.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
