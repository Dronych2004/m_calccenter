import VerifiedTool, { type ToolField } from '../components/VerifiedTool';
import { useLanguage } from '../hooks/useLanguage';
import { numeric, vacation } from '../lib/regulated';
import { todayLocal } from '../lib/input';

export default function VacationCalculator(){
 const ru=useLanguage()==='ru';
 const fields:ToolField[]=[
 {key:'hire',label:ru?'Дата приёма':'Employment start',initial:'',type:'date'},
 {key:'end',label:ru?'Дата увольнения (включительно)':'Dismissal date (inclusive)',initial:todayLocal(),type:'date'},
 {key:'annual',label:ru?'Отпуск за рабочий год, календарных дней':'Annual leave, calendar days',initial:'28'},
 {key:'used',label:ru?'Уже использовано дней за этот стаж':'Leave already used over this employment',initial:'0'},
 {key:'daily',label:ru?'Подтверждённый средний дневной заработок, ₽':'Established average daily earnings, RUB',initial:''},
 {key:'excluded',label:ru?'Исключаемые из отпускного стажа периоды':'Periods excluded from leave entitlement',initial:'',type:'textarea',hint:ru?'По строке: 2026-01-01 2026-01-10. Обе даты включительно; пересечения учитываются один раз. Вносите только дни, действительно исключаемые по ст. 121 ТК РФ.':'One date pair per line, inclusive. Overlaps count once. Enter only legally excluded days.'},
 {key:'special',label:ru?'Особое основание полной компенсации в первый год':'Special first-year full-compensation entitlement',initial:'no',type:'select',options:[['no',ru?'Нет, обычное увольнение':'No, ordinary dismissal'],['yes',ru?'Да, подтверждено по п. 28 Правил':'Yes, confirmed under paragraph 28']]},
 ];
 return <VerifiedTool path="/vacation" title={ru?'Компенсация за неиспользованный отпуск':'Unused Leave Compensation Calculator'} description={ru?'Расчёт компенсации до НДФЛ по отпускному стажу и известному среднему дневному заработку.':'Gross unused-leave compensation from eligible service and established daily earnings.'} fields={fields} compute={v=>{
 const result=vacation(v.hire,v.end,numeric(v.annual,0.01,365),numeric(v.used),numeric(v.daily),v.excluded,v.special==='yes');
 return [{key:'months',label:ru?'Месяцев стажа после округления':'Rounded eligible service months',value:result.months,digits:0},{key:'excluded',label:ru?'Исключено календарных дней':'Excluded calendar days',value:result.excluded,digits:0},{key:'earned',label:ru?'Заработано дней отпуска':'Earned leave days',value:result.earned},{key:'unused',label:ru?'Неиспользованные дни':'Unused days',value:result.unused},{key:'overused',label:ru?'Использовано авансом сверх расчёта':'Leave used in advance beyond this estimate',value:result.overused},{key:'compensation',label:ru?'Компенсация до НДФЛ':'Gross compensation',value:result.compensation,unit:'₽'}];
 }} notes={ru?[
 'Отпуск начисляется по месяцам стажа, а не путём деления дней на 365 с округлением вниз. Остаток менее 15 дней отбрасывается, 15 и более — округляется до месяца. При стаже не менее 11 месяцев в соответствующем рабочем году применяется полная годовая компенсация. Для подтверждённых особых оснований п. 28 Правил предусмотрен отдельный выбор.',
 'Средний дневной заработок задаётся готовой суммой, рассчитанной по действующим правилам и расчётному периоду. Калькулятор не обещает расчёт среднего заработка по одной зарплате. Компенсация до НДФЛ = неиспользованные дни × средний дневной заработок. Дробные дни не обрезаются до целых.',
 'Укажите именно исключаемые дни: не любой отпуск или больничный исключается из отпускного стажа. Особые трудовые режимы, дополнительные отпуска за вредность и округление в пользу работника по локальным актам требуют отдельного учёта. Отрицательная компенсация не начисляется; авансом использованные дни показываются отдельно.'
 ]:['Leave accrues by eligible service months. Residual service below 15 days is ignored, 15 or more rounds to a month. An eligible 11-month year receives full-year compensation.','Enter independently established average daily earnings. Gross compensation equals unused days times daily earnings; fractional leave days are retained. Only legally excluded service periods should be entered. Special employment regimes require separate assessment.']} sources={[[ru?'Роструд: порядок компенсации':'Rostrud: leave compensation','https://git24.rostrud.gov.ru/upload/iblock/153/pamyatki-dlya-rabotnika-_1_.pdf']]} />;
}
