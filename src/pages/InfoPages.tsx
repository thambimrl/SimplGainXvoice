import type { ReactNode } from 'react';
import { ArrowRight, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { COMPANY, RULES_REVIEWER, reviewerLine } from '../config/company';
import { usePageMeta } from '../hooks/usePageMeta';
import { Link, ROUTES } from '../router';
import { LoseTheFear, MythsFacts, TrustStrip, WhySimplGainX } from '../components/home/HomeSections';

/** Shown only in dev builds, so missing owner facts are obvious before launch but never leak to users. */
function OwnerTodo({ children }: { children: ReactNode }) {
  if (!import.meta.env.DEV) return null;
  return (
    <div className="my-3 p-3 rounded-lg border border-amber-400 bg-amber-50 text-xs text-amber-900 font-mono">
      TODO(owner): {children}
    </div>
  );
}

function PageShell({
  eyebrow,
  title,
  intro,
  children,
  level = 1,
}: {
  level?: 1 | 2;
  eyebrow?: string;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <section className="py-10 sm:py-14">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        {eyebrow && (
          <p className="text-xs font-mono font-semibold text-emerald-700 uppercase tracking-wider mb-2">
            {eyebrow}
          </p>
        )}
        {level === 1 ? (
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 text-balance">{title}</h1>
        ) : (
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 text-balance">{title}</h2>
        )}
        {intro && <p className="mt-3 text-sm text-slate-600 leading-relaxed">{intro}</p>}
        <div className="mt-8 space-y-6 text-base text-slate-700 leading-relaxed">{children}</div>
      </div>
    </section>
  );
}

function H2({ children }: { children: ReactNode }) {
  return <h2 className="font-display text-xl font-bold text-slate-900 pt-2">{children}</h2>;
}

function CtaBack() {
  return (
    <div className="pt-6">
      <Link
        to={ROUTES.home}
        className="min-h-[48px] px-6 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold inline-flex items-center gap-2"
      >
        See what my spending could earn <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}

/* ---------------- Learn ---------------- */
export function LearnPage({ yearlyGain, ready }: { yearlyGain: number; ready: boolean }) {
  usePageMeta(
    'How to use a credit card safely (and never pay interest) · SimplGainX',
    'Three habits that make a credit card work like a debit card that pays you back: spend only what you have, auto-pay the full bill, never pay just the minimum.',
    ROUTES.learn
  );
  return (
    <>
      <section className="pt-10 sm:pt-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <p className="text-xs font-mono font-semibold text-emerald-700 uppercase tracking-wider mb-2">
            Learn to use cards safely
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 max-w-3xl text-balance">
            Use a credit card like a debit card that pays you back
          </h1>
        </div>
      </section>
      <LoseTheFear yearlyGain={yearlyGain} ready={ready} context="learn" />
      <MythsFacts />
      <PageShell level={2} title="Set up auto-pay in 2 minutes">
        <ol className="list-decimal pl-6 space-y-2">
          <li>Open your card&apos;s app or net banking and find &quot;Auto-pay&quot; or &quot;Standing instruction&quot;.</li>
          <li>Choose the bank account your salary comes into.</li>
          <li>Pick <strong>&quot;Total amount due&quot;</strong>. Do not pick &quot;Minimum amount due&quot;.</li>
          <li>Keep enough money in that account a day before the due date.</li>
        </ol>
        <H2>What if I miss a payment?</H2>
        <p>
          Pay it as soon as you notice. Under RBI rules a bank may charge a late fee or report your
          account as overdue to credit bureaus only when the bill is more than 3 days past the due
          date, and late charges apply only to the amount still unpaid. Interest is charged on
          unpaid amounts, so clear the full bill quickly.
        </p>
        <H2>How a card builds your credit score</H2>
        <p>
          Paying on time, every time, is the biggest factor. Using only a small part of your limit
          also helps. Applying for many cards at once does not, so start with one card.
        </p>
        <CtaBack />
      </PageShell>
    </>
  );
}

/* ---------------- Why SimplGainX (moved off the homepage, v2 report P2-12) ---------------- */
export function WhyPage() {
  usePageMeta(
    'Why SimplGainX: built for UPI and debit card users',
    'How SimplGainX compares with card-tracker and bill-pay apps, and why most Indian cards earn little or nothing back.',
    ROUTES.why
  );
  return (
    <>
      <WhySimplGainX asPage />
      <TrustStrip />
      <section className="py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <CtaBack />
        </div>
      </section>
    </>
  );
}

/* ---------------- About ---------------- */
export function AboutPage() {
  usePageMeta(
    `About ${COMPANY.brand} · ${COMPANY.legalName}`,
    `${COMPANY.brand} is a free Indian tool by ${COMPANY.legalName} that shows how much reward money you miss paying by UPI or debit card, and which cards win it back.`,
    ROUTES.about
  );
  return (
    <PageShell
      eyebrow="About us"
      title={`${COMPANY.brand} is built by ${COMPANY.legalName}`}
      intro="We help people in India get back the rewards their everyday spending already earns, without taking on debt."
    >
      <H2>What we do</H2>
      <p>
        Most people in India pay by UPI or debit card and get little or nothing back. We show you,
        in rupees, what the right credit card would return on the spends you already make, which
        bank rule each rupee comes from, and how to use a card without ever paying interest.
      </p>
      <H2>What we will never do</H2>
      <ul className="list-disc pl-6 space-y-1.5">
        <li>Ask for your card number, CVV, OTP or SMS access.</li>
        <li>Rank cards by commission. Rankings use only what you would earn after fees.</li>
        <li>Recommend reward cards to someone who carries a card balance.</li>
      </ul>
      <H2>Who checks the bank rules</H2>
      <p>{reviewerLine()}. Rules are re-checked every week against the banks&apos; published terms.</p>
      {!RULES_REVIEWER.fullName && <OwnerTodo>add the rules reviewer&apos;s full name and role in src/config/company.ts</OwnerTodo>}

      {COMPANY.founders.length > 0 ? (
        <>
          <H2>Founders</H2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {COMPANY.founders.map((f) => (
              <div key={f.name} className="sgx-glass rounded-2xl p-5">
                <div className="font-display font-bold text-slate-900">{f.name}</div>
                <div className="text-sm text-emerald-700">{f.role}</div>
                <p className="mt-2 text-sm text-slate-600">{f.bio}</p>
              </div>
            ))}
          </div>
        </>
      ) : (
        <OwnerTodo>add founder names, roles and short bios in src/config/company.ts</OwnerTodo>
      )}

      <H2>Company details</H2>
      <ul className="space-y-1">
        <li>Company: {COMPANY.legalName}</li>
        {COMPANY.cin && <li>CIN: {COMPANY.cin}</li>}
        {COMPANY.registeredAddress && <li>Registered office: {COMPANY.registeredAddress}</li>}
      </ul>
      {(!COMPANY.cin || !COMPANY.registeredAddress) && (
        <OwnerTodo>add CIN and registered office address in src/config/company.ts</OwnerTodo>
      )}
      <p>
        <Link to={ROUTES.contact} className="font-semibold text-emerald-700 underline">
          Contact us
        </Link>{' '}
        ·{' '}
        <Link to={ROUTES.howWeRank} className="font-semibold text-emerald-700 underline">
          How we rank cards
        </Link>
      </p>
      <CtaBack />
    </PageShell>
  );
}

/* ---------------- Contact ---------------- */
export function ContactPage() {
  usePageMeta(
    `Contact ${COMPANY.brand}`,
    `How to reach the ${COMPANY.brand} team for questions, corrections or data requests.`,
    ROUTES.contact
  );
  const hasAny = COMPANY.supportEmail || COMPANY.phone || COMPANY.whatsapp || COMPANY.registeredAddress;
  return (
    <PageShell
      eyebrow="Contact"
      title="Talk to us"
      intro="Questions about a card, a number that looks wrong, or your saved data? We read every message."
    >
      <ul className="space-y-3">
        {COMPANY.supportEmail && (
          <li className="flex items-center gap-3">
            <Mail className="w-5 h-5 text-emerald-700" aria-hidden="true" />
            <a href={`mailto:${COMPANY.supportEmail}`} className="font-semibold text-emerald-700 underline min-h-[44px] inline-flex items-center">
              {COMPANY.supportEmail}
            </a>
          </li>
        )}
        {COMPANY.phone && (
          <li className="flex items-center gap-3">
            <Phone className="w-5 h-5 text-emerald-700" aria-hidden="true" />
            <a href={`tel:${COMPANY.phone.replace(/\s/g, '')}`} className="font-semibold text-emerald-700 underline min-h-[44px] inline-flex items-center">
              {COMPANY.phone}
            </a>
          </li>
        )}
        {COMPANY.whatsapp && (
          <li className="flex items-center gap-3">
            <MessageCircle className="w-5 h-5 text-emerald-700" aria-hidden="true" />
            <a href={`https://wa.me/${COMPANY.whatsapp}`} target="_blank" rel="noreferrer" className="font-semibold text-emerald-700 underline min-h-[44px] inline-flex items-center">
              Chat on WhatsApp
            </a>
          </li>
        )}
        {COMPANY.registeredAddress && (
          <li className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-emerald-700 mt-1" aria-hidden="true" />
            <span>{COMPANY.registeredAddress}</span>
          </li>
        )}
      </ul>
      {!hasAny && <OwnerTodo>add support email, phone/WhatsApp and address in src/config/company.ts</OwnerTodo>}
      <p>
        Found a wrong number? Use <strong>Report an error</strong> on any card or at the bottom of
        the page. Confirmed errors are fixed within 24 hours.
      </p>
      <p>
        For complaints about how we handle your personal data, see our{' '}
        <Link to={ROUTES.grievance} className="font-semibold text-emerald-700 underline">grievance officer</Link>.
      </p>
    </PageShell>
  );
}

/* ---------------- Grievance (DPDP) ---------------- */
export function GrievancePage() {
  usePageMeta(
    `Grievance officer · ${COMPANY.brand}`,
    `Contact ${COMPANY.legalName}'s grievance officer about how your personal data is handled.`,
    ROUTES.grievance
  );
  const g = COMPANY.grievanceOfficer;
  return (
    <PageShell
      eyebrow="Grievance redressal"
      title="Grievance officer"
      intro="If you are unhappy with how we handled your personal data, write to our grievance officer. We will acknowledge your complaint and respond within the time required by law."
    >
      {g.name && <p>Name: <strong>{g.name}</strong></p>}
      {g.email && (
        <p>
          Email:{' '}
          <a href={`mailto:${g.email}`} className="font-semibold text-emerald-700 underline">{g.email}</a>
        </p>
      )}
      {(!g.name || !g.email) && <OwnerTodo>add grievance officer name and email in src/config/company.ts</OwnerTodo>}
      <p>
        Please include the email you saved your plan with and a short description. If you are not
        satisfied with our response, you may approach the Data Protection Board of India.
      </p>
      <p>
        You can also delete everything you saved yourself, anytime, from{' '}
        <Link to={ROUTES.wallet} className="font-semibold text-emerald-700 underline">My card plan</Link>.
      </p>
    </PageShell>
  );
}

/* ---------------- Privacy ---------------- */
// TODO(owner): have a lawyer review this policy before launch. It describes the app's ACTUAL data flows as built.
export function PrivacyPage() {
  usePageMeta(
    `Privacy policy · ${COMPANY.brand}`,
    `What ${COMPANY.brand} collects (very little), why, where it is stored and how to delete it.`,
    ROUTES.privacy
  );
  return (
    <PageShell eyebrow="Privacy policy" title="Your data, in plain words" intro={`Last updated: 22 November 2026. This policy covers ${COMPANY.brand}, run by ${COMPANY.legalName}.`}>
      <H2>Using the calculator: nothing saved</H2>
      <p>
        When you move the sliders, the amounts are sent to our server only to work out your result.
        We do not save them or link them to you. You do not need to sign up.
      </p>
      <H2>If you save your card plan</H2>
      <p>With your consent, we store:</p>
      <ul className="list-disc pl-6 space-y-1">
        <li>your email address and, if you give it, your name and city;</li>
        <li>the names of the cards you save (bank and card name only);</li>
        <li>your monthly spend amounts, so we can tell you when a bank change affects you;</li>
        <li>the date and time you gave consent.</li>
      </ul>
      <p>We use this only to show your plan and send the alerts you asked for.</p>
      <H2>What we never collect</H2>
      <p>Card numbers, CVV, expiry dates, OTPs, bank passwords or SMS access.</p>
      <H2>Waitlists and error reports</H2>
      <p>If you join a waitlist we store your email to tell you when that feature launches. If you report an error, we store the message you write.</p>
      <H2>The advisor chat</H2>
      <p>
        Questions you type into the advisor are sent to Google&apos;s Gemini service to write the
        answer. Do not type personal details such as card numbers into the chat.
      </p>
      <H2>Where data is kept</H2>
      <p>Our app runs on Google Cloud and Firebase. We do not sell your data or share it for advertising.</p>
      <H2>Cookies</H2>
      <p>We do not use advertising or tracking cookies. Your browser may store a small random ID so you can return to your saved plan.</p>
      <H2>Your rights</H2>
      <p>
        Under the Digital Personal Data Protection Act, 2023 you can ask to see, correct or erase
        your data, withdraw consent, and raise a grievance. You can delete your saved plan yourself
        anytime from <Link to={ROUTES.wallet} className="text-emerald-700 underline font-semibold">My card plan</Link>,
        or contact our <Link to={ROUTES.grievance} className="text-emerald-700 underline font-semibold">grievance officer</Link>.
      </p>
      <H2>How long we keep it</H2>
      <p>Until you delete it or withdraw consent.</p>
      <OwnerTodo>confirm the retention period and get this policy reviewed by a lawyer.</OwnerTodo>
    </PageShell>
  );
}

/* ---------------- Terms ---------------- */
// TODO(owner): have a lawyer review these terms and set the jurisdiction city.
export function TermsPage() {
  usePageMeta(
    `Terms of use · ${COMPANY.brand}`,
    `The terms for using ${COMPANY.brand}'s free card calculator and tools.`,
    ROUTES.terms
  );
  return (
    <PageShell eyebrow="Terms of use" title="Terms of use" intro="Last updated: 22 November 2026.">
      <H2>What SimplGainX is</H2>
      <p>
        A free information tool that estimates card rewards from banks&apos; published terms. It is
        not financial, investment or legal advice, and we are not a bank or a lender.
      </p>
      <H2>Estimates, not promises</H2>
      <p>
        Figures assume you pay the full card bill on time and are based on bank terms on the date
        shown. Banks can change rewards, fees and caps. Always check the bank&apos;s current terms
        before applying.
      </p>
      <H2>Approval</H2>
      <p>Whether you get a card, and its limit, is decided only by the bank.</p>
      <H2>Your responsibilities</H2>
      <p>Use the tool for your own personal decisions and do not misuse or overload the service.</p>
      <H2>Changes</H2>
      <p>We may update these terms. The date at the top shows the latest version.</p>
      <H2>Governing law</H2>
      <p>These terms are governed by the laws of India.</p>
      <OwnerTodo>set the courts&apos; city for jurisdiction and get these terms reviewed by a lawyer.</OwnerTodo>
    </PageShell>
  );
}

/* ---------------- How we rank ---------------- */
export function HowWeRankPage() {
  usePageMeta(
    'How SimplGainX ranks credit cards',
    'Cards are ranked only by what you would earn after fees on your own spends. Commissions are never an input.',
    ROUTES.howWeRank
  );
  return (
    <PageShell
      eyebrow="Our method"
      title="How we rank cards"
      intro="One rule: the cards that leave the most money in your pocket, after fees, on the spends you entered."
    >
      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 font-mono text-sm text-emerald-900">
        What you keep a year = rewards earned − annual fees actually charged
      </div>
      <ul className="list-disc pl-6 space-y-2">
        <li><strong>Fee waivers are not income.</strong> If your spend waives a card&apos;s fee, the fee charged is ₹0. We never add the waived fee as a gain.</li>
        <li><strong>Caps and exclusions are applied.</strong> Monthly reward caps and excluded spends (for example fuel, rent or wallet loads where the bank excludes them) come straight from the bank&apos;s terms.</li>
        <li><strong>Lounge access is shown separately.</strong> We only consider it if you spend ₹5,000 or more a month on travel and fly at least twice a year, and even then it is never added to your rupee total.</li>
        <li><strong>No commission weight.</strong> Any bank payment we may receive in future is never an input to the ranking.</li>
        <li><strong>Safety first.</strong> If you carry a card balance or pay only the minimum, we stop recommending reward cards.</li>
        <li><strong>Eligibility.</strong> We only suggest cards whose published minimum income fits the salary you enter (lifetime-free cards excepted).</li>
      </ul>
      <p>{reviewerLine()}. Report any error and we fix confirmed mistakes within 24 hours.</p>
      <CtaBack />
    </PageShell>
  );
}

/* ---------------- How it works (engine + roadmap moved off the homepage) ---------------- */
export function HowItWorksPage({ cardCount }: { cardCount: number }) {
  usePageMeta(
    'How SimplGainX works',
    'How we read bank terms, calculate every rupee in code, and have a person check each rule.',
    ROUTES.howItWorks
  );
  const steps = [
    { t: 'We collect bank terms', d: 'We gather each bank\'s official card terms (the "Most Important Terms and Conditions", or MITC) and turn every clause into a rule.' },
    { t: 'Code does the maths', d: 'Caps, exclusions, fuel surcharge waivers and fee waivers are worked out by fixed code, so the same spends always give the same answer.' },
    { t: 'A person checks every rule', d: 'No rule goes live until a named reviewer approves it. Bank changes are re-checked every week.' },
    { t: 'AI explains in plain words', d: 'Our advisor uses AI only to explain results. It never makes up a number: every rupee comes from the calculator.' },
  ];
  const roadmap = [
    { p: 'Live now', t: `Loss calculator, ${cardCount || 132}-card catalogue, Ask before you pay, advisor` },
    { p: 'Next', t: 'Monthly earned-vs-missed report and alerts when a bank cuts rewards' },
    { p: 'Later', t: 'Pro alerts, and Ask a Friend (a friend pays with their card, you settle by UPI)' },
    { p: 'Later', t: 'Family Circle: one plan for the whole household' },
  ];
  return (
    <PageShell eyebrow="How it works" title="AI reads the rules. Code does the maths. A person checks.">
      <ol className="space-y-4">
        {steps.map((s, i) => (
          <li key={s.t} className="sgx-glass rounded-2xl p-5">
            <div className="font-mono text-xs text-emerald-700 font-semibold">Step {i + 1}</div>
            <h2 className="font-display text-lg font-bold text-slate-900">{s.t}</h2>
            <p className="mt-1 text-sm text-slate-600">{s.d}</p>
          </li>
        ))}
      </ol>
      <H2>What&apos;s live and what&apos;s next</H2>
      <ul className="space-y-2">
        {roadmap.map((r) => (
          <li key={r.t} className="flex gap-3">
            <span className={`shrink-0 w-20 font-mono text-xs font-semibold pt-1 ${r.p === 'Live now' ? 'text-emerald-700' : 'text-slate-600'}`}>{r.p}</span>
            <span>{r.t}</span>
          </li>
        ))}
      </ul>
      <CtaBack />
    </PageShell>
  );
}

/* ---------------- 404 ---------------- */
export function NotFoundPage() {
  usePageMeta('Page not found · SimplGainX', 'This page does not exist.', '/404');
  return (
    <PageShell
      title="We couldn't find that page."
      intro="The link may be old or mistyped. You can still see what your spending could earn back. It takes seconds and needs no sign-up."
    >
      <div className="flex flex-wrap gap-3">
        <Link to={ROUTES.home} className="min-h-[48px] px-6 rounded-full bg-emerald-700 text-white font-semibold inline-flex items-center">Show my number</Link>
        <Link to={ROUTES.askPay} className="min-h-[48px] px-5 rounded-full border border-slate-300 font-semibold inline-flex items-center">Ask before you pay</Link>
        <Link to={ROUTES.cards} className="min-h-[48px] px-5 rounded-full border border-slate-300 font-semibold inline-flex items-center">All cards</Link>
        <Link to={ROUTES.contact} className="min-h-[48px] px-5 rounded-full border border-slate-300 font-semibold inline-flex items-center">Contact us</Link>
      </div>
    </PageShell>
  );
}
