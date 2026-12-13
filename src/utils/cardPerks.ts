import type { CreditCardRuleProfile } from '../types/simplgainx';

export interface StructuredCardPerks {
  cashbackSummary: string;
  loungeSummary: string;
  fuelWaiverSummary: string;
  onlineOfflineOffers: string[];
}

export function extractStructuredCardPerks(card: CreditCardRuleProfile): StructuredCardPerks {
  const nonZeroRules = card.rules.filter((r) => r.rate > 0);
  const maxRate = nonZeroRules.reduce((m, r) => Math.max(m, r.rate), 0);
  const upiRule = card.rules.find((r) => r.category === 'upi_shops');
  const generalRule = card.rules.find((r) => r.category === 'general');

  const rateParts: string[] = [];
  if (maxRate > 0) {
    const pct = Number((maxRate * 100).toFixed(2));
    const topCats = nonZeroRules
      .filter((r) => r.rate === maxRate && r.category !== 'general')
      .map((r) => r.category.replace('_', ' '));
    rateParts.push(
      topCats.length > 0
        ? `Up to ${pct}% on ${topCats.slice(0, 2).join(' & ')}`
        : `${pct}% base return`
    );
  }
  if (card.upiEnabled && upiRule && upiRule.rate > 0) {
    rateParts.push(`${Number((upiRule.rate * 100).toFixed(2))}% on RuPay UPI`);
  } else if (generalRule && generalRule.rate > 0 && maxRate !== generalRule.rate) {
    rateParts.push(`${Number((generalRule.rate * 100).toFixed(2))}% base`);
  }

  const cashbackSummary =
    rateParts.length > 0 ? rateParts.join(' · ') : card.redemptionSummary ?? 'Base reward points';

  let loungeSummary = 'No complimentary airport lounges';
  if (card.loungeVisitsPerYear >= 24) {
    loungeSummary =
      card.loungeSpendCondition ?? 'Unlimited domestic & international airport lounges';
  } else if (card.loungeVisitsPerYear > 0) {
    loungeSummary = `${card.loungeVisitsPerYear} complimentary airport lounge visits/yr${
      card.loungeSpendCondition ? ` · ${card.loungeSpendCondition}` : ''
    }`;
  }

  const fuelRule = card.rules.find(
    (r) => r.category === 'fuel' || (r.surchargeWaiverRate ?? 0) > 0
  );
  let fuelWaiverSummary = 'Standard fuel surcharge applies';
  if (fuelRule) {
    const parts: string[] = [];
    if ((fuelRule.surchargeWaiverRate ?? 0) > 0) {
      parts.push(`${Number(((fuelRule.surchargeWaiverRate ?? 0) * 100).toFixed(1))}% surcharge waiver`);
    }
    if (fuelRule.rate > 0) {
      parts.push(`${Number((fuelRule.rate * 100).toFixed(2))}% fuel rewards`);
    }
    if (parts.length > 0) {
      fuelWaiverSummary =
        parts.join(' + ') +
        (fuelRule.monthlyCapRupees ? ` (cap ₹${fuelRule.monthlyCapRupees}/mo)` : '');
    }
  } else if (/surcharge\s*waiver/i.test(card.primaryTagline)) {
    fuelWaiverSummary = '1% fuel surcharge waiver at partner pumps';
  }

  const onlineOfflineOffers =
    card.extraStoreOffers && card.extraStoreOffers.length > 0
      ? card.extraStoreOffers
      : [
          `Online & Offline: ${card.network} merchant privileges & seasonal store discounts`,
        ];

  return {
    cashbackSummary,
    loungeSummary,
    fuelWaiverSummary,
    onlineOfflineOffers,
  };
}
