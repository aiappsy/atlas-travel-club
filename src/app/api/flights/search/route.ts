import { NextRequest, NextResponse } from 'next/server';
import { duffelProvider, DuffelNormalizedFlight } from '@/lib/providers/duffel';
import { resolveAirportIata } from '@/lib/flights/airportResolver';

export const dynamic = 'force-dynamic';

function formatCabinLabel(c: string): 'Economy' | 'Premium Economy' | 'Business' | 'First' {
  const up = c.toUpperCase();
  if (up.includes('FIRST')) return 'First';
  if (up.includes('BUSINESS')) return 'Business';
  if (up.includes('PREMIUM')) return 'Premium Economy';
  return 'Economy';
}

function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

async function searchNuiteeFlights(params: {
  origin: string;
  destination: string;
  departureDate: string;
  cabinClass: string;
  adults: number;
}): Promise<DuffelNormalizedFlight[]> {
  const apiKey = process.env.LITEAPI_PROD_KEY || process.env.LITEAPI_SANDBOX_KEY || '';
  if (!apiKey) return [];

  const cabinMap: Record<string, string> = {
    economy: 'ECONOMY',
    premium_economy: 'PREMIUM_ECONOMY',
    business: 'BUSINESS',
    first: 'FIRST',
  };

  const payload: Record<string, any> = {
    legs: [{ origin: params.origin, destination: params.destination, date: params.departureDate }],
    adults: Math.max(1, params.adults),
    currency: 'EUR',
  };
  const mappedCabin = cabinMap[params.cabinClass.toLowerCase()];
  if (mappedCabin) payload.cabinClass = mappedCabin;

  const res = await fetch('https://api.liteapi.travel/v3.0/flights/rates', {
    method: 'POST',
    headers: {
      'X-API-Key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) return [];
  const raw = await res.json();
  const block = Array.isArray(raw?.data) ? raw.data[0] : raw?.data;
  const journeys = Array.isArray(block?.journeys) ? block.journeys : [];

  return journeys.slice(0, 25).map((j: any, idx: number): DuffelNormalizedFlight => {
    const cheapest = j.cheapestOffer || (Array.isArray(j.offers) ? j.offers[0] : {}) || {};
    const disp = cheapest.pricing?.display || {};
    const segs = Array.isArray(j.segments) ? j.segments : [];
    const first = segs[0] || {};
    const last = segs[segs.length - 1] || first;
    const carrier = first.carrier || {};
    const flight = first.flight || {};
    const total = Number(disp.total ?? 0);
    const base = Number(disp.base ?? total * 0.75);
    const taxes = Number(disp.taxes ?? Math.max(0, total - base));
    const retailComp = Math.round(total * 1.12);
    const stopsCount = Math.max(0, segs.length - 1);
    const mins = Number(j.totalDuration?.minutes || first.duration?.minutes || 0);

    return {
      id: cheapest.offerId || j.journeyKey || `nuitee_${idx}`,
      offerId: cheapest.offerId || j.journeyKey || `nuitee_${idx}`,
      airlineName: carrier.marketingName || carrier.operatingName || carrier.marketingCode || 'Airline',
      airlineCode: carrier.marketingCode || '',
      airlineLogoUrl: carrier.marketingLogo || undefined,
      flightNumber: `${carrier.marketingCode || ''}${flight.marketingNumber || ''}`,
      departureAirport: first.originCode || params.origin,
      departureCity: first.originName || params.origin,
      departureTime: first.departureTime || '',
      arrivalAirport: last.destinationCode || params.destination,
      arrivalCity: last.destinationName || params.destination,
      arrivalTime: last.arrivalTime || '',
      duration: formatDuration(mins),
      stops: stopsCount === 0 ? 'Direct' : `${stopsCount} Stop${stopsCount > 1 ? 's' : ''}`,
      aircraft: first.aircraft?.name || 'Commercial Jet',
      cabinClass: formatCabinLabel(cheapest.cabinClass || params.cabinClass),
      currency: disp.currency || 'EUR',
      baseNetFare: base,
      airportTaxes: taxes,
      totalAtCost: total,
      retailOtaComparison: retailComp,
      memberInstantSavings: Math.max(0, retailComp - total),
      baggageAllowance: cheapest.baggage?.hasCheckedBag ? 'Cabin + Checked Bag' : 'Cabin Bag Included',
      rawOffer: j,
    };
  });
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const rawOrigin = (searchParams.get('origin') || 'LHR').trim();
    const rawDest = (searchParams.get('destination') || 'JFK').trim();

    const origin = resolveAirportIata(rawOrigin, 'LHR');
    const destination = resolveAirportIata(rawDest, 'JFK');

    const departureDate =
      searchParams.get('departureDate') ||
      new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];
    const cabin =
      (searchParams.get('cabinClass')?.toLowerCase() as
        | 'economy'
        | 'premium_economy'
        | 'business'
        | 'first') || 'business';
    const adults = parseInt(searchParams.get('adults') || '1', 10);

    let flights = await searchNuiteeFlights({
      origin,
      destination,
      departureDate,
      cabinClass: cabin,
      adults,
    });
    let provider = 'nuitee_connect_flights';

    if (flights.length === 0) {
      flights = await duffelProvider.searchFlights({
        origin,
        destination,
        departureDate,
        cabinClass: cabin,
        adults,
      });
      provider = 'duffel';
    }

    return NextResponse.json({
      success: true,
      provider,
      origin,
      destination,
      departureDate,
      cabinClass: cabin,
      totalOffers: flights.length,
      flights,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error?.message || 'Failed to search live flight offers',
      },
      { status: 500 }
    );
  }
}
