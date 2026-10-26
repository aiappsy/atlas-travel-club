import { NextRequest, NextResponse } from 'next/server';
import { processDisruptionClaim, FlightDisruptionEvent } from '@/lib/flights/claimAutomation';

/**
 * Legal Partner Claims Dispatch API (/api/flights/claims/dispatch)
 * 
 * Receives verified flight disruption data and automatically:
 * 1. Checks NOAA METAR weather conditions and Great-Circle distance.
 * 2. Formats statutory entitlement (€250, €400, or €600).
 * 3. Proactively alerts the member.
 * 4. Dispatches the claim directly to our European Legal Partner API (AirHelp / MYFLYRIGHT / Compensair).
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const {
      flightNumber,
      carrierCode,
      depIata,
      arrIata,
      delayHours,
      passengers,
      pnr,
      isCancelled,
      orderId,
    } = body;

    if (!flightNumber || !depIata || !arrIata) {
      return NextResponse.json(
        { error: 'Missing mandatory flight parameters (flightNumber, depIata, arrIata)' },
        { status: 400 }
      );
    }

    const paxList = Array.isArray(passengers) && passengers.length > 0
      ? passengers
      : [{ name: 'ATLAS Member', email: 'member@atlasclub.vip' }];

    const event: FlightDisruptionEvent = {
      orderId: orderId || `ORD-${Date.now()}`,
      pnr: pnr || `PNR-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      flightNumber: flightNumber.toUpperCase().trim(),
      carrierCode: (carrierCode || flightNumber.substring(0, 2)).toUpperCase().trim(),
      depIata: depIata.toUpperCase().trim(),
      arrIata: arrIata.toUpperCase().trim(),
      scheduledArrival: body.scheduledArrival || new Date().toISOString(),
      actualArrival: body.actualArrival || new Date().toISOString(),
      delayHours: Number(delayHours) || 3.5,
      isCancelled: Boolean(isCancelled),
      passengers: paxList,
    };

    const record = await processDisruptionClaim(event);

    return NextResponse.json({
      success: true,
      message: 'Claim verified and automatically dispatched to European legal partner',
      record,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to dispatch claim to legal partner' },
      { status: 500 }
    );
  }
}
