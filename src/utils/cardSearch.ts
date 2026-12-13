import type { CreditCardRuleProfile } from '../types/simplgainx';

export type CardStatusFilter = 'all' | 'active' | 'legacy';

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 99;
  const rows = a.length + 1;
  const cols = b.length + 1;
  const dp = new Array<number>(rows * cols);
  for (let i = 0; i < rows; i++) dp[i * cols] = i;
  for (let j = 0; j < cols; j++) dp[j] = j;

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const del = dp[(i - 1) * cols + j] + 1;
      const ins = dp[i * cols + (j - 1)] + 1;
      const sub = dp[(i - 1) * cols + (j - 1)] + cost;
      let min = del < ins ? del : ins;
      if (sub < min) min = sub;
      // Check adjacent transposition (Damerau-Levenshtein) for common typos like "hdcf" / "rgelia"
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        const trans = dp[(i - 2) * cols + (j - 2)] + 1;
        if (trans < min) min = trans;
      }
      dp[i * cols + j] = min;
    }
  }
  return dp[(rows - 1) * cols + (cols - 1)];
}

export function searchCardsCatalogue(
  cards: CreditCardRuleProfile[],
  rawQuery: string,
  statusFilter: CardStatusFilter = 'all',
  includeOffers = false
): CreditCardRuleProfile[] {
  const byStatus = cards.filter((c) => {
    if (statusFilter === 'legacy') return c.isActiveForNewApplicants === false;
    if (statusFilter === 'active') return c.isActiveForNewApplicants !== false;
    return true;
  });

  const q = rawQuery.trim().toLowerCase();
  if (!q) return byStatus;

  const tokens = q.split(/[^a-z0-9]+/).filter(Boolean);
  if (tokens.length === 0) return byStatus;

  const scored: Array<{ card: CreditCardRuleProfile; score: number }> = [];

  for (const card of byStatus) {
    const offersText = includeOffers
      ? `${card.primaryTagline} ${(card.extraStoreOffers ?? []).join(' ')}`
      : card.primaryTagline;
    const haystack = `${card.name} ${card.bank} ${card.network} ${card.cardType ?? ''} ${offersText}`.toLowerCase();
    const nameLower = card.name.toLowerCase();
    const words = haystack.split(/[^a-z0-9]+/).filter(Boolean);

    let totalScore = 0;
    let allTokensMatched = true;

    for (const token of tokens) {
      let tokenScore = 0;
      if (words.includes(token)) {
        tokenScore = 30;
      } else if (nameLower.includes(token)) {
        tokenScore = 24;
      } else if (haystack.includes(token)) {
        tokenScore = 18;
      } else if (token.length >= 4) {
        const maxDist = token.length >= 7 ? 2 : 1;
        let bestDist = 99;
        for (const w of words) {
          if (w.length < 3) continue;
          const d = levenshteinDistance(token, w);
          if (d <= maxDist && d < bestDist) {
            bestDist = d;
          }
        }
        if (bestDist === 1) tokenScore = 12;
        else if (bestDist === 2) tokenScore = 7;
      }

      if (tokenScore === 0) {
        allTokensMatched = false;
        break;
      }
      totalScore += tokenScore;
    }

    if (!allTokensMatched) continue;

    if (nameLower.includes(q)) totalScore += 45;
    if (card.isActiveForNewApplicants === false && q.includes('legacy')) totalScore += 15;

    scored.push({ card, score: totalScore });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.card);
}
