export function formatINR(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function formatIndianNumber(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function trackEvent(eventName: string, payload?: Record<string, string | number | boolean>) {
  // Non-PII funnel telemetry hook for analytics readiness
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('sgx:analytics', {
        detail: { eventName, ...payload, ts: Date.now() },
      })
    );
  }
}
