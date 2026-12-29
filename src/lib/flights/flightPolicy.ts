/**
 * Atlas Travel Club - 0% Risk Flight Architecture & Cost-Clearing Model
 * 
 * CORE RULES:
 * 1. Zero Retail Markup: Atlas passes direct airline NDC/GDS fares and ancillaries (seats, bags, meals) at exact airline cost via Direct Airline NDC.
 * 2. Zero Club Profit Fee: Atlas adds $0.00 in club booking fees or ancillary markups.
 * 3. Carrier Tariff Pass-Through: All flight tickets are subject to operating airline
 *    conditions of carriage. Atlas does not fund cancellations or carrier bankruptcies out of pocket.
 * 4. EU261 Disruption Protection: Club members receive automatic flight schedule-change webhook monitoring
 *    and 0%-fee statutory EC 261 / UK 261 claim dossier generation included in membership.
 */

export interface FlightFareBreakdown {
  baseNetFare: number;
  airportTaxesAndSecurity: number;
  ticketingAndPnrFee: number; // $0 club fee
  sentinelProtectionFee: number; // $0 (Included in membership)
  totalClubFee: number; // $0.00
  merchantProcessingFee: number;
  totalAmountCharged: number;
  retailOtaComparison: number; // What commercial retail sites charge with their markup & ancillary drip fees
  memberInstantSavings: number;
  paymentMode: 'direct_carrier_pass_through' | 'merchant_at_cost';
  carrierNotice: string;
}

export interface FlightLegalDisclosure {
  ticketingAuthority: string;
  tariffDisclaimer: string;
  cancellationPolicy: string;
  eu261Protection: string;
}

export const FLIGHT_LEGAL_DISCLOSURES: FlightLegalDisclosure = {
  ticketingAuthority:
    'Flight bookings are cleared through accredited IATA/NDC carrier settlement networks (Accredited IATA/NDC Operating Airlines) under HARD ROCK CAPITAL LTD. Atlas Travel Club acts strictly as a private membership purchasing club with 0% markup on fares, seats, bags, and meals.',
  tariffDisclaimer:
    'All flights are ticketed subject to the operating airline’s published Conditions of Carriage and fare tariff rules.',
  cancellationPolicy:
    'Non-refundable tickets cannot be refunded once issued. If an airline approves a ticket refund or schedule change, funds are returned directly to the passenger pursuant to carrier policy.',
  eu261Protection:
    'Atlas Travel Club monitors booked member flights via carrier schedule-change webhooks and NOAA/ICAO METAR weather logs. Under Regulation (EC) No 261/2004 & UK 261, eligible delays of 3+ hours or cancellations qualify for up to €600 in direct airline compensation with 0% commission deducted.',
};

/**
 * Computes 0%-markup flight cost clearing for any ticket
 */
export function calculateFlightClearingSummary(
  baseNetFare: number,
  airportTaxes: number = 45,
  paymentMethod: 'card_pass_through' | 'atlas_merchant' = 'card_pass_through'
): FlightFareBreakdown {
  const pnrIssuanceFee = 0.0; // $0 club booking fee
  const sentinelProtectionFee = 0.0; // Included at $0 in annual membership
  const totalClubFee = 0.0;

  if (paymentMethod === 'card_pass_through') {
    const total = Math.round((baseNetFare + airportTaxes) * 100) / 100;
    // Typical commercial retail portal adds 7-10% markup + $25-$35 booking/ancillary drip fees
    const retailOta = Math.round((baseNetFare * 1.08 + airportTaxes + 25) * 100) / 100;
    const savings = Math.max(0, Math.round((retailOta - total) * 100) / 100);

    return {
      baseNetFare,
      airportTaxesAndSecurity: airportTaxes,
      ticketingAndPnrFee: pnrIssuanceFee,
      sentinelProtectionFee,
      totalClubFee,
      merchantProcessingFee: 0.0,
      totalAmountCharged: total,
      retailOtaComparison: retailOta,
      memberInstantSavings: savings,
      paymentMode: 'direct_carrier_pass_through',
      carrierNotice:
        'Direct Airline NDC Clearing via Direct Airline NDC + Included EC 261 Protection. 0% retail markup on fares, seats, luggage, or meals.',
    };
  } else {
    const subtotal = baseNetFare + airportTaxes;
    const processingFee = 0.0;
    const total = Math.round(subtotal * 100) / 100;
    const retailOta = Math.round((baseNetFare * 1.08 + airportTaxes + 35) * 100) / 100;
    const savings = Math.max(0, Math.round((retailOta - total) * 100) / 100);

    return {
      baseNetFare,
      airportTaxesAndSecurity: airportTaxes,
      ticketingAndPnrFee: pnrIssuanceFee,
      sentinelProtectionFee,
      totalClubFee,
      merchantProcessingFee: processingFee,
      totalAmountCharged: total,
      retailOtaComparison: retailOta,
      memberInstantSavings: savings,
      paymentMode: 'merchant_at_cost',
      carrierNotice:
        'Direct Net Airline Settlement: Official airline tariff on fare, seats, and luggage with $0 ATLAS markup.',
    };
  }
}
