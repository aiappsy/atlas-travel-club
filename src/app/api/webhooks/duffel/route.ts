import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { processDisruptionClaim, FlightDisruptionEvent } from '@/lib/flights/claimAutomation';

/**
 * Duffel Webhooks Endpoint (/api/webhooks/duffel)
 * Handles real-time Duffel `order.airline_initiated_change_detected` events.
 * Compares `removed` (original scheduled) vs `added` (revised/delayed) segment timestamps.
 * 
 * When a delay exceeds the 3-hour statutory threshold or cancellation occurs:
 * 1. Verifies Great-Circle distance and NOAA METAR weather conditions.
 * 2. Proactively alerts the member that a valid EC 261 / UK 261 claim is available.
 * 3. Automatically dispatches the verified claim dossier to our European Legal Partner API.
 */
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signatureHeader = req.headers.get('x-duffel-signature') || '';
    const webhookSecret = process.env.DUFFEL_WEBHOOK_SECRET || '';

    // Verify HMAC signature if DUFFEL_WEBHOOK_SECRET is configured
    if (webhookSecret && signatureHeader) {
      const parts = Object.fromEntries(
        signatureHeader.split(',').map((part) => part.trim().split('='))
      );
      const timestamp = parts['t'];
      const v1Signature = parts['v1'];
      if (timestamp && v1Signature) {
        const signedPayload = `${timestamp}.${rawBody}`;
        const expectedSig = crypto
          .createHmac('sha256', webhookSecret)
          .update(signedPayload)
          .digest('hex');
        if (expectedSig !== v1Signature) {
          return NextResponse.json({ error: 'Invalid Duffel webhook signature' }, { status: 401 });
        }
      }
    }

    const event = JSON.parse(rawBody);
    const eventType: string = event?.type || '';
    const data = event?.data || {};

    if (
      eventType === 'order.airline_initiated_change_detected' ||
      eventType.includes('airline_initiated_change')
    ) {
      const removedSlices = data?.removed || [];
      const addedSlices = data?.added || [];

      const origFirstSlice = removedSlices[0];
      const origSegments = origFirstSlice?.segments || [];
      const origFirstSegment = origSegments[0];
      const origFinalSegment = origSegments[origSegments.length - 1] || origFirstSegment;

      const newFirstSlice = addedSlices[0];
      const newSegments = newFirstSlice?.segments || [];
      const newFinalSegment = newSegments[newSegments.length - 1];

      let delayHours = 0;
      const isCancelled = removedSlices.length > 0 && addedSlices.length === 0;

      if (origFinalSegment?.arriving_at && newFinalSegment?.arriving_at) {
        const origArrivalMs = new Date(origFinalSegment.arriving_at).getTime();
        const newArrivalMs = new Date(newFinalSegment.arriving_at).getTime();
        delayHours = Math.round(((newArrivalMs - origArrivalMs) / (1000 * 60 * 60)) * 100) / 100;
      }

      const eligibleForEc261 = isCancelled || delayHours >= 3;
      let automatedClaimRecord = null;

      // PROACTIVE AUTOMATION TRIGGER: Delay >= 3h or Cancellation
      if (eligibleForEc261) {
        const depIata =
          origFirstSegment?.origin?.iata_code || origFirstSegment?.departing_at_iata || 'LHR';
        const arrIata =
          origFinalSegment?.destination?.iata_code || origFinalSegment?.arriving_at_iata || 'JFK';
        const flightNumber =
          origFirstSegment?.marketing_carrier_flight_number ||
          `${origFirstSegment?.operating_carrier?.iata_code || 'XX'}${origFirstSegment?.flight_number || '100'}`;
        const carrierCode =
          origFirstSegment?.operating_carrier?.iata_code ||
          origFirstSegment?.marketing_carrier?.iata_code ||
          flightNumber.substring(0, 2);

        const disruptionPayload: FlightDisruptionEvent = {
          orderId: data?.order_id || data?.id || `ORD-${Date.now()}`,
          pnr: data?.booking_reference || data?.pnr || 'PNR-AUTO',
          flightNumber,
          carrierCode,
          depIata,
          arrIata,
          scheduledArrival: origFinalSegment?.arriving_at || new Date().toISOString(),
          actualArrival: newFinalSegment?.arriving_at || new Date().toISOString(),
          delayHours: Math.max(delayHours, isCancelled ? 4.0 : 3.0),
          isCancelled,
          passengers: (data?.passengers || []).map((p: any) => ({
            name: `${p.given_name || 'Member'} ${p.family_name || 'Traveler'}`.trim(),
            email: p.email || 'member@atlasclub.vip',
            ticketNumber: p.ticket_number || undefined,
          })),
        };

        if (disruptionPayload.passengers.length === 0) {
          disruptionPayload.passengers.push({
            name: 'ATLAS Club Member',
            email: 'member@atlasclub.vip',
          });
        }

        // Trigger dual dispatch: Member Alert + Legal Partner API Handshake
        automatedClaimRecord = await processDisruptionClaim(disruptionPayload);
      }

      return NextResponse.json({
        received: true,
        eventType,
        orderId: data?.order_id || data?.id || null,
        isCancelled,
        calculatedArrivalDelayHours: delayHours,
        eligibleForEc261,
        automatedClaimDispatched: automatedClaimRecord !== null,
        claimDetails: automatedClaimRecord,
        processedAt: new Date().toISOString(),
      });
    }

    return NextResponse.json({
      received: true,
      eventType,
      processedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to process Duffel webhook' },
      { status: 400 }
    );
  }
}
