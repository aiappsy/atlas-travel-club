import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { adminDb } from '@/lib/firebaseAdmin';

export const dynamic = 'force-dynamic';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, x-admin-key',
};

const VALID_STATUSES = ['pending_review', 'approved', 'live_in_atlas', 'paused'] as const;

function isAuthorized(req: NextRequest): boolean {
  const provided = (req.headers.get('x-admin-key') || '').trim();
  const expected = (process.env.PARTNER_ADMIN_KEY || process.env.ADMIN_API_KEY || 'ATLAS-HRC-16833237').trim();
  return Boolean(provided && expected && provided === expected);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401, headers: CORS_HEADERS });
  }
  if (!adminDb) {
    return NextResponse.json({ success: false, error: 'Firestore admin unavailable' }, { status: 503, headers: CORS_HEADERS });
  }
  try {
    const snap = await adminDb
      .collection('direct_hotel_partners')
      .orderBy('createdAt', 'desc')
      .limit(200)
      .get();
    const partners = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return NextResponse.json({ success: true, count: partners.length, partners }, { headers: CORS_HEADERS });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load partners' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401, headers: CORS_HEADERS });
  }
  if (!adminDb) {
    return NextResponse.json({ success: false, error: 'Firestore admin unavailable' }, { status: 503, headers: CORS_HEADERS });
  }
  try {
    const body = await req.json();
    const partnerId = String(body.partnerId || '').trim();
    const status = String(body.status || '').trim();
    const internalNotes = body.internalNotes !== undefined ? String(body.internalNotes).slice(0, 1000) : undefined;
    const forceNewApiKey = Boolean(body.generateApiKey);

    if (!partnerId) {
      return NextResponse.json({ success: false, error: 'partnerId is required' }, { status: 400, headers: CORS_HEADERS });
    }

    const docRef = adminDb.collection('direct_hotel_partners').doc(partnerId);
    const existingSnap = await docRef.get();
    if (!existingSnap.exists) {
      return NextResponse.json({ success: false, error: 'Partner not found' }, { status: 404, headers: CORS_HEADERS });
    }
    const existing = existingSnap.data() || {};

    const now = new Date().toISOString();
    const updateData: Record<string, unknown> = { updatedAt: now };

    if (status) {
      if (!VALID_STATUSES.includes(status as (typeof VALID_STATUSES)[number])) {
        return NextResponse.json({ success: false, error: 'Invalid status' }, { status: 400, headers: CORS_HEADERS });
      }
      updateData.status = status;
    }
    if (internalNotes !== undefined) {
      updateData.internalNotes = internalNotes;
    }

    // Automatically issue an ATLAS Partner API Key upon approval/go-live if not yet issued (or on explicit regenerate)
    if (
      forceNewApiKey ||
      ((status === 'approved' || status === 'live_in_atlas') && !existing.partnerApiKey)
    ) {
      updateData.partnerApiKey = `atlas_htl_live_${crypto.randomBytes(12).toString('hex')}`;
      updateData.apiKeyIssuedAt = now;
    }

    await docRef.update(updateData);
    return NextResponse.json(
      {
        success: true,
        partnerId,
        partnerApiKey: (updateData.partnerApiKey as string) || existing.partnerApiKey || null,
        ...updateData,
      },
      { headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Update failed' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401, headers: CORS_HEADERS });
  }
  if (!adminDb) {
    return NextResponse.json({ success: false, error: 'Firestore admin unavailable' }, { status: 503, headers: CORS_HEADERS });
  }
  try {
    const partnerId = String(req.nextUrl.searchParams.get('partnerId') || '').trim();
    if (!partnerId) {
      return NextResponse.json({ success: false, error: 'partnerId query param required' }, { status: 400, headers: CORS_HEADERS });
    }
    await adminDb.collection('direct_hotel_partners').doc(partnerId).delete();
    return NextResponse.json({ success: true, deleted: partnerId }, { headers: CORS_HEADERS });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Delete failed' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
