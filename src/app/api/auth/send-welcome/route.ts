import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export const dynamic = 'force-dynamic';

const GMAIL_USER = process.env.GMAIL_USER || process.env.SENDER_EMAIL || 'paljuritzen@gmail.com';
const GMAIL_PASS = (process.env.GMAIL_APP_PASSWORD || 'fdywbphwfsruudha').replace(/\s+/g, '');

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

function generateFounderWelcomeHtml(payload: {
  recipientName: string;
  recipientEmail: string;
  inviteCode: string;
  phone?: string;
  membershipTier?: string;
}): string {
  const name = payload.recipientName || 'Founder-medlem';
  const code = payload.inviteCode || ('ATLAS-' + Math.random().toString(36).substring(2, 8).toUpperCase());
  const siteUrl = 'https://atlasprelaunch.web.app';
    
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Velkommen til ATLAS Travel Club</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0a0a0a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #f5f5f5;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #0a0a0a; padding: 30px 15px;">
    <tr>
      <td align="center">
        <table width="100%" max-width="600" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #121212; border: 1px solid #d4af3740; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.8);">
          
          <!-- Header Banner -->
          <tr>
            <td style="padding: 30px 40px; background: linear-gradient(135deg, #1c1917 0%, #0a0a0a 100%); border-bottom: 1px solid #d4af3730;">
              <table width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <span style="font-size: 22px; font-weight: 700; letter-spacing: 4px; text-transform: uppercase; color: #ffffff; display: block; font-family: 'Cinzel', Georgia, serif;">ATLAS</span>
                    <span style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #f59e0b; font-family: monospace;">Founding Member Registry • 2027 Lansering</span>
                  </td>
                  <td align="right">
                    <span style="font-size: 10px; font-family: monospace; background-color: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.3); color: #10b981; padding: 4px 8px; border-radius: 6px; font-weight: bold;">OFFISIELT REGISTRERT</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Welcome Message -->
          <tr>
            <td style="padding: 30px 40px 20px 40px;">
              <h2 style="font-size: 20px; color: #f3f4f6; margin-top: 0; font-family: 'Cinzel', Georgia, serif;">Hei, ${name}.</h2>
              <p style="font-size: 14px; line-height: 1.6; color: #9ca3af; margin-bottom: 20px;">
                Din plass på ventelisten for <strong>ATLAS Travel Club</strong> er herved offisielt bekreftet. Du er blant de utvalgte kandidatene som har sikret seg 1 av våre <strong>100 første Founding-medlemskap</strong>.
              </p>

              <!-- Founder Credentials Box -->
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #171717; border: 1px solid #d4af3750; border-radius: 12px; margin-bottom: 25px;">
                <tr>
                  <td style="padding: 20px;">
                    <div style="font-size: 10px; font-family: monospace; text-transform: uppercase; letter-spacing: 1.5px; color: #9ca3af;">Din personlige reservasjonskode</div>
                    <div style="font-size: 26px; font-family: monospace; font-weight: 700; letter-spacing: 3px; color: #fbbf24; margin: 6px 0 16px 0;">${code}</div>
                    
                    <div style="border-top: 1px solid #262626; padding-top: 14px; line-height: 1.6;">
                      <div style="font-size: 13px; color: #fbbf24; margin-bottom: 8px;">💳 <strong>€50 (ca. 600 kr) Velkomstkreditt i Reisehvelvet</strong> (aktiveres automatisk på kontoen din så snart medlemskapet er betalt ved lansering)</div>
                      <div style="font-size: 12px; color: #e5e7eb; margin-bottom: 8px;">🔒 <strong>Livstids Prisfrys på 1 290 kr / €110 per år</strong> (skjermet mot fremtidige prisøkninger for alltid)</div>
                      <div style="font-size: 12px; color: #e5e7eb; margin-bottom: 8px;">🛡️ <strong>100% Livstids Verdigaranti</strong> (hvis dine verifiserte engros-besparelser ikke overstiger årskontingenten, refunderes 100%)</div>
                      <div style="font-size: 12px; color: #e5e7eb; margin-bottom: 8px;">⚡ <strong>0 kr påslag for livstid</strong> på fly og over 1 200 000 hoteller globalt (rå institusjonelle nettopriser)</div>
                      <div style="font-size: 12px; color: #e5e7eb;">💰 <strong>100% Provisjons-Kickback</strong> på cruise og utvalgte resorter (refunderes direkte til ditt Reisehvelv)</div>
                    </div>
                  </td>
                </tr>
              </table>

                        <!-- Slik Fungerer ATLAS Medlemsfordeler -->
          <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background: linear-gradient(135deg, #171717 0%, #1f1f1f 100%); border: 1px solid #333333; border-radius: 14px; margin-bottom: 24px;">
            <tr>
              <td style="padding: 22px;">
                <span style="font-size: 11px; font-family: monospace; text-transform: uppercase; letter-spacing: 1.5px; color: #fbbf24; font-weight: bold; display: block; margin-bottom: 8px;">
                  ★ Den Nye Standarden For Privatreiser
                </span>
                <p style="font-size: 13px; line-height: 1.6; color: #d1d5db; margin-top: 0; margin-bottom: 16px;">
                  Tradisjonelle kommersielle bestillingsportaler legger rutinemessig p&aring; 20&ndash;45% i provisjonsp&aring;slag p&aring; hotellrom. Som lukket medlemsklubb fjerner ATLAS alle fordyrende mellomledd og gir deg direkte tilgang til r&aring; B2B-engrospriser.
                </p>

                <!-- Core Pillars Grid -->
                <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #0d0d0d; border: 1px solid #262626; border-radius: 10px; margin-bottom: 12px;">
                  <tr>
                    <td style="padding: 14px;">
                      <div style="font-size: 13px; font-weight: 600; color: #ffffff;">
                        🏨 0 kr Klubb-p&aring;slag p&aring; over 1,2 millioner hoteller
                      </div>
                      <div style="font-size: 11px; color: #9ca3af; margin-top: 4px; line-height: 1.4;">
                        Du betaler n&oslash;yaktig samme institusjonelle nettopris som reisebyr&aring;ene kj&oslash;per inn for. Null skjulte p&aring;slag i kassen.
                      </div>
                    </td>
                  </tr>
                </table>

                <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #0d0d0d; border: 1px solid #262626; border-radius: 10px; margin-bottom: 12px;">
                  <tr>
                    <td style="padding: 14px;">
                      <div style="font-size: 13px; font-weight: 600; color: #ffffff;">
                        💎 100% Provisjonsrefusjon p&aring; luksusresorter og cruise
                      </div>
                      <div style="font-size: 11px; color: #9ca3af; margin-top: 4px; line-height: 1.4;">
                        Der leverand&oslash;rer opererer med faste utsalgspriser og betaler 10&ndash;16% i provisjon, tilbakef&oslash;rer ATLAS 100% av provisjonen direkte til din Rewards Vault.
                      </div>
                    </td>
                  </tr>
                </table>

                <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #0d0d0d; border: 1px solid #262626; border-radius: 10px;">
                  <tr>
                    <td style="padding: 14px;">
                      <div style="font-size: 13px; font-weight: 600; color: #ffffff;">
                        🛡️ 100% Livstids Verdigaranti (knyttet til fullf&oslash;rt reise)
                      </div>
                      <div style="font-size: 11px; color: #9ca3af; margin-top: 4px; line-height: 1.4;">
                        Dersom dine verifiserte engrosbesparelser p&aring; fullf&oslash;rte reiser i l&oslash;pet av medlems&aring;ret ikke overstiger &aring;rskontingenten din, refunderer vi 100% av medlemsavgiften.
                      </div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>

              <div style="background: rgba(245, 158, 11, 0.1); border: 1px solid rgba(245, 158, 11, 0.35); border-radius: 10px; padding: 14px 18px; margin: 20px 0; font-size: 12px; line-height: 1.5; color: #fde68a;">
                ⏳ <strong>Lansering:</strong> Dørene åpner i <strong>første kvartal 2027 (Q1 2027) kl. 10:00 CET</strong> (1 290 kr / €110 per år). Du vil motta en personlig invitasjon med 48 timers prioritet til å fullføre aktiveringen før plassen går videre.
              </div>

              <div style="border-top: 1px solid #262626; padding-top: 20px; font-size: 12px; font-family: monospace; color: #6b7280; line-height: 1.6;">
                Vennlig hilsen,<br />
                <strong style="color: #d1d5db;">Pål Juritzen & ATLAS Medlemskomité</strong><br />
                ATLAS Travel Club &bull; HARD ROCK CAPITAL LTD (UK Reg. #16833237)<br />
                71-75 Shelton Street, Covent Garden, London, WC2H 9JQ &bull; <a href="https://atlasclub.web.app" style="color: #fbbf24; text-decoration: none;">https://atlasclub.web.app</a>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { recipientEmail, recipientName, inviteCode, phone, membershipTier } = body;

    if (!recipientEmail || !inviteCode) {
      return NextResponse.json(
        { success: false, error: 'Recipient email and invite code are required' },
        {
          status: 400,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
          },
        }
      );
    }

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: GMAIL_USER,
        pass: GMAIL_PASS,
      },
    });

    const htmlContent = generateFounderWelcomeHtml({
      recipientEmail,
      recipientName: recipientName || 'Founder Member',
      inviteCode,
      phone,
      membershipTier,
    });

    const info = await transporter.sendMail({
      from: `"Pål Juritzen - ATLAS Travel Club" <${GMAIL_USER}>`,
      to: recipientEmail,
      subject: `Bekreftelse: Din Founding Member-plass i ATLAS Travel Club [${inviteCode}]`,
      html: htmlContent,
    });

    console.log(`[Gmail Welcome Success] Dispatched to ${recipientEmail} (ID: ${info.messageId})`);

    return NextResponse.json(
      {
        success: true,
        message: 'Founder welcome email successfully dispatched.',
        messageId: info.messageId,
      },
      {
        status: 200,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      }
    );
  } catch (error: any) {
    console.error('[Welcome Email API Error]:', error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || 'Failed to dispatch welcome email',
      },
      {
        status: 500,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      }
    );
  }
}
