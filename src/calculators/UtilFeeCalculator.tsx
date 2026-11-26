import VerifiedTool, { type ToolField } from '../components/VerifiedTool';
import { useLanguage } from '../hooks/useLanguage';
import { numeric } from '../lib/regulated';
import { m1Utilization } from '../lib/vehicleTariffs';
import { todayLocal } from '../lib/input';

export default function UtilFeeCalculator() {
 const ru=useLanguage()==='ru';
 const fields:ToolField[]=[
 {key:'mode',label:ru?'Режим':'Mode',initial:'auto',type:'select',options:[['auto',ru?'Автоматический тариф M1 на 2026 год':'Automatic M1 tariff for 2026'],['manual',ru?'Расчёт по коэффициенту из официальной таблицы':'Calculation using the applicable official coefficient']]},
 {key:'engine',label:ru?'Двигатель M1':'M1 engine',initial:'ice',type:'select',show:v=>v.mode==='auto',options:[['ice',ru?'ДВС или гибрид, кроме последовательного':'ICE or non-series hybrid'],['electric',ru?'Электромобиль или последовательный гибрид':'Electric or series hybrid']]},
 {key:'purpose',label:ru?'Условия ввоза M1':'M1 import conditions',initial:'general',type:'select',show:v=>v.mode==='auto',options:[['general',ru?'Общий тариф (юрлицо, ИП, не для личного пользования)':'General tariff (business / non-personal use)'],['personal',ru?'Личное пользование по сноске 7':'Personal use under footnote 7']]},
 {key:'unit',label:ru?'Единицы мощности':'Power units',initial:'hp',type:'select',show:v=>v.mode==='auto',options:[['hp',ru?'л.с.':'Metric HP'],['kw',ru?'кВт':'kW']],hint:ru?'Для электромобилей и последовательных гибридов — суммарная максимальная 30-минутная мощность. Для прочих гибридов — ДВС плюс 30-минутная мощность электродвигателей. Используйте документы ТС.':'EV/series hybrid: combined maximum 30-minute electric power. Other hybrids: ICE plus maximum 30-minute electric power. Use vehicle documentation.'},
 {key:'manufacture',label:ru?'Дата выпуска':'Manufacture date',initial:'',type:'date',show:v=>v.mode!=='manual'},
 {key:'imported',label:ru?'Дата расчёта / уплаты сбора':'Assessment / payment date',initial:todayLocal(),type:'date',show:v=>v.mode!=='manual'},
 {key:'cc',label:ru?'Рабочий объём ДВС, см³':'ICE displacement, cm³',initial:'',show:v=>v.mode==='auto'&&v.engine==='ice'},
 {key:'hp',label:ru?'Мощность по документам (в выбранных единицах)':'Documented power (selected units)',initial:'',show:v=>v.mode!=='manual'},
 {key:'eligible',label:ru?'Условия личного ввоза по сноске 7 соблюдены':'Footnote 7 personal-import conditions are met',initial:'no',type:'select',options:[['no',ru?'Не подтверждено':'Not confirmed'],['yes',ru?'Да, подтверждено':'Yes, confirmed']],show:v=>v.mode==='auto'&&v.purpose==='personal',hint:ru?'Включая личное пользование, ограничения на повторный ввоз и отчуждение, а также применимые условия происхождения и оформления.':'Including personal use, repeat-import and resale restrictions and applicable origin/clearance conditions.'},
 {key:'base',label:ru?'Базовая ставка для категории ТС, ₽':'Base rate for vehicle category, RUB',initial:'',show:v=>v.mode==='manual'},
 {key:'coefficient',label:ru?'Коэффициент по действующей таблице':'Coefficient from the applicable official table',initial:'',show:v=>v.mode==='manual'},
 ];
 return <VerifiedTool path="/util-fee" title={ru?'Калькулятор утилизационного сбора':'Utilization Fee Calculator'} description={ru?'Автоматический подбор коэффициента утильсбора M1 на 2026 год по двигателю, мощности, объёму, возрасту и условиям ввоза.':'Automatic 2026 M1 utilization tariff by engine, power, displacement, age and import conditions.'} fields={fields} compute={v=>{
 if(v.mode==='auto'){
 const result=m1Utilization({engine:v.engine,personal:v.purpose==='personal',eligible:v.eligible==='yes',cc:v.engine==='ice'?numeric(v.cc,1,20000):0,power:numeric(v.hp,0.01,10000),unit:v.unit,manufacture:v.manufacture,assessed:v.imported});
 return [{key:'fee',label:ru?'Утилизационный сбор M1':'M1 utilization fee',value:result.total,unit:'₽'},{key:'base',label:ru?'Базовая ставка M1':'M1 base rate',value:result.base,unit:'₽'},{key:'coefficient',label:ru?'Коэффициент 2026 года':'2026 coefficient',value:result.coefficient},{key:'kw',label:ru?'Мощность для выбора строки':'Power used to select tariff band',value:result.kw,unit:ru?'кВт':'kW'}];
 }
 const value=Math.round(numeric(v.base,0.01)*numeric(v.coefficient,0.0001)*100)/100;
 return [{key:'fee',label:ru?'Утилизационный сбор':'Utilization fee',value,unit:'₽'}];
 }} notes={ru?[
 'Для льготного личного ввоза легкового автомобиля с ДВС мощностью не более 160 л.с. и объёмом не более 3 литров: 20 000 × 0,17 = 3 400 ₽ при возрасте не более трёх лет; 20 000 × 0,26 = 5 200 ₽ старше трёх лет. Само по себе физическое лицо не получает льготу автоматически — должны выполняться все предусмотренные условия.',
 'Автоматическая таблица ФТС охватывает M1: ДВС, гибриды, электромобили; личный и общий тарифы на 2026 год. База — 20 000 ₽. Для личного ввоза мощных машин льготные 3 400 / 5 200 ₽ не применяются: выбирается соответствующая строка таблицы. Условия сноски 7 нужно подтвердить по документам, включая регистрацию на плательщика и ограничения 12 месяцев. Ввоз через ЕАЭС с доплатой разницы таможенных платежей, освобождения, переоборудование, доплаты при продаже и категории кроме M1 автоматически не рассчитываются; используйте подтверждённую базу и коэффициент в ручном режиме.'
 ]:['Personal passenger ICE-car relief requires all eligibility conditions, displacement up to 3 litres and power up to 160 HP. Fees are 3,400 RUB up to three years and 5,200 RUB thereafter.','The automatic FCS table covers M1 ICE, hybrids and electric vehicles, general and personal tariffs in 2026. Confirm footnote 7 eligibility. Special EAEU additional customs payments, exemptions, conversions and non-M1 vehicles require separate documented inputs.']} sources={[[ru?'ФТС: таблица коэффициентов':'FCS coefficient table','https://customs.gov.ru/storage/document/document_file/2025-12/02/2.docx'],[ru?'Прокуратура: условия и размеры':'Prosecutor: relief conditions','https://epp.genproc.gov.ru/ru/ptp/activity/legal-education/explain/e8298570/']]} />;
}
