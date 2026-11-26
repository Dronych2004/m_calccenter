import { describe, expect, it } from 'vitest';
import { calculateNDFL, parseTaxNumber, type NDFLInput, type ChildDeduction } from '../ndfl';
const input: NDFLInput = { income: 0, period: 'yearly', incomeType: 'salary', children: [], personalDeduction: 0, customRate: 13 };
const calc = (patch: Partial<NDFLInput>) => calculateNDFL({ ...input, ...patch });
const child: ChildDeduction = { order: 'first', disabled: false, double: false };

describe('НДФЛ 2026: проверочные суммы основной шкалы', () => {
  it.each([[0, 0], [1_200_000, 156_000], [2_400_000, 312_000], [5_000_000, 702_000], [6_000_000, 882_000], [20_000_000, 3_402_000], [50_000_000, 9_402_000], [60_000_000, 11_602_000]])('%s => %s', (income, tax) => expect(calc({ income }).taxAmount).toBe(tax));
  it.each([[2_400_000, 312_000, 13, 15], [5_000_000, 702_000, 15, 18], [20_000_000, 3_402_000, 18, 20], [50_000_000, 9_402_000, 20, 22]])('переход через порог %s', (income, at, before, after) => {
    expect(calc({ income: income - 100 }).taxAmount).toBe(at - before);
    expect(calc({ income: income + 100 }).taxAmount).toBe(at + after);
  });
  it('100 тысяч в месяц: 156000 налога и 1044000 на руки за год', () => {
    const result = calc({ income: 100_000, period: 'monthly' });
    expect(result.taxAmount).toBe(156_000); expect(result.netIncome).toBe(1_044_000);
  });
  it.each(['property', 'securities', 'dividends', 'deposits'] as const)('%s: двухступенчатая шкала', incomeType => {
    expect(calc({ incomeType, income: 6_000_000 }).taxAmount).toBe(852_000);
    expect(calc({ incomeType, income: 2_400_100 }).taxAmount).toBe(312_015);
  });
  it('аренда: основная шкала, а не пассивная', () => expect(calc({ incomeType: 'rental', income: 6_000_000 }).taxAmount).toBe(882_000));
  it('специальная база: 5 млн, а не 2,4 млн', () => {
    expect(calc({ incomeType: 'svo', income: 6_000_000 }).taxAmount).toBe(800_000);
    expect(calc({ incomeType: 'svo', income: 5_000_100 }).taxAmount).toBe(650_015);
  });
  it('лотерея и рекламный приз имеют разные ставки', () => {
    expect(calc({ incomeType: 'prize', income: 100_000 }).taxAmount).toBe(13_000);
    expect(calc({ incomeType: 'ad_prize', income: 100_000 }).taxAmount).toBe(35_000);
  });
});

describe('Стандартные вычеты 2026', () => {
  it('точно 450000: 12 месяцев; на копейку в месяц больше: 11', () => {
    expect(calc({ income: 450_000, children: [child] }).childDeduction).toBe(16_800);
    expect(calc({ income: 450_000.12, children: [child] }).childDeduction).toBe(15_400);
  });
  it('50000 в месяц: первые 9 месяцев с вычетом', () => {
    const result = calc({ income: 50_000, period: 'monthly', children: [child] });
    expect(result.eligibleMonths).toBe(9); expect(result.childDeduction).toBe(12_600); expect(result.taxAmount).toBe(76_362);
  });
  it('1-й + 2-й + 3-й: 10200 в месяц', () => expect(calc({ income: 30_000, period: 'monthly', children: [child, { ...child, order: 'second' }, { ...child, order: 'third' }] }).childDeduction).toBe(122_400));
  it('инвалидность суммируется с очерёдностью, а не заменяет её', () => expect(calc({ income: 50_000, period: 'monthly', children: [{ ...child, disabled: true }] }).childDeduction).toBe(120_600));
  it('подтверждённый двойной вычет удваивает обе части', () => expect(calc({ income: 50_000, period: 'monthly', children: [{ ...child, disabled: true, double: true }] }).childDeduction).toBe(241_200));
  it('вычеты не превышают доход и не создают отрицательный налог', () => {
    const result = calc({ income: 1_000, children: [{ ...child, disabled: true }], personalDeduction: 3000 });
    expect(result.totalDeduction).toBe(1000); expect(result.taxAmount).toBe(0); expect(result.netIncome).toBe(1000);
  });
  it('личный вычет не ограничен детским лимитом', () => expect(calc({ income: 6_000_000, personalDeduction: 500 }).personalDeduction).toBe(6000));
  it.each(['dividends', 'deposits', 'custom', 'ad_prize'] as const)('%s: скрытые значения вычетов не применяются', incomeType => expect(calc({ incomeType, income: 100_000, personalDeduction: 3000, children: [child] }).totalDeduction).toBe(0));
});

describe('Ввод и округление', () => {
  it.each([['100 000,25', 100000.25], ['1\u202f000.50', 1000.5], ['0', 0]])('читает %s', (value, expected) => expect(parseTaxNumber(value)).toBe(expected));
  it.each(['', '1.2.3', '100abc', '-100', 'Infinity', 'NaN', '1e4', '0.001', '1,000,000', '1000000000001'])('отклоняет %s', value => expect(parseTaxNumber(value)).toBeNull());
  it.each([-1, NaN, Infinity, 1e13])('отклоняет недопустимый доход %s', income => expect(() => calc({ income })).toThrow());
  it.each([-1, NaN, Infinity, 101])('отклоняет ставку %s', customRate => expect(() => calc({ incomeType: 'custom', customRate })).toThrow());
  it('ручная нулевая ставка сохраняется', () => expect(calc({ income: 1000, incomeType: 'custom', customRate: 0 }).taxAmount).toBe(0));
  it('округляет итоговый налог в полных рублях', () => {
    expect(calc({ income: 3.84 }).taxAmount).toBe(0);
    expect(calc({ income: 3.85 }).taxAmount).toBe(1);
  });
});
