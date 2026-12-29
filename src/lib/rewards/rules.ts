/**
 * ATLAS Travel Club — Rewards & Points Engine Rules (HARD ROCK CAPITAL LTD)
 * Enforces the 100% Commission Rebate & 30–60 Day Cash Lag Escrow Rule.
 */

export interface WalletTransaction {
  id: string;
  type: 'EARN_PENDING' | 'EARN_CLEARED' | 'REDEEM' | 'EXPIRE' | 'REVOKE';
  points: number;
  cashValueUsd: number;
  referenceType: 'CRUISE' | 'HOTEL' | 'FLIGHT' | 'CARS' | 'MEMBERSHIP';
  referenceId: string;
  status: 'PENDING' | 'CLEARED' | 'CANCELLED';
  description: string;
  createdAt: string;
  vestingDate?: string;
}

export interface MemberWallet {
  userId: string;
  tier: 'SILVER' | 'GOLD' | 'PLATINUM' | 'FOUNDER';
  pointsBalance: number;       // 🟢 Cleared, cash-settled & available to spend
  pendingPoints: number;       // 🟡 Pending in escrow awaiting supplier bank settlement (30–60 days post-travel)
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  lastActivityDate: string;
  history: WalletTransaction[];
}

export const REWARDS_CONFIG = {
  // Valuation: 100 Points = $1.00 USD (10 NOK / £0.80 GBP)
  POINTS_PER_USD: 100,
  USD_PER_POINT: 0.01,
  NOK_PER_POINT: 0.10,
  GBP_PER_POINT: 0.008,

  // Liquidity & Solvency Guards (The Cash Lag Rule)
  // Pending points (🟡) cannot be spent. Cleared points (🟢) are 100% backed by settled bank cash.
  MIN_REDEMPTION_POINTS: 1000,      // $10 minimum floor
  REDEMPTION_INCREMENT: 100,        // $1 increments
  MAX_REDEMPTION_PERCENTAGE: 1.00,  // Up to 100% of a booking can be paid with 🟢 Cleared cash-backed points

  // Bank Settlement Escrow Window (Days after completion of travel)
  // Cruise lines and price-fixed luxury resorts settle commissions 30–60 days post-checkout/sailing
  VESTING_DAYS_CRUISE: 45,          // 30–60 day supplier bank settlement window
  VESTING_DAYS_HOTEL: 30,           // 30–60 day supplier bank settlement window
  VESTING_DAYS_FLIGHT: 0,           // Flights are sold at net wholesale cost up front

  // Expiration
  EXPIRATION_MONTHS_INACTIVE: 24,

  // Treasury Safety
  MIN_WISE_TREASURY_BUFFER_USD: 5000,

  // 100% Commission Rebate Pass-Through (10%–16% supplier commission rebated 100% to member)
  EARN_RATES: {
    SILVER: 0.12,    // 100% of standard 12% commission rebated
    GOLD: 0.14,      // 100% of 14% commission rebated
    PLATINUM: 0.15,  // 100% of 15% commission rebated
    FOUNDER: 0.16,   // 100% of top-tier 16% commission rebated
  }
};

/**
 * Calculate how many 🟢 Cleared points can be applied to a booking.
 * Strictly enforces `spend_amount <= available_cleared_balance`.
 */
export function calculateRedemptionEligibility(
  bookingTotalUsd: number,
  availablePoints: number
): {
  isEligible: boolean;
  maxPointsUsd: number;
  maxPoints: number;
  minPoints: number;
  reason?: string;
} {
  const maxAllowedUsd = bookingTotalUsd * REWARDS_CONFIG.MAX_REDEMPTION_PERCENTAGE;
  const maxAllowedPoints = Math.floor(maxAllowedUsd * REWARDS_CONFIG.POINTS_PER_USD);

  if (availablePoints < REWARDS_CONFIG.MIN_REDEMPTION_POINTS) {
    return {
      isEligible: false,
      maxPointsUsd: 0,
      maxPoints: 0,
      minPoints: REWARDS_CONFIG.MIN_REDEMPTION_POINTS,
      reason: `Minimum ${REWARDS_CONFIG.MIN_REDEMPTION_POINTS.toLocaleString()} cleared points ($${REWARDS_CONFIG.MIN_REDEMPTION_POINTS / 100}) required to redeem. Pending escrow points unlock 30–60 days after completed travel once supplier funds settle.`,
    };
  }

  const usablePoints = Math.min(availablePoints, maxAllowedPoints);
  const roundedPoints =
    Math.floor(usablePoints / REWARDS_CONFIG.REDEMPTION_INCREMENT) *
    REWARDS_CONFIG.REDEMPTION_INCREMENT;

  return {
    isEligible: roundedPoints >= REWARDS_CONFIG.MIN_REDEMPTION_POINTS,
    maxPointsUsd: roundedPoints * REWARDS_CONFIG.USD_PER_POINT,
    maxPoints: roundedPoints,
    minPoints: REWARDS_CONFIG.MIN_REDEMPTION_POINTS,
  };
}
