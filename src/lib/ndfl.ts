/** НДФЛ, налоговый период 2026, резиденты РФ. Источники и допущения: TAX-RULES-2026.md. */
export type IncomeType = 'salary' | 'rental' | 'property' | 'securities' | 'dividends' | 'deposits' | 'svo' | 'prize' | 'ad_prize' | 'custom';
export type ChildOrder = 'first' | 'second' | 'third';
export interface ChildDeduction { order: ChildOrder; disabled: boolean; double: boolean }
export interface TaxBand { limit: number; rate: number }
export interface TaxPart { base: number; rate: number; tax: number }
export const MAIN_SCALE: readonly TaxBand[] = [
  { limit: 2_400_000, rate: 13 }, { limit: 5_000_000, rate: 15 },
  { limit: 20_000_000, rate: 18 }, { limit: 50_000_000, rate: 20 }, { limit: Infinity, rate: 22 },
];
export const PASSIVE_SCALE: readonly TaxBand[] = [{ limit: 2_400_000, rate: 13 }, { limit: Infinity, rate: 15 }];
export const SPECIAL_SCALE: readonly TaxBand[] = [{ limit: 5_000_000, rate: 13 }, { limit: Infinity, rate: 15 }];
export const CHILD_LIMIT = 450_000;
const CHILD_AMOUNTS = { first: 1400, second: 2800, third: 6000 };
export const INCOME_TYPES: Record<IncomeType, { ru: string; en: string; scale: readonly TaxBand[]; deductions: boolean; preparedBase: boolean }> = {
  salary: { ru: 'Заработная плата', en: 'Salary', scale: MAIN_SCALE, deductions: true, preparedBase: false },
  rental: { ru: 'Аренда имущества', en: 'Rental income', scale: MAIN_SCALE, deductions: true, preparedBase: false },
  property: { ru: 'Продажа имущества — готовая налоговая база', en: 'Property sale — taxable base', scale: PASSIVE_SCALE, deductions: false, preparedBase: true },
  securities: { ru: 'Ценные бумаги — готовая налоговая база', en: 'Securities — taxable base', scale: PASSIVE_SCALE, deductions: false, preparedBase: true },
  dividends: { ru: 'Дивиденды', en: 'Dividends', scale: PASSIVE_SCALE, deductions: false, preparedBase: false },
  deposits: { ru: 'Проценты по вкладам — облагаемая часть', en: 'Deposit interest — taxable part', scale: PASSIVE_SCALE, deductions: false, preparedBase: true },
  svo: { ru: 'Облагаемые выплаты по п. 6.1 ст. 210 НК РФ', en: 'Taxable special payments (Art. 210.6.1)', scale: SPECIAL_SCALE, deductions: false, preparedBase: true },
  prize: { ru: 'Лотерея — готовая налоговая база', en: 'Lottery — taxable base', scale: MAIN_SCALE, deductions: false, preparedBase: true },
  ad_prize: { ru: 'Рекламный приз — облагаемая часть', en: 'Promotional prize — taxable part', scale: [{ limit: Infinity, rate: 35 }], deductions: false, preparedBase: true },
  custom: { ru: 'Ставка вручную', en: 'Custom rate', scale: [], deductions: false, preparedBase: true },
};

/** Строгий ввод: запятая и пробелы допустимы; дробь максимум до копеек. */
export function parseTaxNumber(value: string): number | null {
  const cleaned = value.trim().replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) return null;
  const number = Number(cleaned);
  return Number.isFinite(number) && number <= 1_000_000_000_000 ? number : null;
}

export function progressiveTax(base: number, scale: readonly TaxBand[]): TaxPart[] {
  const parts: TaxPart[] = [];
  let previous = 0;
  for (const band of scale) {
    const amount = Math.max(0, Math.min(base, band.limit) - previous);
    if (amount > 0) parts.push({ base: amount, rate: band.rate, tax: amount * band.rate / 100 });
    previous = band.limit;
    if (base <= band.limit) break;
  }
  return parts;
}

export interface NDFLInput {
  income: number;
  period: 'monthly' | 'yearly';
  incomeType: IncomeType;
  children: readonly ChildDeduction[];
  personalDeduction: 0 | 500 | 3000;
  customRate: number;
}
export function calculateNDFL(input: NDFLInput) {
  if (!Number.isFinite(input.income) || input.income < 0 || input.income > 1e12) throw new Error('Invalid income');
  if (!Number.isFinite(input.customRate) || input.customRate < 0 || input.customRate > 100) throw new Error('Invalid rate');
  if (![0, 500, 3000].includes(input.personalDeduction)) throw new Error('Invalid deduction');
  if (!['monthly', 'yearly'].includes(input.period) || !Object.hasOwn(INCOME_TYPES, input.incomeType)) throw new Error('Invalid tax mode');
  const info = INCOME_TYPES[input.incomeType];
  const grossIncome = Math.round(input.income * 100) * (input.period === 'monthly' ? 12 : 1) / 100;
  // Both modes explicitly assume equal income throughout all 12 months.
  let eligibleMonths = 0;
  for (let month = 1; month <= 12; month++) {
    if (grossIncome * month <= CHILD_LIMIT * 12) eligibleMonths++;
  }
  const perMonth = input.children.reduce((sum, child) => {
    if (!Object.hasOwn(CHILD_AMOUNTS, child.order)) throw new Error('Invalid child order');
    return sum + (CHILD_AMOUNTS[child.order] + (child.disabled ? 12000 : 0)) * (child.double ? 2 : 1);
  }, 0);
  const personal = info.deductions ? Math.min(grossIncome, input.personalDeduction * 12) : 0;
  const child = info.deductions ? Math.min(Math.max(0, grossIncome - personal), perMonth * eligibleMonths) : 0;
  const totalDeduction = personal + child;
  const taxableBase = Math.max(0, Math.round((grossIncome - totalDeduction) * 100) / 100);
  const scale = input.incomeType === 'custom' ? [{ limit: Infinity, rate: input.customRate }] : info.scale;
  const parts = progressiveTax(taxableBase, scale);
  // НК РФ ст. 52 п. 6: окончательная сумма налога — в полных рублях.
  // Integer cents × rate hundredths avoid floating point errors at half-ruble boundaries.
  const numerator = parts.reduce((sum, part) => sum + BigInt(Math.round(part.base * 100)) * BigInt(Math.round(part.rate * 100)), 0n);
  const taxAmount = Number((numerator + 500_000n) / 1_000_000n);
  return {
    grossIncome, totalDeduction, taxableBase, taxAmount,
    netIncome: grossIncome - taxAmount,
    effectiveRate: grossIncome ? taxAmount / grossIncome * 100 : 0,
    personalDeduction: personal, childDeduction: child,
    eligibleMonths: info.deductions ? eligibleMonths : 0, parts,
  };
}
