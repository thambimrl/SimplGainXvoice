import { useEffect, useState } from 'react';
import { formatINR } from '../utils/format';

interface YearlyLossGaugeProps {
  yearlyLoss: number;
  totalAnnualSpend: number;
  showGainView: boolean;
  onToggleGainView: (val: boolean) => void;
}

const GAUGE_MAX = 60000;
const RADIUS = 108;
const CX = 140;
const CY = 132;
const CIRCUMFERENCE = Math.PI * RADIUS;

const BENCHMARKS = [
  { value: 0, label: '₹0' },
  { value: 15000, label: '₹15k' },
  { value: 30000, label: '₹30k' },
  { value: 45000, label: '₹45k' },
  { value: 60000, label: '₹60k+' },
];

export function YearlyLossGauge({
  yearlyLoss,
  totalAnnualSpend,
  showGainView,
  onToggleGainView,
}: YearlyLossGaugeProps) {
  const [animatedValue, setAnimatedValue] = useState(0);
  const [hoveredBenchmark, setHoveredBenchmark] = useState<{
    value: number;
    label: string;
  } | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setAnimatedValue(yearlyLoss);
      return;
    }

    const startVal = animatedValue;
    const diff = yearlyLoss - startVal;
    const duration = startVal === 0 ? 850 : 480;
    const startTime = performance.now();
    let frameId = 0;

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedValue(startVal + diff * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearlyLoss]);

  const clampedRatio = Math.max(0, Math.min(1, animatedValue / GAUGE_MAX));
  const strokeDashoffset = CIRCUMFERENCE * (1 - clampedRatio);

  const angle = Math.PI * (1 - clampedRatio);
  const thumbX = CX + RADIUS * Math.cos(angle);
  const thumbY = CY - RADIUS * Math.sin(angle);

  const captureRatePercent =
    totalAnnualSpend > 0 ? ((yearlyLoss / totalAnnualSpend) * 100).toFixed(1) : '0.0';

  const activeColor = showGainView ? '#047857' : '#c2410c';
  const trackColor = '#e2e8f0';

  return (
    <div className="w-full select-none">
      <div
        onClick={() => onToggleGainView(!showGainView)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggleGainView(!showGainView);
          }
        }}
        role="button"
        tabIndex={0}
        aria-label={`Yearly ${showGainView ? 'gain' : 'loss'} gauge: ${formatINR(
          yearlyLoss
        )} per year. Click to toggle between money lost and recoverable gain.`}
        className="relative mx-auto max-w-[300px] cursor-pointer group focus-visible:outline-2 focus-visible:outline-emerald-600 rounded-2xl"
      >
        <svg
          viewBox="0 0 280 156"
          className="w-full h-auto overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="sgx-coral-arc" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#fb923c" />
              <stop offset="100%" stopColor="#c2410c" />
            </linearGradient>
            <linearGradient id="sgx-green-arc" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>

          {/* Background semi-circle track */}
          <path
            d={`M ${CX - RADIUS} ${CY} A ${RADIUS} ${RADIUS} 0 0 1 ${CX + RADIUS} ${CY}`}
            fill="none"
            stroke={trackColor}
            strokeWidth="16"
            strokeLinecap="round"
          />

          {/* Benchmark tick marks along outer rim */}
          {BENCHMARKS.map((mark) => {
            const ratio = mark.value / GAUGE_MAX;
            const a = Math.PI * (1 - ratio);
            const innerR = RADIUS - 15;
            const outerR = RADIUS + 13;
            const labelR = RADIUS + 24;
            const x1 = CX + innerR * Math.cos(a);
            const y1 = CY - innerR * Math.sin(a);
            const x2 = CX + (RADIUS - 9) * Math.cos(a);
            const y2 = CY - (RADIUS - 9) * Math.sin(a);
            const lx = CX + labelR * Math.cos(a);
            const ly = CY - labelR * Math.sin(a);
            const isHovered = hoveredBenchmark?.value === mark.value;

            return (
              <g
                key={mark.value}
                onMouseEnter={() => setHoveredBenchmark(mark)}
                onMouseLeave={() => setHoveredBenchmark(null)}
                className="cursor-pointer"
              >
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={isHovered ? '#0f172a' : '#94a3b8'}
                  strokeWidth={isHovered ? '2.5' : '1.5'}
                  strokeLinecap="round"
                />
                <circle
                  cx={CX + outerR * Math.cos(a)}
                  cy={CY - outerR * Math.sin(a)}
                  r="10"
                  fill="transparent"
                />
                <text
                  x={lx}
                  y={ly + 3}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                  fill={isHovered ? '#059669' : '#64748b'}
                  fontWeight={isHovered ? '700' : '500'}
                >
                  {mark.label}
                </text>
              </g>
            );
          })}

          {/* Animated active value arc */}
          <path
            d={`M ${CX - RADIUS} ${CY} A ${RADIUS} ${RADIUS} 0 0 1 ${CX + RADIUS} ${CY}`}
            fill="none"
            stroke={showGainView ? 'url(#sgx-green-arc)' : 'url(#sgx-coral-arc)'}
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
          />

          {/* Clean needle tip indicator */}
          <circle
            cx={thumbX}
            cy={thumbY}
            r="7.5"
            fill="#ffffff"
            stroke={activeColor}
            strokeWidth="3.5"
          />
        </svg>

        {/* Centered Rupee readout tucked neatly inside the arc */}
        <div className="-mt-14 text-center pb-2">
          <div className="text-xs font-medium text-slate-500">
            {hoveredBenchmark
              ? `Benchmark: ${formatINR(hoveredBenchmark.value)} / yr`
              : showGainView
              ? 'You could get back a year'
              : 'You miss this much a year'}
          </div>
          <div className="flex items-baseline justify-center gap-1.5 mt-0.5">
            <span
              className={`font-display text-4xl sm:text-5xl font-bold tracking-tight tabular-nums ${
                showGainView ? 'text-emerald-700' : 'text-orange-700'
              }`}
            >
              {formatINR(Math.round(animatedValue))}
            </span>
          </div>
          <div className="mt-1 text-xs font-mono text-slate-600 tabular-nums">
            That&apos;s {captureRatePercent}% of the {formatINR(totalAnnualSpend)} you spend a year
          </div>
        </div>
      </div>
    </div>
  );
}
