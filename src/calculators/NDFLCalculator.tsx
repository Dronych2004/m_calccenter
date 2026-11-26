import { useMemo, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { formatCurrency } from '../lib/format';
import SeoHead from '../components/SeoHead';
import SeoContent from '../components/SeoContent';
import { calculateNDFL, INCOME_TYPES, parseTaxNumber, type ChildDeduction, type ChildOrder, type IncomeType } from '../lib/ndfl';

const field = 'w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500';
const panel = 'rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-sm';
type FormChild = ChildDeduction & { id: number };

export default function NDFLCalculator() {
  const lang = useLanguage();
  const ru = lang === 'ru';
  const [incomeType, setIncomeType] = useState<IncomeType>('salary');
  const [period, setPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [income, setIncome] = useState('');
  const [customRate, setCustomRate] = useState('13');
  const [personalDeduction, setPersonalDeduction] = useState<0 | 500 | 3000>(0);
  const [children, setChildren] = useState<FormChild[]>([]);
  const [nextChildId, setNextChildId] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const info = INCOME_TYPES[incomeType];
  const amount = parseTaxNumber(income);
  const rate = parseTaxNumber(customRate);
  const valid = amount !== null && (incomeType !== 'custom' || (rate !== null && rate <= 100));
  // The displayed result always follows the current inputs, never a previous form snapshot.
  const result = useMemo(() => valid ? calculateNDFL({ income: amount!, period, incomeType, customRate: incomeType === 'custom' ? rate! : 13, personalDeduction, children }) : null,
    [valid, amount, period, incomeType, rate, personalDeduction, children]);
  const updateChild = (id: number, patch: Partial<ChildDeduction>) => setChildren(items => items.map(child => child.id === id ? { ...child, ...patch } : child));
  const reset = () => {
    setIncomeType('salary'); setPeriod('monthly'); setIncome(''); setCustomRate('13');
    setPersonalDeduction(0); setChildren([]); setNextChildId(1); setSubmitted(false);
  };
  const baseNote = ru
    ? incomeType === 'property' ? 'Введите налоговую базу после подтверждённых расходов или имущественного вычета и проверки освобождения по сроку владения, а не полную цену продажи.'
      : incomeType === 'securities' ? 'Введите готовую налоговую базу с учётом подтверждённых расходов, убытков и применимых освобождений. Стоимость продажи бумаг не равна налоговой базе.'
      : incomeType === 'deposits' ? 'Введите только облагаемые проценты после необлагаемого лимита по ст. 214.2 НК РФ. Сумму вклада вводить не нужно. Необлагаемый лимит калькулятор не определяет.'
      : incomeType === 'svo' ? 'Введите только облагаемую базу по п. 6.1 ст. 210 НК РФ после применимых вычетов. Освобождённые выплаты участникам СВО сюда не входят.'
      : incomeType === 'ad_prize' ? 'Введите облагаемую стоимость рекламных призов после неиспользованного годового освобождения до 4 000 ₽ по п. 28 ст. 217 НК РФ. Обычная лотерея — другой вид дохода.'
      : incomeType === 'prize' ? 'Введите готовую облагаемую базу по лотерее. Налоговый агент определяет её по правилам 2026 года. Ставка рекламных призов 35% к обычной лотерее не применяется.'
      : incomeType === 'custom' ? 'Ручная ставка применяется ко всей введённой налоговой базе. Стандартные вычеты автоматически не применяются.' : ''
    : info.preparedBase ? 'Enter the taxable base after applicable expenses, deductions and exemptions, not the full proceeds. Exemptions are not determined automatically.' : '';

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10">
      <SeoHead title={ru ? 'Калькулятор НДФЛ 2026 — налог и зарплата на руки | CalcCenter' : 'Russian Income Tax Calculator 2026 | CalcCenter'}
        description={ru ? 'Рассчитайте НДФЛ в 2026 году: шкала 13–22%, налог с зарплаты, сумма на руки и стандартные вычеты на детей с лимитом 450 000 ₽.' : 'Calculate Russian resident income tax for 2026, progressive rates, net salary and standard child deductions.'}
        canonical="https://calccenter.ru/ndfl" />
      <div className="text-center mb-7">
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-800 mb-3">{ru ? 'Калькулятор НДФЛ 2026' : 'Income Tax Calculator 2026'}</h1>
        <p className="text-sm text-slate-600">{ru ? 'Расчёт для налоговых резидентов РФ за календарный 2026 год.' : 'For Russian tax residents, calendar year 2026.'}</p>
      </div>
      <form className={panel + ' space-y-5'} onSubmit={event => { event.preventDefault(); setSubmitted(true); }} noValidate>
        <label className="block text-sm font-medium text-slate-700">{ru ? 'Вид дохода' : 'Income type'}
          <select className={field + ' mt-2'} value={incomeType} onChange={event => setIncomeType(event.target.value as IncomeType)}>
            {Object.entries(INCOME_TYPES).map(([key, item]) => <option key={key} value={key}>{ru ? item.ru : item.en}</option>)}
          </select>
        </label>
        <div className="rounded-xl bg-indigo-50 p-4 text-sm text-indigo-900">
          {incomeType === 'custom' ? (ru ? 'Ручная ставка: от 0 до 100%.' : 'Custom rate: 0 to 100%.') : (
            <p>{ru ? 'Шкала для выбранного дохода: ' : 'Rates for the selected income: '}{info.scale.map(band => band.rate + '%').join(' / ')}.</p>
          )}
          {baseNote && <p className="mt-2">{baseNote}</p>}
        </div>
        <label className="block text-sm font-medium text-slate-700">{ru ? 'Период введённой суммы' : 'Amount period'}
          <select className={field + ' mt-2'} value={period} onChange={event => setPeriod(event.target.value as 'monthly' | 'yearly')}>
            <option value="monthly">{ru ? 'За месяц — одинаковый доход все 12 месяцев' : 'Monthly — equal income in all 12 months'}</option>
            <option value="yearly">{ru ? 'За весь 2026 год' : 'Full year 2026'}</option>
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">{info.preparedBase ? (ru ? 'Налоговая база, ₽' : 'Taxable base, RUB') : (ru ? 'Доход до вычета НДФЛ, ₽' : 'Gross income, RUB')}
          <input className={field + ' mt-2'} inputMode="decimal" value={income} onChange={event => setIncome(event.target.value)} placeholder="100 000" aria-invalid={submitted && amount === null} aria-describedby="ndfl-assumptions" />
        </label>
        {incomeType === 'custom' && <label className="block text-sm font-medium text-slate-700">{ru ? 'Ставка, %' : 'Rate, %'}
          <input className={field + ' mt-2'} inputMode="decimal" value={customRate} onChange={event => setCustomRate(event.target.value)} aria-invalid={submitted && (rate === null || rate > 100)} />
        </label>}
        <p id="ndfl-assumptions" className="text-sm text-slate-600">{ru ? 'Одна выбранная категория дохода. Для детских вычетов годовая сумма распределяется поровну на 12 месяцев; право на вычет предполагается действующим весь год. При переменных доходах, нескольких источниках и изменении права на вычет помесячный расчёт будет другим.' : 'One income category only. Child deductions assume equal income in all 12 months and eligibility throughout the year. Variable income, multiple sources and eligibility changes require a monthly calculation.'}</p>
        {info.deductions && <fieldset className="border-t border-slate-200 pt-5 space-y-4">
          <legend className="font-semibold text-slate-800">{ru ? 'Стандартные вычеты' : 'Standard deductions'}</legend>
          <label className="block text-sm text-slate-700">{ru ? 'Личный стандартный вычет — при подтверждённом праве' : 'Personal deduction — confirmed eligibility required'}
            <select className={field + ' mt-2'} value={personalDeduction} onChange={event => setPersonalDeduction(Number(event.target.value) as 0 | 500 | 3000)}>
              <option value="0">{ru ? 'Нет' : 'None'}</option>
              <option value="500">{ru ? '500 ₽/мес — пп. 2 п. 1 ст. 218 НК РФ' : '500 RUB/month — Art. 218.1.2'}</option>
              <option value="3000">{ru ? '3 000 ₽/мес — пп. 1 п. 1 ст. 218 НК РФ' : '3,000 RUB/month — Art. 218.1.1'}</option>
            </select>
          </label>
          <p className="text-sm text-slate-600">{ru ? 'Дети: 1 400 ₽ на первого, 2 800 ₽ на второго, 6 000 ₽ на третьего и последующих. Дополнительно 12 000 ₽ при инвалидности. Вычет действует по месяц, в котором доход с начала года не превысил 450 000 ₽. Очерёдность укажите с учётом всех детей, включая старших, на которых вычет уже не положен.' : 'Children: 1,400 / 2,800 / 6,000 RUB by birth order, plus 12,000 RUB for disability. Available until cumulative income exceeds 450,000 RUB. Include older children when determining birth order.'}</p>
          {children.map((child, index) => <div key={child.id} className="rounded-xl border border-slate-200 p-3 space-y-3">
            <label className="block text-sm text-slate-700">{ru ? `Ребёнок ${index + 1}: очерёдность` : `Child ${index + 1}: birth order`}
              <select className={field + ' mt-1'} value={child.order} onChange={event => updateChild(child.id, { order: event.target.value as ChildOrder })}>
                <option value="first">{ru ? 'Первый — 1 400 ₽/мес' : 'First — 1,400 RUB/month'}</option>
                <option value="second">{ru ? 'Второй — 2 800 ₽/мес' : 'Second — 2,800 RUB/month'}</option>
                <option value="third">{ru ? 'Третий и последующие — 6 000 ₽/мес' : 'Third or later — 6,000 RUB/month'}</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={child.disabled} onChange={event => updateChild(child.id, { disabled: event.target.checked })} />{ru ? 'Есть право на дополнительный вычет по инвалидности ребёнка' : 'Eligible for the additional child disability deduction'}</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={child.double} onChange={event => updateChild(child.id, { double: event.target.checked })} />{ru ? 'Есть подтверждённое право на двойной вычет' : 'Confirmed eligibility for a double deduction'}</label>
            <button type="button" className="text-sm text-rose-700" onClick={() => setChildren(items => items.filter(item => item.id !== child.id))}>{ru ? 'Удалить ребёнка' : 'Remove child'}</button>
          </div>)}
          <button type="button" className="text-sm font-semibold text-indigo-700" onClick={() => { setChildren(items => [...items, { id: nextChildId, order: items.length === 0 ? 'first' : items.length === 1 ? 'second' : 'third', disabled: false, double: false }]); setNextChildId(value => value + 1); }}>{ru ? '+ Добавить ребёнка' : '+ Add child'}</button>
        </fieldset>}
        {submitted && !valid && <p role="alert" className="text-sm text-rose-700">{ru ? 'Введите неотрицательную сумму до 1 трлн ₽, не более двух знаков после запятой. Ручная ставка — от 0 до 100%. Проверьте разделители и лишние символы.' : 'Enter a non-negative amount up to 1 trillion RUB, at most two decimal places. Custom rate must be between 0 and 100%.'}</p>}
        <div className="flex gap-3"><button type="submit" className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white">{ru ? 'Рассчитать' : 'Calculate'}</button><button type="button" onClick={reset} className="rounded-xl border border-slate-300 px-4 py-3 text-slate-700">{ru ? 'Сбросить' : 'Reset'}</button></div>
      </form>
      {submitted && valid && result && <section className="mt-6 space-y-4" aria-label={ru ? 'Результат расчёта' : 'Calculation result'} aria-live="polite">
        <div className={panel + ' bg-emerald-50'}>
          <h2 className="text-xl font-bold text-slate-800">{ru ? 'Результат за 2026 год' : 'Full-year 2026 result'}</h2>
          <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              [ru ? 'НДФЛ за год' : 'Annual tax', result.taxAmount, 'ndfl-tax'],
              [info.preparedBase ? (ru ? 'Введённая база после налога' : 'Entered base after tax') : (ru ? 'Доход на руки за год' : 'Annual net income'), result.netIncome, 'ndfl-net'],
              [ru ? 'НДФЛ в среднем за месяц' : 'Average monthly tax', result.taxAmount / 12, 'ndfl-monthly-tax'],
              [ru ? 'После налога в среднем за месяц' : 'Average monthly amount after tax', result.netIncome / 12, 'ndfl-monthly-net'],
              [ru ? 'Применённые стандартные вычеты за год' : 'Applied annual standard deductions', result.totalDeduction, 'ndfl-deductions'],
              [ru ? 'Налоговая база за год' : 'Annual taxable base', result.taxableBase, 'ndfl-base'],
            ].map(([label, value, id]) => <div key={String(id)}><dt className="text-sm text-slate-600">{label}</dt><dd data-testid={id} className="text-xl sm:text-2xl font-bold text-slate-800 break-words">{formatCurrency(Number(value), 2)}</dd></div>)}
          </dl>
          <p className="mt-4 text-sm text-slate-600">{ru ? `Эффективная ставка: ${result.effectiveRate.toFixed(2)}%.` : `Effective rate: ${result.effectiveRate.toFixed(2)}%.`} {info.deductions && (ru ? `Месяцев права на детский вычет по лимиту: ${result.eligibleMonths}.` : `Months within child deduction income limit: ${result.eligibleMonths}.`)}</p>
          <p className="mt-2 text-sm text-slate-600">{ru ? 'Месячные значения — средние за год, а не удержание в конкретном месяце. Итоговый налог округлён до полных рублей. Для готовой базы остаток не равен полным поступлениям от продажи или выигрыша.' : 'Monthly figures are annual averages, not actual monthly withholding. Final tax is rounded to whole rubles. For a prepared base, the remainder is not the full sale or prize proceeds.'}</p>
        </div>
        <div className={panel}>
          <h2 className="font-semibold text-slate-800 mb-3">{ru ? 'Распределение базы по ставкам' : 'Taxable base by bracket'}</h2>
          {result.parts.length === 0 ? <p>{ru ? 'Облагаемая база равна нулю.' : 'The taxable base is zero.'}</p> : <ul className="space-y-2 text-sm text-slate-700">{result.parts.map(part => <li key={part.rate}>{formatCurrency(part.base, 2)} × {part.rate}% = {formatCurrency(part.tax, 2)}</li>)}</ul>}
        </div>
      </section>}
      <div className="mt-6 text-sm text-slate-600 space-y-2">
        <p>{ru ? 'Социальные, имущественные, инвестиционные вычеты и автоматическое определение необлагаемых сумм в этот расчёт не входят. Доходы разных налоговых баз не суммируются. Для специальных категорий вводится уже подготовленная база после применимых вычетов.' : 'Social, property and investment deductions and automatic exemptions are outside this calculation. Different tax bases are not combined. Special categories use a prepared taxable base.'}</p>
        <p>{ru ? 'Правила и условия: ' : 'Rules and eligibility: '}<a className="text-indigo-700 underline" href="https://www.nalog.gov.ru/nu/">{ru ? 'шкалы НДФЛ ФНС' : 'FTS tax brackets'}</a>{' · '}<a className="text-indigo-700 underline" href="https://www.nalog.gov.ru/rn77/fl/interest/tax_deduction/fl_deti/">{ru ? 'вычеты на детей' : 'child deductions'}</a></p>
      </div>
      <SeoContent title={ru ? 'Как рассчитать НДФЛ в 2026 году' : 'How to calculate income tax in 2026'}
        description={ru ? 'Для зарплаты и доходов от аренды применяется прогрессивная шкала: 13% до 2,4 млн ₽, 15% от 2,4 до 5 млн ₽, 18% от 5 до 20 млн ₽, 20% от 20 до 50 млн ₽ и 22% сверх 50 млн ₽ за год. Повышенная ставка применяется только к превышению соответствующего порога.\n\nДля пассивных доходов, включая дивиденды и облагаемые проценты по вкладам, действует шкала 13% до 2,4 млн ₽ и 15% сверх. Для облагаемых специальных выплат по п. 6.1 ст. 210 НК РФ порог двухступенчатой шкалы — 5 млн ₽. Освобождённые выплаты не включаются.\n\nПример: зарплата 100 000 ₽ ежемесячно без вычетов — 1 200 000 ₽ за год, НДФЛ 156 000 ₽, на руки 1 044 000 ₽ за год и в среднем 87 000 ₽ за месяц. При доходе 6 млн ₽ за год без вычетов налог по основной шкале составит 882 000 ₽.' : 'For salary and rental income, rates of 13%, 15%, 18%, 20% and 22% apply progressively at annual thresholds of 2.4, 5, 20 and 50 million RUB. Higher rates apply only to the portion above each threshold. Passive income uses 13% and 15% with a 2.4 million RUB threshold. Eligible special payments use a 5 million RUB threshold.'}
        formula={{ title: ru ? 'Формула' : 'Formula', text: ru ? 'НДФЛ = сумма налога по каждой ступени после применимых вычетов. Доход на руки = доход до налога − НДФЛ.' : 'Tax = sum of tax across brackets after applicable deductions. Net income = gross income minus tax.' }}
        faq={[
          { q: ru ? 'Вся зарплата облагается по повышенной ставке?' : 'Does the higher rate apply to all income?', a: ru ? 'Нет. Каждая ставка применяется только к своей части годовой налоговой базы.' : 'No. Each rate applies only to the portion in that bracket.' },
          { q: ru ? 'Как действует лимит вычета на детей?' : 'How does the child deduction limit work?', a: ru ? 'С месяца, когда доход с начала года превысит 450 000 ₽, детский вычет не применяется. Доход ровно 450 000 ₽ ещё позволяет применить вычет.' : 'The deduction stops in the month cumulative income exceeds 450,000 RUB. Exactly 450,000 RUB remains eligible.' },
          { q: ru ? 'Можно ли вводить цену продажи квартиры или сумму вклада?' : 'Can I enter the full property price or bank deposit?', a: ru ? 'Нет. Для продажи имущества и процентов по вкладам нужна готовая облагаемая база после применимых расходов, вычетов и освобождений. Калькулятор не определяет её автоматически.' : 'No. Enter the prepared taxable base after applicable expenses, deductions and exemptions.' },
        ]} />
    </div>
  );
}
