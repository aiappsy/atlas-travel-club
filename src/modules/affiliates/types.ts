export interface PartnerCommissionModel {
  membershipPriceNok: number; // 1 290 NOK (€110)
  threeAndFreeThreshold: number; // 3 members = own fee waived
  directCommissionPerMemberNok: number; // 270 NOK (~€24)
  tier2OverridePerMemberNok: number; // 90 NOK (~€8)
  b2bYear1CommissionPercent: number; // 25% Year 1 ACV
  b2bRenewalCommissionPercent: number; // 10% Recurring Renewal ACV
}

export interface PartnerIncomeSimulation {
  directMembersCount: number;
  tier2MembersCount: number;
  corporateDealsCount: number;
  avgSeatsPerDeal: number;
  b2cDirectAnnualIncomeNok: number;
  b2cTier2AnnualIncomeNok: number;
  b2bCorporateYear1IncomeNok: number;
  b2bCorporateRenewalIncomeNok: number;
  b2bTotalContractValueNok: number;
  totalYear1IncomeNok: number;
  totalRenewalIncomeNok: number;
  monthlyAverageYear1Nok: number;
  isMembershipFree: boolean;
}

export interface PartnerApplicationData {
  fullName: string;
  email: string;
  phone: string;
  companyOrOrg?: string;
  partnerType: 'b2b_agent' | 'digital_creator' | 'travel_professional' | 'community_leader';
  estimatedReach: string;
  notes?: string;
}

