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

function clean(val: unknown, maxLen = 300): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

const VALID_RATE_MODELS = [
  'promo_code',
  'free_room_half_board',
  'value_add_perks',
  'fixed_package',
  'channel_api',
] as const;

/**
 * POST /api/partners/onboard
 * Receives direct hotel onboarding + digital 1-page agreement signature
 * from atlaspartners.web.app / partners.atlastravelclub.com, stores in
 * Firestore `direct_hotel_partners`, and dispatches instant Resend emails.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const language = body.language === 'no' ? 'no' : 'en';
    const hotelName = clean(body.hotelName, 160);
    const country = clean(body.country, 80);
    const region = clean(body.region, 120);
    const category = clean(body.category, 100);
    const website = clean(body.website, 240);
    const roomCount = clean(body.roomCount, 40);
    const pmsSystem = clean(body.pmsSystem, 100);
    const channelManager = clean(body.channelManager, 100) || 'None / Direct Only';
    const propertyChannelId = clean(body.propertyChannelId, 120);
    const requestApiKey = Boolean(body.requestApiKey);

    const contactName = clean(body.contactName, 120);
    const contactTitle = clean(body.contactTitle, 100);
    const contactEmail = clean(body.contactEmail, 160).toLowerCase();
    const contactPhone = clean(body.contactPhone, 60);
    const reservationsEmail = clean(body.reservationsEmail, 160).toLowerCase() || contactEmail;

    const rateModel = VALID_RATE_MODELS.includes(body.rateModel)
      ? body.rateModel
      : 'promo_code';

    const stayLengths: string[] = Array.isArray(body.stayLengths)
      ? body.stayLengths.map((x: unknown) => clean(x, 60)).filter(Boolean).slice(0, 6)
      : ['1-2 Nights', '3-4 Nights', '5-7 Nights (Full Week)'];

    const discountPercent = clean(body.discountPercent, 20);
    const promoCode = clean(body.promoCode, 60);
    const bookingEngineUrl = clean(body.bookingEngineUrl, 300);
    const currency = clean(body.currency, 10) || (country.toLowerCase().includes('norway') ? 'NOK' : 'GBP');
    const publicRate = clean(body.publicRate, 40);
    const netRate = clean(body.netRate, 40);
    const packageNights = clean(body.packageNights, 60);
    const inclusions = clean(body.inclusions, 400);
    const channelHub = clean(body.channelHub, 100);

    // Free Room + Mandatory Half Board fields
    const halfBoardPricingType = body.halfBoardPricingType === 'guide_range' ? 'guide_range' : 'exact';
    const halfBoardExactPrice = clean(body.halfBoardExactPrice, 40);
    const halfBoardMinPrice = clean(body.halfBoardMinPrice, 40);
    const halfBoardMaxPrice = clean(body.halfBoardMaxPrice, 40);
    const halfBoardIncludes = clean(body.halfBoardIncludes, 300);

    // Value-Add / Luxury Perks fields
    const upgradePerk = clean(body.upgradePerk, 200);
    const hotelCreditAmount = clean(body.hotelCreditAmount, 160);
    const extraPerks = clean(body.extraPerks, 300);

    const settlementMethod = clean(body.settlementMethod, 160);
    const cancellationPolicy = clean(body.cancellationPolicy, 160) || 'Free cancellation up to 72 hours prior to arrival';

    const blackoutPresets: string[] = Array.isArray(body.blackoutPresets)
      ? body.blackoutPresets.map((x: unknown) => clean(x, 80)).filter(Boolean).slice(0, 15)
      : [];
    const customBlackouts = clean(body.customBlackouts, 400);
    const availabilityFloor =
      clean(body.availabilityFloor, 180) ||
      'Minimum 180 open nights/year (Sun-Thu & shoulder seasons) or Last Room Availability outside declared blackouts';

    const agreedTerms = Boolean(body.agreedTerms);
    const signatoryName = clean(body.signatoryName, 120);
    const signatoryTitle = clean(body.signatoryTitle, 100);

    if (!hotelName || !region || !contactName || !contactEmail || !contactEmail.includes('@')) {
      return NextResponse.json(
        { success: false, error: 'Missing required property or contact details (hotelName, region, contactName, valid contactEmail).' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    if (!agreedTerms || !signatoryName || !signatoryTitle) {
      return NextResponse.json(
        { success: false, error: 'Digital signature acceptance, signatoryName, and signatoryTitle are required.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const partnerId = `HTL-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const signedAtUtc = new Date().toISOString();
    const clientIp = clean(req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown', 100);
    const userAgent = clean(req.headers.get('user-agent') || 'unknown', 240);

    const record = {
      partnerId,
      status: 'pending_review',
      language,
      hotelName,
      country,
      region,
      category,
      website,
      roomCount,
      pmsSystem,
      channelManager,
      propertyChannelId,
      requestApiKey,
      partnerApiKey: null,
      contactName,
      contactTitle,
      contactEmail,
      contactPhone,
      reservationsEmail,
      rateModel,
      stayLengths,
      discountPercent,
      promoCode,
      bookingEngineUrl,
      currency,
      publicRate,
      netRate,
      packageNights,
      inclusions,
      channelHub,
      halfBoardPricingType,
      halfBoardExactPrice,
      halfBoardMinPrice,
      halfBoardMaxPrice,
      halfBoardIncludes,
      upgradePerk,
      hotelCreditAmount,
      extraPerks,
      settlementMethod,
      cancellationPolicy,
      blackoutPresets,
      customBlackouts,
      availabilityFloor,
      stopSellNoticeDays: 7,
      signatureAudit: {
        signatoryName,
        signatoryTitle,
        signedAtUtc,
        agreementVersion: 'v1.1',
        legalEntity: 'HARD ROCK CAPITAL LTD (Reg. No. 16833237)',
        clientIp,
        userAgent,
      },
      internalNotes: '',
      createdAt: signedAtUtc,
      updatedAt: signedAtUtc,
    };

    if (adminDb) {
      await adminDb.collection('direct_hotel_partners').doc(partnerId).set(record);
    } else {
      console.warn('[API /partners/onboard] adminDb unavailable; partner not persisted.');
    }

    const resendKey = process.env.RESEND_API_KEY || '';
    const founderEmail = process.env.FOUNDER_ALERT_EMAIL || 'paljuritzen@gmail.com';
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'ATLAS Partner Desk <onboarding@resend.dev>';

    let founderEmailSent = false;
    let partnerEmailSent = false;

    const halfBoardPriceText =
      halfBoardPricingType === 'guide_range'
        ? `Guide range ${halfBoardMinPrice || '?'}–${halfBoardMaxPrice || '?'} ${currency}/person/night`
        : `${halfBoardExactPrice || 'Standard menu price'} ${currency}/person/night`;

    const rateSummary =
      rateModel === 'promo_code'
        ? `Private CUG Promo Code: -${discountPercent || '25'}% off live BAR | Code: ${promoCode || 'TBD'} | Engine: ${bookingEngineUrl || 'N/A'}`
        : rateModel === 'free_room_half_board'
          ? `Free Room (0 ${currency}) + Mandatory Half Board: ${halfBoardPriceText} | Includes: ${halfBoardIncludes || 'Breakfast + Dinner/Buffet'}`
          : rateModel === 'value_add_perks'
            ? `Value-Add / Luxury Perks: Upgrade: ${upgradePerk || '1-cat upgrade'} | Credit/Voucher: ${hotelCreditAmount || 'TBD'} | Extras: ${extraPerks || 'Late checkout'}`
            : rateModel === 'fixed_package'
              ? `Fixed Off-Peak Net Package (${packageNights || '2 nights'}): ${netRate || 'TBD'} ${currency} net (vs. ${publicRate || 'N/A'} ${currency} retail) | Inclusions: ${inclusions || 'Breakfast'}`
              : `Connectivity Hub / Channel Manager API: ${channelHub || channelManager || pmsSystem || 'TBD'} (-${discountPercent || '25%'})`;

    const stayLengthsText = stayLengths.length ? stayLengths.join(', ') : 'Flexible (1-7 nights)';

    const blackoutSummary = [
      blackoutPresets.length ? blackoutPresets.join(', ') : 'Standard peak holidays',
      customBlackouts ? `Custom: ${customBlackouts}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    if (resendKey) {
      const founderSubject = `NEW SIGNED HOTEL PARTNER: ${hotelName} (${region}, ${country}) [${partnerId}]`;
      const founderText = `NEW DIRECT HOTEL PARTNER SIGNED VIA ATLAS PARTNER PORTAL

• Partner ID: ${partnerId}
• Property: ${hotelName} (${category || 'Independent Hotel'}, ${roomCount || '?'} rooms)
• Location: ${region}, ${country}
• Website: ${website || 'N/A'}

Booking Software & Tech Stack:
• PMS: ${pmsSystem || 'Not specified'}
• Channel Manager: ${channelManager}
• Property / Channel ID: ${propertyChannelId || 'Not provided'}
• Requested ATLAS Partner API Key: ${requestApiKey ? 'YES (auto-issued on approval in Admin)' : 'No'}

Primary Contact & Reservations:
• Contact: ${contactName} (${contactTitle})
• Email: ${contactEmail} | Phone: ${contactPhone || 'N/A'}
• Reservations Desk: ${reservationsEmail}

Agreed Commercial Model:
• ${rateSummary}
• Eligible Stay Lengths: ${stayLengthsText}
• Settlement: ${settlementMethod || 'Direct guest payment / Net 7 days post-checkout'}
• Cancellation: ${cancellationPolicy}

Blackouts & Availability:
• Declared Blackouts: ${blackoutSummary}
• Availability Floor: ${availabilityFloor}
• Ad-hoc Stop-Sell Notice: 7 days (confirmed stays 100% honored)

Digital Signature Audit:
• Signed By: ${signatoryName}, ${signatoryTitle}
• Timestamp (UTC): ${signedAtUtc}
• Agreement Version: v1.1 (${language.toUpperCase()})
• Client IP: ${clientIp}

Review, Approve & Issue API Key in Admin Portal: https://atlaspartners.web.app/admin.html`;

      const partnerSubject =
        language === 'no'
          ? `Bekreftelse på hotellpartnerskap – ${hotelName} & ATLAS Travel Club (${partnerId})`
          : `Hotel Partnership Confirmation – ${hotelName} & ATLAS Travel Club (${partnerId})`;

      const partnerText =
        language === 'no'
          ? `Hei ${contactName},

Takk for at dere registrerte ${hotelName} som direkte hotellpartner hos ATLAS Travel Club (drevet av HARD ROCK CAPITAL LTD, UK org.nr. 16833237).

Oppsummering av signert 1-sides partneravtale (Ref: ${partnerId}):
• Hotell & System: ${hotelName} (${region}) | PMS: ${pmsSystem} | Channel Manager: ${channelManager}
• Prismodell: ${rateSummary}
• Oppholdslengder: ${stayLengthsText}
• Sperredatoer (Blackout): ${blackoutSummary}
• Tilgjengelighet: ${availabilityFloor} (med 7 dagers varsel ved ad-hoc sperring; bekreftede bookinger honoreres alltid)
• Lukket medlemsklubb (CUG): Priser og goder vises utelukkende bak betalt medlemsinnlogging på https://atlastravelclub.com og indekseres aldri i søkemotorer.
• Signert digitalt av: ${signatoryName} (${signatoryTitle}) – ${signedAtUtc}

Neste steg:
Jeg går gjennom oppsettet i løpet av 24 timer og tar kontakt direkte for eventuell teknisk tilkobling / ATLAS Partner API-nøkkel og bilder før vi åpner for våre medlemmer.

Med vennlig hilsen,
Pål A. Juritzen
Grunnlegger og daglig leder
HARD ROCK CAPITAL LTD | ATLAS Travel Club
pal@atlastravelclub.com | +47 400 59 493
71-75 Shelton Street, Covent Garden, London, WC2H 9JQ, United Kingdom`
          : `Dear ${contactName},

Thank you for onboarding ${hotelName} as a Direct Hotel Partner with ATLAS Travel Club (operated by HARD ROCK CAPITAL LTD, UK Company No. 16833237).

Summary of your signed 1-page partner agreement (Ref: ${partnerId}):
• Property & Tech: ${hotelName} (${region}, ${country}) | PMS: ${pmsSystem} | Channel Manager: ${channelManager}
• Offer Model: ${rateSummary}
• Eligible Stay Lengths: ${stayLengthsText}
• Declared Blackout Dates: ${blackoutSummary}
• Availability Commitment: ${availabilityFloor} (7 days' written notice for ad-hoc stop-sells; confirmed bookings always honored)
• Strict Closed User Group (CUG): Your private member terms are displayed exclusively behind a paid annual membership login at https://atlastravelclub.com and are never publicly indexed.
• Digitally Signed By: ${signatoryName} (${signatoryTitle}) at ${signedAtUtc}

Next Steps:
I will review your property profile within 24 hours and follow up directly regarding technical connection / your ATLAS Partner API key and photography before activating your private member listing.

Warm regards,
Pål A. Juritzen
Founder & Managing Director
HARD ROCK CAPITAL LTD | ATLAS Travel Club
pal@atlastravelclub.com | +47 400 59 493
71-75 Shelton Street, Covent Garden, London, WC2H 9JQ, United Kingdom`;

      const [fRes, pRes] = await Promise.allSettled([
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: fromEmail, to: [founderEmail], subject: founderSubject, text: founderText }),
          signal: AbortSignal.timeout(7000),
        }),
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: fromEmail, to: [contactEmail], reply_to: 'pal@atlastravelclub.com', subject: partnerSubject, text: partnerText }),
          signal: AbortSignal.timeout(7000),
        }),
      ]);

      founderEmailSent = fRes.status === 'fulfilled' && fRes.value.ok;
      partnerEmailSent = pRes.status === 'fulfilled' && pRes.value.ok;
    }

    return NextResponse.json(
      {
        success: true,
        partnerId,
        signedAtUtc,
        founderEmailSent,
        partnerEmailSent,
      },
      { headers: CORS_HEADERS }
    );
  } catch (err: any) {
    console.error('[API /partners/onboard] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Partner onboarding failed' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
