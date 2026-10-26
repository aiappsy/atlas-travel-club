/**
 * ATLAS FLIGHT GUARDIAN — AUTOMATED BRIDGE CLIENT
 * Synchronizes confirmed flight bookings from the main ATLAS Travel Club platform
 * into the Flight Guardian ACARS monitoring and disruption engine.
 * Governance: HARD ROCK CAPITAL LTD (UK Reg #16833237)
 */

export interface FlightRegistrationPayload {
  pnr: string;
  flightNumber: string;
  departureDate: string;
  memberEmail: string;
  memberPhone?: string;
  passengerNames: string[];
}

export async function registerFlightWithGuardian(payload: FlightRegistrationPayload): Promise<boolean> {
  const guardianEndpoint = process.env.FLIGHT_GUARDIAN_API_URL || 'http://localhost:3006';

  try {
    const res = await fetch(`${guardianEndpoint}/api/v1/flights/monitor`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        pnr: payload.pnr,
        flightNumber: payload.flightNumber,
        departureDate: payload.departureDate,
        memberEmail: payload.memberEmail,
        memberPhone: payload.memberPhone || '+4740059493',
        passengerNames: payload.passengerNames,
        registeredVia: 'ATLAS_TRAVEL_CLUB_MAIN_APP',
      }),
    });

    if (!res.ok) {
      console.warn(`[FlightGuardianBridge] Registration returned status: ${res.status}`);
      return false;
    }

    const data = await res.json();
    return Boolean(data.success);
  } catch (err) {
    // Graceful fallback: log and allow booking to proceed without interruption
    console.warn('[FlightGuardianBridge] Background bridge notification notice:', err);
    return false;
  }
}
