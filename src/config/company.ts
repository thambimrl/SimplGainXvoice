/**
 * Company & trust facts shown on About / Contact / Grievance / footer.
 *
 * TODO(owner): fill every `null` below with REAL details. Nothing here may be invented.
 * Fields left `null` are simply hidden on the live site (and flagged in dev builds),
 * so the pages stay honest until you supply the facts.
 */
export const COMPANY = {
  brand: 'SimplGainX',
  legalName: 'Simplfin Technologies', // TODO(owner): confirm exact registered name, e.g. "Simplfin Technologies Pvt Ltd"
  cin: null as string | null, // TODO(owner): Corporate Identification Number (MCA)
  registeredAddress: null as string | null, // TODO(owner): registered office address
  supportEmail: null as string | null, // TODO(owner): e.g. support@yourdomain.in
  phone: null as string | null, // TODO(owner): support phone (optional)
  whatsapp: null as string | null, // TODO(owner): WhatsApp number in international format, e.g. "919800000000" (optional)
  grievanceOfficer: {
    name: null as string | null, // TODO(owner): DPDP Act grievance officer full name
    email: null as string | null, // TODO(owner): grievance email
  },
  founders: [] as Array<{ name: string; role: string; bio: string }>, // TODO(owner): real founder names, roles, 1–2 line bios
  /** Public site origin used for canonical tags and the sitemap. TODO(owner): switch to the custom domain when live. */
  siteOrigin: 'https://simplgainx-git.web.app',
};

/** The named human who checks bank rules (replaces "Verified by Thambi"). */
export const RULES_REVIEWER = {
  fullName: null as string | null, // TODO(owner): reviewer's full name
  role: null as string | null, // TODO(owner): e.g. "Head of Card Rules, ex-HDFC Cards"
};

/**
 * The "X card plans worked out this month" line only appears once the real count (from
 * server data/stats.json) reaches this number. TODO(owner): set the threshold you're comfortable with.
 */
export const PLANS_COUNTER_MIN = 1000;

/** Affiliate apply links are not live yet, so per-card "affiliate commission" labels stay hidden. */
export const AFFILIATES_LIVE = false;

export function reviewerLine(verifiedDate?: string): string {
  const date = verifiedDate ? ` on ${verifiedDate}` : '';
  if (RULES_REVIEWER.fullName) {
    return `Checked by ${RULES_REVIEWER.fullName}${RULES_REVIEWER.role ? `, ${RULES_REVIEWER.role}` : ''}${date}`;
  }
  return `Checked by the SimplGainX card-rules team${date}`;
}

export function disclosureLine(raw?: string): string {
  if (AFFILIATES_LIVE && raw) return raw;
  return 'No affiliate links yet · Ranked only by what you earn';
}

/** Data source for the debit vs credit card counts on the homepage. */
export const RBI_CARD_STATS = {
  debitCrore: 103.3,
  creditCrore: 12.3,
  asOf: 'July 2026',
  sourceLabel: 'RBI Payment System Indicators, July 2026',
  sourceUrl: 'https://rbi.org.in/Scripts/BS_ViewBulletin.aspx?Id=24498',
};
