import { dateValue, numberValue } from './input';
export const money = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
export function numeric(value: string, min = 0, max = 1e12): number {
  const number = numberValue(value);
  if (!Number.isFinite(number) || number < min || number > max) throw new Error('Проверьте числовые значения и диапазоны / Check numeric inputs and ranges');
  return number;
}
export function vehicleAgeBand(manufacture: string, imported: string): 'new' | 'middle' | 'old' {
  const start = dateValue(manufacture), end = dateValue(imported);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) throw new Error('Дата выпуска должна быть не позже даты ввоза / Check vehicle dates');
  const anniversary = (years: number) => {
    const date = new Date(start), year = date.getUTCFullYear() + years;
    return Date.UTC(year, date.getUTCMonth(), Math.min(date.getUTCDate(), new Date(Date.UTC(year, date.getUTCMonth() + 1, 0)).getUTCDate()));
  };
  return end <= anniversary(3) ? 'new' : end <= anniversary(5) ? 'middle' : 'old';
}
/** EEC Council Decision 107, appendix 2, table 2: personal ICE passenger cars. */
export function personalCustoms(costEUR: number, displacement: number, age: 'new' | 'middle' | 'old', eurRate: number) {
  if (![costEUR, displacement, eurRate].every(value => Number.isFinite(value) && value > 0)) throw new Error('Invalid customs input');
  let rate: number, dutyEUR: number;
  if (age === 'new') {
    const bands = [[8500, 54, 2.5], [16700, 48, 3.5], [42300, 48, 5.5], [84500, 48, 7.5], [169000, 48, 15], [Infinity, 48, 20]];
    const band = bands.find(band => costEUR <= band[0])!;
    rate = band[2]; dutyEUR = Math.max(costEUR * band[1] / 100, displacement * rate);
  } else {
    const thresholds = [1000, 1500, 1800, 2300, 3000, Infinity];
    const rates = age === 'middle' ? [1.5, 1.7, 2.5, 2.7, 3, 3.6] : [3, 3.2, 3.5, 4.8, 5, 5.7];
    rate = rates[thresholds.findIndex(limit => displacement <= limit)]; dutyEUR = displacement * rate;
  }
  return { dutyEUR: money(dutyEUR), dutyRUB: money(dutyEUR * eurRate), minimumRate: rate };
}
export function commercialCustoms(value: number, duty: number, excise: number) {
  if (![value, duty, excise].every(n => Number.isFinite(n) && n >= 0)) throw new Error('Invalid customs input');
  const vat = money((value + duty + excise) * 0.22);
  return { vat, total: money(duty + excise + vat) };
}
export function utilizationFee(mode: string, base: number, coefficient: number, displacement: number, horsepower: number, age: string, eligible: boolean) {
  if (mode === 'personal') {
    if (!eligible || displacement <= 0 || displacement > 3000 || horsepower <= 0 || horsepower > 160) throw new Error('Льгота требует ДВС до 3000 см³ и 160 л.с., а также подтверждения всех условий личного ввоза / Personal-import relief conditions are not met');
    return age === 'new' ? 3400 : 5200;
  }
  if (!Number.isFinite(base) || !Number.isFinite(coefficient) || base <= 0 || coefficient <= 0) throw new Error('Укажите базовую ставку и коэффициент из действующей таблицы / Enter the applicable base and coefficient');
  return money(base * coefficient);
}
/** Constant-rate, constant-debt interval. Split periods when rates/debt change. */
export function penalty(amount: number, days: number, rate: number, type: string, legal: boolean) {
  if (![amount, days, rate].every(Number.isFinite) || amount < 0 || days < 0 || !Number.isInteger(days) || rate < 0 || rate > 100) throw new Error('Invalid penalty input');
  let weightedDays: number;
  if (type === 'salary') weightedDays = days / 150;
  else if (type === 'utilities') weightedDays = Math.min(Math.max(days - 30, 0), 60) / 300 + Math.max(days - 90, 0) / 130;
  else if (legal) weightedDays = Math.min(days, 30) / 300 + Math.min(Math.max(days - 30, 0), 60) / 150 + Math.max(days - 90, 0) / 300;
  else weightedDays = days / 300;
  const result = money(amount * rate / 100 * weightedDays);
  return { days, penalty: result, total: money(amount + result) };
}
export function vacation(hireRaw: string, endRaw: string, annual: number, used: number, daily: number, excludedRaw: string, special: boolean) {
  const start = dateValue(hireRaw), end = dateValue(endRaw);
  if (![start, end, annual, used, daily].every(Number.isFinite) || end < start || annual <= 0 || annual > 365 || used < 0 || daily < 0) throw new Error('Проверьте даты, продолжительность отпуска и заработок / Check dates and amounts');
  const periods = excludedRaw.trim() ? excludedRaw.trim().split('\n').map(line => {
    const dates = line.trim().split(/\s+/); const a = dateValue(dates[0]), b = dateValue(dates[1]);
    if (dates.length !== 2 || !Number.isFinite(a) || !Number.isFinite(b) || a > b || a < start || b > end) throw new Error('Исключения: по одной паре дат внутри периода работы / Excluded ranges must be within employment dates');
    return [a, b + 86400000];
  }).sort((a, b) => a[0] - b[0]) : [];
  let excluded = 0, lastEnd = -Infinity;
  for (const [a, b] of periods) { excluded += Math.max(0, b - Math.max(a, lastEnd)); lastEnd = Math.max(lastEnd, b); }
  const adjustedEnd = end + 86400000 - excluded;
  const addMonths = (months: number) => {
    const date = new Date(start); const month = date.getUTCMonth() + months;
    const first = new Date(Date.UTC(date.getUTCFullYear(), month, 1));
    return Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(date.getUTCDate(), new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()));
  };
  let months = (new Date(adjustedEnd).getUTCFullYear() - new Date(start).getUTCFullYear()) * 12 + new Date(adjustedEnd).getUTCMonth() - new Date(start).getUTCMonth();
  if (addMonths(months) > adjustedEnd) months--;
  const remainderDays = (adjustedEnd - addMonths(months)) / 86400000;
  const roundedMonths = months + (remainderDays >= 15 ? 1 : 0);
  const years = Math.floor(roundedMonths / 12), rest = roundedMonths % 12;
  const creditedMonths = years * 12 + (rest >= 11 || (special && years === 0 && roundedMonths >= 6) ? 12 : rest);
  const earned = annual * creditedMonths / 12, unused = Math.max(0, earned - used);
  return { months: roundedMonths, excluded: excluded / 86400000, earned, unused, overused: Math.max(0, used - earned), compensation: money(unused * daily) };
}
