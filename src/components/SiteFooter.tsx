import { COMPANY } from '../config/company';
import { Link, ROUTES } from '../router';

const GROUPS: Array<{ title: string; links: Array<{ label: string; to: string }> }> = [
  {
    title: 'Tools',
    links: [
      { label: 'Loss calculator', to: ROUTES.home },
      { label: 'Ask before you pay', to: ROUTES.askPay },
      { label: 'All cards', to: ROUTES.cards },
      { label: 'Ask our advisor', to: ROUTES.advisor },
    ],
  },
  {
    title: 'Learn',
    links: [
      { label: 'Use a credit card safely', to: ROUTES.learn },
      { label: 'Why SimplGainX', to: ROUTES.why },
      { label: 'How we rank cards', to: ROUTES.howWeRank },
      { label: 'How it works', to: ROUTES.howItWorks },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About us', to: ROUTES.about },
      { label: 'Contact', to: ROUTES.contact },
      { label: 'Privacy policy', to: ROUTES.privacy },
      { label: 'Terms of use', to: ROUTES.terms },
      { label: 'Grievance officer', to: ROUTES.grievance },
    ],
  },
];

export function SiteFooter({ onReportError }: { onReportError?: () => void }) {
  return (
    <footer className="border-t border-slate-200 bg-white pt-10 pb-32 sm:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <div className="font-display text-lg font-bold text-slate-900">
              Simpl<span className="text-emerald-700">GainX</span>
            </div>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              A free tool by {COMPANY.legalName}. We show what your spending could earn back.
              We never ask for card numbers, CVV or OTP.
            </p>
            {COMPANY.cin && <p className="mt-2 text-xs text-slate-600">CIN: {COMPANY.cin}</p>}
            {COMPANY.registeredAddress && (
              <p className="mt-1 text-xs text-slate-600">{COMPANY.registeredAddress}</p>
            )}
          </div>
          {GROUPS.map((g) => (
            <div key={g.title}>
              <h2 className="text-sm font-semibold text-slate-900">{g.title}</h2>
              <ul className="mt-2">
                {g.links.map((l) => (
                  <li key={l.to}>
                    <Link
                      to={l.to}
                      className="min-h-[44px] inline-flex items-center text-sm text-slate-600 hover:text-emerald-700"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-8 pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
          <span>
            © {new Date().getFullYear()} {COMPANY.legalName}. Not investment advice. Figures assume
            you pay the full card bill on time.
          </span>
          {onReportError && (
            <button
              type="button"
              onClick={onReportError}
              className="min-h-[44px] inline-flex items-center hover:text-emerald-700 cursor-pointer self-start sm:self-auto"
            >
              Report an error in our numbers
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
