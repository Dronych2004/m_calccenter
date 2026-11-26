/** Shared strict numeric/date handling for calculator models. */
export function numberValue(raw: string, fallback = NaN): number {
  if (!raw.trim()) return fallback;
  const text = raw.trim().replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return NaN;
  const value = Number(text);
  return Number.isFinite(value) && Math.abs(value) <= 1e12 ? value : NaN;
}
export function dateValue(raw: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return NaN;
  const value = Date.parse(raw + 'T00:00:00Z');
  return Number.isFinite(value) && new Date(value).toISOString().slice(0, 10) === raw ? value : NaN;
}
export function todayLocal(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function dateDifference(start: string, end: string) {
  const a = dateValue(start), b = dateValue(end);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const first = Math.min(a, b), calendarDays = Math.abs(b - a) / 86400000;
  let weekdays = Math.floor(calendarDays / 7) * 5;
  for (let i = 0; i < calendarDays % 7; i++) {
    const day = new Date(first + i * 86400000).getUTCDay();
    if (day !== 0 && day !== 6) weekdays++;
  }
  return { calendarDays, weekdays, weekendDays: calendarDays - weekdays, weeks: Math.floor(calendarDays / 7), months: Math.round(calendarDays / 30.44), years: Math.round(calendarDays / 365.25) };
}
