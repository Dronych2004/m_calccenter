import { expect, it } from 'vitest';
import { calculateVAT } from '../vat';
it.each([22, 20, 10, 7, 5, 0])('НДС %s%%: начисление и извлечение', rate => {
  const add = calculateVAT(1000, rate, 'add');
  expect(add.ndsAmount).toBe(rate * 10);
  const extracted = calculateVAT(add.priceWithNDS, rate, 'extract');
  expect(extracted).toEqual(add);
});
it('НДС 22/122: 122000 включает 22000 налога', () => expect(calculateVAT(122000, 22, 'extract')).toEqual({ priceWithoutNDS: 100000, ndsAmount: 22000, priceWithNDS: 122000, rate: 22 }));
it('копейки сходятся с общей суммой', () => {
  const result = calculateVAT(100.01, 22, 'extract');
  expect(result).toEqual({ priceWithoutNDS: 81.98, ndsAmount: 18.03, priceWithNDS: 100.01, rate: 22 });
});
it.each([-1, NaN, Infinity, 1e13])('отклоняет сумму %s', amount => expect(() => calculateVAT(amount, 22, 'add')).toThrow());
