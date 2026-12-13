import type { DetailedMerchantSpends, SpendBreakdown, UserSpendProfile } from '../types/simplgainx';

export type PresetId = 'priya' | 'heavy' | 'starter' | 'family';

export function buildDetailedFromQuick(spends: SpendBreakdown): DetailedMerchantSpends {
  const amazon = Math.round((spends.online_shopping * 0.5) / 500) * 500;
  const flipkart = Math.round((spends.online_shopping * 0.35) / 500) * 500;
  const myntra = Math.max(0, spends.online_shopping - amazon - flipkart);
  const swiggy = Math.round((spends.food_delivery * 0.65) / 500) * 500;
  const zomato = Math.max(0, spends.food_delivery - swiggy);
  const domestic = Math.round((spends.travel * 0.6) / 500) * 500;
  const international = Math.round((spends.travel * 0.25) / 500) * 500;
  const forex = Math.max(0, spends.travel - domestic - international);
  return {
    amazon,
    flipkart,
    myntra,
    swiggy,
    zomato,
    upi_shops: spends.upi_shops,
    fuel: spends.fuel,
    bills: spends.bills,
    domestic_travel: domestic,
    international_travel: international,
    forex_spend: forex,
  };
}

function preset(
  monthlySalary: number,
  spends: SpendBreakdown,
  extra: Partial<UserSpendProfile> = {}
): UserSpendProfile {
  return {
    monthlySalary,
    spends,
    calculatorMode: 'quick',
    detailedSpends: buildDetailedFromQuick(spends),
    cardStatus: 'none',
    paymentBehavior: 'full',
    // Flights are only asked about (and lounges only counted) when travel ≥ ₹5k/mo.
    flightFrequency: spends.travel >= 5000 ? '2_4' : '0_1',
    currentMonthlyRewards: 0,
    ...extra,
  };
}

export const PRESET_PROFILES: Record<PresetId, UserSpendProfile> = {
  priya: preset(80000, { online_shopping: 12000, food_delivery: 4000, upi_shops: 10000, fuel: 4000, bills: 5000, travel: 0 }),
  starter: preset(40000, { online_shopping: 4000, food_delivery: 2500, upi_shops: 8000, fuel: 1500, bills: 2000, travel: 0 }),
  family: preset(150000, { online_shopping: 20000, food_delivery: 8000, upi_shops: 22000, fuel: 8000, bills: 14000, travel: 8000 }),
  heavy: preset(
    150000,
    { online_shopping: 28000, food_delivery: 9000, upi_shops: 14000, fuel: 6000, bills: 8000, travel: 10000 },
    { cardStatus: 'one_two', flightFrequency: '5_plus' }
  ),
};
