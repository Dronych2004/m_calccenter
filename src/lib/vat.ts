/** Monetary VAT calculation; return amounts reconciled to kopecks. */
export function calculateVAT(amount: number, rate: number, mode: 'add' | 'extract') {
  if (!Number.isFinite(amount) || amount < 0 || amount > 1e12 || !Number.isFinite(rate) || rate < 0 || rate > 100) throw new Error('Invalid VAT input');
  if (mode !== 'add' && mode !== 'extract') throw new Error('Invalid VAT mode');
  const cents = Math.round(amount * 100);
  const vatCents = Math.round(mode === 'add' ? cents * rate / 100 : cents * rate / (100 + rate));
  return { priceWithoutNDS: (mode === 'add' ? cents : cents - vatCents) / 100, ndsAmount: vatCents / 100, priceWithNDS: (mode === 'add' ? cents + vatCents : cents) / 100, rate };
}
