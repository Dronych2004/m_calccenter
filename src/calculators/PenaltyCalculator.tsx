import VerifiedTool, { type ToolField } from '../components/VerifiedTool';
import { useLanguage } from '../hooks/useLanguage';
import { numeric, penalty } from '../lib/regulated';
import { dateValue } from '../lib/input';

export default function PenaltyCalculator(){
 const ru=useLanguage()==='ru';
 const fields:ToolField[]=[
 {key:'type',label:ru?'Вид расчёта':'Calculation type',initial:'tax',type:'select',options:[['tax',ru?'Налоговые пени — правила 2026 года':'Tax penalties — 2026 rules'],['salary',ru?'Задержка зарплаты':'Delayed wages'],['utilities',ru?'ЖКХ — обычный долг потребителя':'Utilities — ordinary consumer debt']]},
 {key:'legal',label:ru?'Налогоплательщик':'Taxpayer',initial:'no',type:'select',options:[['no',ru?'Физлицо / ИП':'Individual'],['yes',ru?'Организация':'Company']],show:v=>v.type==='tax'},
 {key:'debt',label:ru?'Неизменная сумма долга, ₽':'Constant debt, RUB',initial:''},
 {key:'due',label:ru?'Установленный срок оплаты (последний день без просрочки)':'Payment deadline (last day without delay)',initial:'',type:'date'},
 {key:'paid',label:ru?'Дата фактической оплаты':'Actual payment date',initial:'',type:'date'},
 {key:'rate',label:ru?'Применимая ставка за период, % годовых':'Applicable rate for the period, % p.a.',initial:'',hint:ru?'Ставку нужно подтвердить для всего периода. Текущая ставка не подменяет исторические ставки; 21% автоматически не подставляется.':'Confirm the rate applicable throughout the period; no assumed 21% fallback is used.'},
 ];
 return <VerifiedTool path="/penalty" title={ru?'Калькулятор пеней и компенсации':'Penalty and Wage Compensation Calculator'} description={ru?'Расчёт при неизменных долге и ставке с учётом ступеней просрочки. Для налогов поддерживается период 2026 года.':'Constant-debt, constant-rate calculation with delay brackets; tax calculations support 2026.'} fields={fields} compute={v=>{
 const due=dateValue(v.due),paid=dateValue(v.paid);if(!Number.isFinite(due)||!Number.isFinite(paid)||paid<due)throw new Error('Проверьте даты / Check dates');
 if(v.type==='tax'&&(v.due<'2025-12-31'||v.paid>'2026-12-31'))throw new Error('Налоговый режим рассчитан на дни просрочки в 2026 году / Tax mode supports delay days in 2026');
 const result=penalty(numeric(v.debt), (paid-due)/86400000,numeric(v.rate,0,100),v.type,v.legal==='yes');
 return [{key:'days',label:ru?'Дней просрочки':'Delay days',value:result.days,digits:0},{key:'penalty',label:ru?'Пени / компенсация':'Penalty / compensation',value:result.penalty,unit:'₽'},{key:'total',label:ru?'Долг вместе с начислением':'Debt plus charge',value:result.total,unit:'₽'}];
 }} notes={ru?[
 'Считаются дни со следующего дня после срока оплаты по день фактической оплаты включительно. Для физлиц налоговые пени — 1/300 ставки за день. Для организаций в 2026: первые 30 дней — 1/300, дни 31–90 — 1/150, с 91-го — снова 1/300.',
 'Компенсация задержки зарплаты рассчитывается исходя из минимальной доли 1/150; договор может предусматривать больший размер. Для обычного долга потребителя ЖКХ: первые 30 дней без пеней, 31–90 — 1/300, с 91-го — 1/130. Взносы на капремонт, специальные моратории и отдельные категории потребителей требуют иных правил. Укажите именно ставку, допустимую для вашего периода с учётом действующих ограничений по ЖКХ.',
 'Если менялись ставка или долг, этот режим не заменяет разбивку по периодам. Для налогов также учитываются особенности ЕНС и ограничения начисления: калькулятор оценивает выбранный постоянный долг, а не восстанавливает баланс ЕНС.'
 ]:['Days run from the day after the deadline through actual payment. Company tax rules in 2026 use 1/300 for days 1–30, 1/150 for 31–90, then 1/300 again.','Minimum wage compensation uses 1/150. Ordinary consumer utility debt uses no charge for days 1–30, 1/300 for 31–90, and 1/130 thereafter. Confirm the applicable capped rate and any moratorium.','This mode requires constant debt and rate. Historical changes, capital-repair contributions and special regimes need a separate calculation.']} sources={[[ru?'ФНС: пени организаций в 2026':'FTS: company penalties 2026','https://www.nalog.gov.ru/rn91/ifns/ifns7/info/16600688/'],[ru?'Роструд':'Rostrud','https://rostrud.gov.ru/']]} />;
}
