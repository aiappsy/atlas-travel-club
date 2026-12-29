import { NextRequest, NextResponse } from 'next/server';
import { webbedsProvider } from '@/lib/providers/webbeds';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const status = await webbedsProvider.checkStatus();
    const isSandbox = process.env.WEBBEDS_ENV !== 'live';

    return NextResponse.json({
      connected: status.success,
      provider: 'webbeds',
      gateway: isSandbox ? 'WebBeds Sandbox Gateway' : 'WebBeds DOTW v4 Live XML Gateway (us.dotwconnect.com/gatewayV4.dotw)',
      companyCode: '2448365',
      loginId: 'AtlasTravelClub',
      environment: isSandbox ? 'test' : 'production',
      apiStatus: status.status,
      latencyMs: status.latencyMs,
      timestamp: new Date().toISOString(),
      authType: 'DOTW v4 MD5 Client Credentials',
      error: status.error || null,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        connected: false,
        provider: 'webbeds',
        error: error?.message || 'Failed to ping institutional bedbanks',
      },
      { status: 500 }
    );
  }
}
