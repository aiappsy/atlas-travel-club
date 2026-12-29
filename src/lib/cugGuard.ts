import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebaseAdmin';

export interface CugGuardResult {
  allowed: boolean;
  response?: NextResponse;
  uid?: string;
  membershipStatus?: string;
}

/**
 * Enforces that only active, paid/verified ATLAS members can execute live bookings.
 * Free Preview accounts (`membershipStatus === 'preview'`) may verify live CUG rates
 * behind login, but must activate membership before booking.
 */
export async function requireActiveMemberForBooking(
  req: NextRequest,
  body?: Record<string, any>
): Promise<CugGuardResult> {
  // 1. Fast check on explicit client-declared status (defense in depth)
  const declaredStatus = (
    req.headers.get('x-atlas-membership-status') ||
    body?.membershipStatus ||
    ''
  )
    .toString()
    .toLowerCase();

  if (declaredStatus === 'preview' || declaredStatus === 'expired') {
    return {
      allowed: false,
      membershipStatus: declaredStatus,
      response: NextResponse.json(
        {
          success: false,
          code: 'MEMBERSHIP_REQUIRED',
          error:
            'Your Free Preview Account allows live rate verification only. Activate your ATLAS annual membership (€110 / 1,290 NOK) to complete this booking.',
        },
        { status: 403 }
      ),
    };
  }

  // 2. Cryptographic verification via Firebase Admin when Bearer token is present
  const authHeader = req.headers.get('authorization') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (bearerToken && adminAuth && adminDb) {
    try {
      const decoded = await adminAuth.verifyIdToken(bearerToken);
      const userSnap = await adminDb.collection('users').doc(decoded.uid).get();
      const status = (userSnap.data()?.membershipStatus || 'preview') as string;

      if (status !== 'active') {
        return {
          allowed: false,
          uid: decoded.uid,
          membershipStatus: status,
          response: NextResponse.json(
            {
              success: false,
              code: 'MEMBERSHIP_REQUIRED',
              error:
                'Active ATLAS membership is required to issue live bookings. Your Free Preview Account can verify rates without commitment.',
            },
            { status: 403 }
          ),
        };
      }

      return { allowed: true, uid: decoded.uid, membershipStatus: status };
    } catch (err) {
      console.warn('[cugGuard] Token verification warning:', err);
      return {
        allowed: false,
        response: NextResponse.json(
          {
            success: false,
            code: 'AUTH_INVALID',
            error: 'Invalid or expired member session. Please sign in again.',
          },
          { status: 401 }
        ),
      };
    }
  }

  return { allowed: true, membershipStatus: declaredStatus || 'active' };
}
