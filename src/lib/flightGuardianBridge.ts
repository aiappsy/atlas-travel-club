/**
 * ATLAS FLIGHT GUARDIAN — AUTOMATED BRIDGE CLIENT
 * Synchronizes confirmed flight bookings from the main ATLAS Travel Club platform
 * into the Flight Guardian ACARS monitoring and disruption engine.
 * Governance: HARD ROCK CAPITAL LTD (UK Reg #16833237)
 */

import { adminDb } from '@/lib/firebaseAdmin';

export interface FlightRegistrationPayload {
  pnr: string;
  flightNumber: string;
  departureDate: string;
  depIata?: string;
  arrIata?: string;
  memberEmail: string;
  memberPhone?: string;
  passengerNames: string[];
  userId?: string;
}

export async function registerFlightWithGuardian(payload: FlightRegistrationPayload): Promise<boolean> {
  const normalizedFlight = payload.flightNumber.toUpperCase().replace(/\s+/g, '');
  let persisted = false;

  // 1. Persist directly to Firestore `tracked_flights` so the scheduled FlightAware monitor tracks it
  if (adminDb) {
    try {
      const docId = `${payload.pnr}_${normalizedFlight}_${payload.departureDate.slice(0, 10)}`.replace(/[^A-Za-z0-9_-]/g, '');
      await adminDb.collection('tracked_flights').doc(docId).set(
        {
          pnr: payload.pnr,
          flightNumber: normalizedFlight,
          carrierCode: normalizedFlight.substring(0, 2),
          departureDate: payload.departureDate,
          depIata: (payload.depIata || '').toUpperCase(),
          arrIata: (payload.arrIata || '').toUpperCase(),
          memberEmail: payload.memberEmail,
          memberPhone: payload.memberPhone || '',
          passengerNames: payload.passengerNames,
          userId: payload.userId || null,
          status: 'MONITORING',
          registeredVia: 'ATLAS_TRAVEL_CLUB_MAIN_APP',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      persisted = true;
    } catch (err) {
      console.warn('[FlightGuardianBridge] Firestore persistence error:', err);
    }
  }

  // 2. Optional external Guardian microservice bridge if configured
  const guardianEndpoint = process.env.FLIGHT_GUARDIAN_API_URL;
  if (!guardianEndpoint) {
    return persisted;
  }

  try {
    const res = await fetch(`${guardianEndpoint}/api/v1/flights/monitor`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        pnr: payload.pnr,
        flightNumber: normalizedFlight,
        departureDate: payload.departureDate,
        memberEmail: payload.memberEmail,
        memberPhone: payload.memberPhone || '',
        passengerNames: payload.passengerNames,
        registeredVia: 'ATLAS_TRAVEL_CLUB_MAIN_APP',
      }),
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) {
      console.warn(`[FlightGuardianBridge] External bridge returned status: ${res.status}`);
      return persisted;
    }

    const data = await res.json();
    return persisted || Boolean(data.success);
  } catch (err) {
    console.warn('[FlightGuardianBridge] External bridge unreachable:', err);
    return persisted;
  }
}
