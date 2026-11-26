import VerifiedTool, { type ToolField } from '../components/VerifiedTool';
import { useLanguage } from '../hooks/useLanguage';
import { numeric, personalCustoms, commercialCustoms, vehicleAgeBand } from '../lib/regulated';
import { todayLocal } from '../lib/input';
import { m1Utilization } from '../lib/vehicleTariffs';

export default function CustomsCalculator() {
 const ru = useLanguage() === 'ru';
 const fields: ToolField[] = [
  { key: 'mode', label: ru ? 'Режим расчёта' : 'Calculation mode', initial: 'personal', type: 'select', options: [['personal', ru ? 'Личное пользование — легковой автомобиль с ДВС' : 'Personal import — passenger ICE car'], ['commercial', ru ? 'Совокупный платёж — известные пошлина и акциз' : 'Combined payment — known duty and excise']] },
  { key: 'cost', label: ru ? 'Таможенная стоимость, €' : 'Customs value, EUR', initial: '' },
  { key: 'eur', label: ru ? 'Курс евро на дату оформления, ₽/€' : 'EUR/RUB rate on clearance date', initial: '', hint: ru ? 'Укажите официальный курс для вашего оформления; условный курс не подставляется.' : 'Enter the applicable official rate; no assumed rate is used.' },
  { key: 'cc', label: ru ? 'Объём двигателя, см³' : 'Displacement, cm³', initial: '', show: v => v.mode === 'personal' },
  { key: 'manufacture', label: ru ? 'Дата выпуска' : 'Manufacture date', initial: '', type: 'date', show: v => v.mode === 'personal' },
  { key: 'imported', label: ru ? 'Дата ввоза' : 'Import date', initial: todayLocal(), type: 'date', show: v => v.mode === 'personal' },
  { key: 'duty', label: ru ? 'Рассчитанная по ТН ВЭД пошлина, ₽' : 'Duty determined by tariff code, RUB', initial: '', show: v => v.mode === 'commercial' },
  { key: 'excise', label: ru ? 'Акциз по действующей ставке, ₽' : 'Applicable excise, RUB', initial: '', show: v => v.mode === 'commercial' },
  { key: 'fee', label: ru ? 'Таможенный сбор за оформление, ₽' : 'Clearance fee, RUB', initial: '0', hint: ru ? '0 означает, что эта статья не включена в оценку. Тариф сбора определяется отдельно.' : '0 excludes this item from the estimate.' },
  { key: 'utilMode', label: ru ? 'Утильсбор в итоговой сумме' : 'Utilization fee in total', initial: 'manual', type: 'select', options: [['manual',ru?'Ввести известный сбор':'Enter known fee'],['auto',ru?'Рассчитать M1 с ДВС автоматически (личный ввоз, 2026)':'Calculate M1 ICE automatically (personal import, 2026)']], show:v=>v.mode==='personal' },
  { key: 'utilPower', label: ru ? 'Мощность ДВС, л.с. (M1)' : 'ICE power, metric HP (M1)', initial:'', show:v=>v.mode==='personal'&&v.utilMode==='auto' },
  { key: 'utilDate', label: ru ? 'Дата расчёта / уплаты утильсбора' : 'Utilization fee assessment / payment date', initial:todayLocal(), type:'date', show:v=>v.mode==='personal'&&v.utilMode==='auto' },
  { key: 'utilEligible', label: ru ? 'Условия сноски 7 для личного ввоза подтверждены' : 'Footnote 7 personal-import conditions confirmed', initial:'no', type:'select', options:[['no',ru?'Не подтверждено':'Not confirmed'],['yes',ru?'Да, подтверждено':'Yes, confirmed']], show:v=>v.mode==='personal'&&v.utilMode==='auto', hint:ru?'Включая регистрацию на плательщика, ограничения повторного ввоза и отчуждения в течение 12 месяцев.':'Including registration in payer name and 12-month repeat-import / resale restrictions.' },
  { key: 'util', label: ru ? 'Утилизационный сбор, ₽' : 'Utilization fee, RUB', initial: '0', show:v=>v.mode==='commercial'||v.utilMode!=='auto', hint: ru ? 'Введите отдельно рассчитанный сбор; 0 не означает освобождение от уплаты.' : 'Enter the separately calculated fee; 0 does not establish an exemption.' },
 ];
 return <VerifiedTool path="/customs" title={ru ? 'Калькулятор растаможки автомобиля' : 'Car Customs Calculator'} description={ru ? 'Единые ставки для личного ввоза автомобиля с ДВС или расчёт НДС 22% по известным таможенным платежам.' : 'Personal ICE-car import rates, or 22% VAT on known customs charges.'} fields={fields} compute={v => {
  const cost = numeric(v.cost, 0.01), eur = numeric(v.eur, 0.0001);
  const fee = numeric(v.fee), util = v.mode==='personal'&&v.utilMode==='auto'
   ? m1Utilization({engine:'ice',personal:true,eligible:v.utilEligible==='yes',cc:numeric(v.cc,1,20000),power:numeric(v.utilPower,0.01,10000),unit:'hp',manufacture:v.manufacture,assessed:v.utilDate}).total
   : numeric(v.util);
  if (v.mode === 'personal') {
   const result = personalCustoms(cost, numeric(v.cc, 1, 20000), vehicleAgeBand(v.manufacture, v.imported), eur);
   return [{key:'duty', label: ru ? 'Единый таможенный платёж' : 'Unified customs payment', value:result.dutyRUB,unit:'₽'}, {key:'eur', label:ru ? 'Единый платёж в евро' : 'Unified payment in EUR',value:result.dutyEUR,unit:'€'}, {key:'util',label:ru?'Утилизационный сбор в итоге':'Utilization fee included',value:util,unit:'₽'}, {key:'total',label:ru ? 'Итого с указанными сборами' : 'Total including specified fees',value:result.dutyRUB+fee+util,unit:'₽'}];
  }
  const duty=numeric(v.duty),excise=numeric(v.excise), result=commercialCustoms(cost*eur,duty,excise);
  return [{key:'duty',label:ru?'Пошлина':'Duty',value:duty,unit:'₽'},{key:'vat',label:ru?'НДС 22% с базы, включая пошлину и акциз':'VAT 22% including duty and excise',value:result.vat,unit:'₽'},{key:'total',label:ru?'Итого платежей с введёнными сборами':'Total charges including entered fees',value:result.total+fee+util,unit:'₽'}];
 }} notes={ru ? [
 'Для личного ввоза легкового автомобиля с ДВС из-за пределов ЕАЭС применяется единая ставка по Решению Совета ЕЭК №107. Отдельный НДС и акциз поверх единого платежа не добавляются. До трёх лет учитываются цена и минимальная сумма на см³; свыше трёх до пяти лет и старше пяти лет действуют разные ставки на см³.',
 'Электромобили, особые категории и льготные освобождения автоматически не рассчитываются. Для совокупного платежа укажите подтверждённые пошлину и акциз: база НДС включает таможенную стоимость, пошлину и акциз. НДС — 22% для соответствующих облагаемых операций 2026 года.',
 'Итог включает только перечисленные и введённые платежи. Доставка, услуги брокера, сертификация и прочие расходы не включены. Нулевая сумма сбора в форме не подтверждает льготу.'
 ] : ['Personal ICE passenger-car imports from outside the EAEU use unified rates under EEC Decision 107, without adding VAT or excise again. Electric vehicles and special exemptions are outside automatic calculation.','For combined payments, enter independently established duty and excise. VAT at 22% includes both in its base. The total includes only the entered fees; shipping, certification and broker charges are excluded.']} sources={[[ru?'ЕЭК: Решение №107':'EEC Decision 107','https://docs.eaeunion.org/documents/317/8824/'],['ФНС: НДС','https://www.nalog.gov.ru/rn77/TAXATION/TAXES/NDS/']]} />;
}
