import { PartnerIncomeSimulation } from './types';

export const PARTNER_RULES = {
  annualMembershipFeeNok: 1290,
  threeAndFreeThreshold: 3,
  directMemberCommissionNok: 270, // 270 NOK per year (~€24) per active direct recruit (recruit 4+)
  tier2OverrideCommissionNok: 90, // 90 NOK per year (~€8) per active squad recruit
  b2bYear1CommissionPercent: 0.25, // 25% Year 1 ACV for Selling Agents
  b2bRenewalCommissionPercent: 0.10, // 10% recurring annual renewal ACV
};

export function getB2BSeatPriceNok(seats: number): number {
  if (seats < 100) return 500; // ~€45 per seat / yr
  if (seats < 500) return 360; // ~€32 per seat / yr
  if (seats < 2000) return 250; // ~€22 per seat / yr
  if (seats < 5000) return 170; // ~€15 per seat / yr
  return 110; // ~€10 per seat / yr for 5,000+
}

export function calculatePartnerEarnings(params: {
  directMembers: number;
  tier2Members: number;
  corporateDeals: number;
  avgSeatsPerDeal?: number;
}): PartnerIncomeSimulation {
  const direct = Math.max(0, params.directMembers);
  const tier2 = Math.max(0, params.tier2Members);
  const corpDeals = Math.max(0, params.corporateDeals);
  const seatsPerDeal = Math.max(10, params.avgSeatsPerDeal || 150);

  // 1. B2C Direct:
  // Recruits 1-3 waive the 1 290 NOK fee. Recruits 4+ pay 270 NOK each per year.
  const isMembershipFree = direct >= PARTNER_RULES.threeAndFreeThreshold;
  const payingDirectRecruits = Math.max(0, direct - PARTNER_RULES.threeAndFreeThreshold);
  const b2cDirectIncome = payingDirectRecruits * PARTNER_RULES.directMemberCommissionNok;

  // 2. B2C Tier 2 Squad Override:
  // 90 NOK per active squad member
  const b2cTier2Income = tier2 * PARTNER_RULES.tier2OverrideCommissionNok;

  // 3. B2B Corporate Perks Fleet Income:
  // Corporate Deals * Seats * Bracketed Seat Price
  const seatPriceNok = getB2BSeatPriceNok(seatsPerDeal);
  const b2bTotalVolumeNok = corpDeals * seatsPerDeal * seatPriceNok;
  
  // Year 1 (25%) & Renewal (10%)
  const b2bCorporateYear1Income = Math.round(b2bTotalVolumeNok * PARTNER_RULES.b2bYear1CommissionPercent);
  const b2bCorporateRenewalIncome = Math.round(b2bTotalVolumeNok * PARTNER_RULES.b2bRenewalCommissionPercent);

  const totalYear1 = b2cDirectIncome + b2cTier2Income + b2bCorporateYear1Income;
  const totalRenewal = b2cDirectIncome + b2cTier2Income + b2bCorporateRenewalIncome;
  const monthlyAvgYear1 = Math.round(totalYear1 / 12);

  return {
    directMembersCount: direct,
    tier2MembersCount: tier2,
    corporateDealsCount: corpDeals,
    avgSeatsPerDeal: seatsPerDeal,
    b2cDirectAnnualIncomeNok: b2cDirectIncome,
    b2cTier2AnnualIncomeNok: b2cTier2Income,
    b2bCorporateYear1IncomeNok: b2bCorporateYear1Income,
    b2bCorporateRenewalIncomeNok: b2bCorporateRenewalIncome,
    b2bTotalContractValueNok: b2bTotalVolumeNok,
    totalYear1IncomeNok: totalYear1,
    totalRenewalIncomeNok: totalRenewal,
    monthlyAverageYear1Nok: monthlyAvgYear1,
    isMembershipFree,
  };
}
