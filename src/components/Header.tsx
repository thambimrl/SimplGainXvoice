import { useEffect, useState } from 'react';
import { BookOpen, Calculator, HelpCircle, Search, Wallet } from 'lucide-react';
import { Link, ROUTES } from '../router';

export type ActiveNav = 'calculator' | 'why_simplgainx' | 'ask_pay' | 'learn' | 'wallet' | 'other';

interface HeaderProps {
  activeNav: ActiveNav;
  walletCount: number;
}

const TOP_LINKS: Array<{ id: ActiveNav; label: string; short: string; to: string }> = [
  { id: 'calculator', label: 'Loss Calculator', short: 'Calculator', to: ROUTES.home },
  { id: 'why_simplgainx', label: 'Why SimplGainX', short: 'Why us', to: ROUTES.why },
  { id: 'ask_pay', label: 'Ask Before You Pay', short: 'Ask Pay', to: ROUTES.askPay },
  { id: 'learn', label: 'Learn to use cards safely', short: 'Learn', to: ROUTES.learn },
];

/** On phones, hide the header while scrolling down and bring it back on scroll up (v2 report D5). */
function useHideOnScrollDown(): boolean {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const isPhone = window.innerWidth < 640;
      if (!isPhone || y < 160) setHidden(false);
      else if (y > lastY + 8) setHidden(true);
      else if (y < lastY - 8) setHidden(false);
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return hidden;
}

export function Header({ activeNav, walletCount }: HeaderProps) {
  const hidden = useHideOnScrollDown();
  return (
    <>
      <header
        className={`sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 transition-transform duration-200 ${
          hidden ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <div className="sgx-header-bar max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 lg:gap-8">
          <Link
            to={ROUTES.home}
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 rounded min-h-[44px] inline-flex items-center"
            aria-label="SimplGainX home"
          >
            Simpl<span className="text-emerald-700">GainX</span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden sm:flex items-center gap-4 lg:gap-6 xl:gap-8 text-sm font-medium text-slate-600"
          >
            {TOP_LINKS.map((l) => (
              <Link
                key={l.id}
                to={l.to}
                aria-current={activeNav === l.id ? 'page' : undefined}
                className={`min-h-[44px] inline-flex items-center whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  activeNav === l.id
                    ? 'text-slate-900 border-emerald-700 font-semibold'
                    : 'border-transparent hover:text-emerald-800 hover:border-slate-300'
                }`}
              >
                <span className="xl:hidden">{l.short}</span>
                <span className="hidden xl:inline">{l.label}</span>
              </Link>
            ))}
          </nav>

          {/* Outline, not solid: the page's own primary button stays the one solid green action. */}
          <Link
            to={ROUTES.wallet}
            className="px-4 min-h-[44px] rounded-full text-sm font-semibold border-2 border-emerald-700 text-emerald-800 bg-white hover:bg-emerald-50 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2"
          >
            <Wallet className="w-4 h-4" aria-hidden="true" />
            <span className="hidden min-[360px]:inline sm:hidden lg:inline">
              {walletCount > 0 ? `My card plan (${walletCount})` : 'Save my card plan'}
            </span>
            <span className="min-[360px]:hidden sm:inline lg:hidden">My plan</span>
          </Link>
        </div>
      </header>

      {/* Phone bottom navigation (below 640px only) */}
      <nav
        aria-label="Mobile navigation"
        className="sgx-bottom-nav sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200"
      >
        <div className="grid grid-cols-5 h-14 items-center">
          {(
            [
              { id: 'calculator', label: 'Calculator', to: ROUTES.home, Icon: Calculator },
              { id: 'ask_pay', label: 'Ask Pay', to: ROUTES.askPay, Icon: Search },
              { id: 'learn', label: 'Learn', to: ROUTES.learn, Icon: BookOpen },
              { id: 'why_simplgainx', label: 'Why us', to: ROUTES.why, Icon: HelpCircle },
              { id: 'wallet', label: 'My plan', to: ROUTES.wallet, Icon: Wallet },
            ] as const
          ).map(({ id, label, to, Icon }) => (
            <Link
              key={id}
              to={to}
              aria-current={activeNav === id ? 'page' : undefined}
              className={`flex flex-col items-center justify-center h-full gap-0.5 text-xs font-medium ${
                activeNav === id ? 'text-emerald-800 font-semibold' : 'text-slate-600'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
