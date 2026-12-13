export type SpendCategory =
  | 'online_shopping'
  | 'food_delivery'
  | 'upi_shops'
  | 'fuel'
  | 'bills'
  | 'travel';

export type DetailedMerchantKey =
  | 'amazon'
  | 'flipkart'
  | 'myntra'
  | 'swiggy'
  | 'zomato'
  | 'upi_shops'
  | 'fuel'
  | 'bills'
  | 'domestic_travel'
  | 'international_travel'
  | 'forex_spend';

export type DetailedMerchantSpends = Record<DetailedMerchantKey, number>;

export type PaymentBehavior = 'full' | 'sometimes_carry' | 'minimum_due';
export type CardHoldingStatus = 'none' | 'one_two' | 'three_plus' | 'other';
export type FlightFrequency = '0_1' | '2_4' | '5_plus';

export interface SpendBreakdown {
  online_shopping: number;
  food_delivery: number;
  upi_shops: number;
  fuel: number;
  bills: number;
  travel: number;
}

export interface UserSpendProfile {
  monthlySalary: number;
  spends: SpendBreakdown;
  calculatorMode?: 'quick' | 'detailed';
  detailedSpends?: Partial<DetailedMerchantSpends>;
  cardStatus: CardHoldingStatus;
  paymentBehavior: PaymentBehavior;
  flightFrequency: FlightFrequency;
  currentMonthlyRewards?: number;
  existingCardIds?: string[];
}

export interface SourceCitationInfo {
  bank: string;
  cardName: string;
  clauseRef: string;
  termsDate: string;
  summary: string;
}

export interface CategoryRule {
  category: SpendCategory | 'general';
  rate: number;
  surchargeWaiverRate?: number;
  monthlyCapRupees: number | null;
  clauseRef: string;
  termsDate: string;
  summary: string;
  merchantKeywords: string[];
}

export interface CardExclusion {
  category: string;
  clauseRef: string;
  note: string;
}

export interface CreditCardRuleProfile {
  id: string;
  name: string;
  bank: string;
  sourceUrl?: string;
  mitcUrl?: string;
  network: 'Visa' | 'Mastercard' | 'RuPay';
  cardType?: string;
  joiningFee?: number;
  annualFee: number;
  feeWaiverThreshold: number | null;
  feeWaiverRule?: string;
  minMonthlySalary: number;
  forexMarkupPercent?: number;
  aprPercent?: number;
  interestFreeDays?: number;
  loungeVisitsPerYear: number;
  loungeValuePerVisit: number;
  loungeSpendCondition?: string;
  upiEnabled: boolean;
  primaryTagline: string;
  verifiedBy: string;
  verifiedDate: string;
  rules: CategoryRule[];
  exclusions: CardExclusion[];
  commissionDisclosure: string;
  generalPros?: string[];
  generalCons?: string[];
  isActiveForNewApplicants?: boolean;
  sourcingNotice?: string;
  isBusinessCard?: boolean;
  targetAudience?: string;
  networksAvailable?: string[];
  welcomeBenefits?: string[];
  milestoneBenefits?: string[];
  eligibilitySummary?: string;
  redemptionSummary?: string;
  extraStoreOffers?: string[];
}

export interface CategoryGainBreakdown {
  category: SpendCategory;
  categoryLabel: string;
  monthlySpend: number;
  winningCardId: string;
  winningCardName: string;
  winningBank: string;
  monthlyReward: number;
  annualReward: number;
  effectiveRatePercent: number;
  capApplied: boolean;
  citation: SourceCitationInfo;
}

export interface DetailedMerchantGainItem {
  merchantKey: DetailedMerchantKey;
  merchantLabel: string;
  monthlySpend: number;
  winningCardId: string;
  winningCardName: string;
  winningBank: string;
  monthlyReward: number;
  annualReward: number;
  forexMarkupSavedAnnual: number;
  effectiveRatePercent: number;
  note: string;
  citation: SourceCitationInfo;
}

export interface RecommendedCardResult {
  card: CreditCardRuleProfile;
  assignedCategories: SpendCategory[];
  annualGrossGain: number;
  loungeGainUsed: number;
  effectiveAnnualFee: number;
  feeWaived: boolean;
  netAnnualGain: number;
  vsNextBestAnnualDelta: number;
  nextBestCardName: string;
  categoryDetails: CategoryGainBreakdown[];
}

export interface RejectedCardReason {
  cardId: string;
  cardName: string;
  bank: string;
  netAnnualGain: number;
  reason: string;
  citation: SourceCitationInfo;
}

export interface PersonalizedCardComparisonRow {
  cardId: string;
  cardName: string;
  bank: string;
  network: string;
  cardType: string;
  inRecommendedStack: boolean;
  annualGrossGain: number;
  effectiveAnnualFee: number;
  feeWaived: boolean;
  netAnnualGain: number;
  bestForCategories: string[];
  personalizedPros: string[];
  personalizedCons: string[];
  explanation: string;
  citation: SourceCitationInfo;
  mitcUrl?: string;
}

export interface CalculationResult {
  totalMonthlySpend: number;
  totalAnnualSpend: number;
  currentAnnualRewards: number;
  grossAnnualGain: number;
  loungeValueCounted: number;
  totalAnnualFees: number;
  netAnnualGain: number;
  yearlyLoss: number;
  monthlyGainAfterFees: number;
  debtGuardrailTriggered: boolean;
  debtGuardrailMessage: string | null;
  recommendedStack: RecommendedCardResult[];
  categoryBreakdown: CategoryGainBreakdown[];
  detailedBreakdown?: DetailedMerchantGainItem[];
  forexSavingsAnnual?: number;
  whyNotOthers: RejectedCardReason[];
  comparisonTable: PersonalizedCardComparisonRow[];
  totalCardsEvaluated: number;
  assumptions: string[];
  existingCardComparison?: {
    cardNames: string[];
    annualGrossGain: number;
    annualFees: number;
    netAnnualGain: number;
    annualLossVsOptimal: number;
  } | null;
  /** Card 1 alone, then what each extra card adds (net of fees). */
  oneCardPath?: Array<{
    cardId: string;
    cardName: string;
    bank: string;
    cumulativeNet: number;
    addedNet: number;
  }>;
  /** For cardholders: keep the cards you hold and add the one best card. */
  keepPlusOne?: {
    keepCardNames: string[];
    addCardId: string;
    addCardName: string;
    addCardBank: string;
    netWithAdd: number;
    gainVsCurrent: number;
  } | null;
  /** True only when travel spend ≥ ₹5k/mo and the user flies 2+ times a year. */
  airTraveller?: boolean;
}

export interface AskBeforePayResult {
  merchantQuery: string;
  detectedCategory: SpendCategory;
  detectedCategoryLabel: string;
  amount: number;
  winningCard: {
    cardId: string;
    cardName: string;
    bank: string;
    network: string;
    estimatedReward: number;
    effectiveRatePercent: number;
    capWarning: string | null;
    reason: string;
    citation: SourceCitationInfo;
  };
  runnerUp: {
    cardName: string;
    bank: string;
    estimatedReward: number;
    deltaRupees: number;
  } | null;
  guardrailNote: string;
}

export interface AdvisorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: SourceCitationInfo[];
  toolUsed?: string;
  timestamp: string;
}

export interface WalletCardEntry {
  id: string;
  cardId: string;
  cardName: string;
  bank: string;
  network: string;
  addedAt: string;
}

export interface WalletState {
  userId: string;
  userName: string;
  userEmail: string;
  signedIn: boolean;
  cards: WalletCardEntry[];
  consentGiven: boolean;
  alertsOptIn: boolean;
}

export interface ExtractedMitcRuleDraft {
  id: string;
  cardName: string;
  bank: string;
  category: string;
  rewardRatePercent: number;
  monthlyCapRupees: number | null;
  annualFee: number;
  feeWaiverSpend: number | null;
  clauseRef: string;
  termsDate: string;
  exclusions: string[];
  summary: string;
  status: 'draft' | 'approved';
  approvedBy: string | null;
  approvedAt: string | null;
}
