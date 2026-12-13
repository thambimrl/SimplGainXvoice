import { useEffect, useRef, useState } from 'react';
import { formatINR } from '../utils/format';

interface AnimatedRupeeProps {
  value: number;
  className?: string;
  durationMs?: number;
}

export function AnimatedRupee({
  value,
  className = '',
  durationMs = 550,
}: AnimatedRupeeProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplayValue(value);
      prevRef.current = value;
      return;
    }

    const startValue = prevRef.current;
    const diff = value - startValue;
    if (diff === 0) return;

    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(startValue + diff * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        prevRef.current = value;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, durationMs]);

  return <span className={`tabular-nums ${className}`}>{formatINR(displayValue)}</span>;
}
