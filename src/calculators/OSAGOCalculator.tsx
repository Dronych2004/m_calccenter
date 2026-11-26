import VerifiedTool, { type ToolField } from '../components/VerifiedTool';
import { useLanguage } from '../hooks/useLanguage';
import { KBM_VALUES, osago } from '../lib/osago';
import { numeric } from '../lib/regulated';
export default function OSAGOCalculator(){
 const ru=useLanguage()==='ru';
 const fields:ToolField[]=[
 {key:'category',label:ru?'Категория ТС':'Vehicle category',initial:'B',type:'select',options:[['B',ru?'Легковой B/BE':'Passenger B/BE'],['M',ru?'Мотоцикл A/M/A1/B1':'Motorcycle A/M/A1/B1'],['C',ru?'Грузовой, автобус, иные категории без КМ':'Truck, bus and other categories without power factor']]},
 {key:'legal',label:ru?'Собственник':'Owner',initial:'no',type:'select',options:[['no',ru?'Физическое лицо':'Individual'],['yes',ru?'Юридическое лицо':'Company']]},
 {key:'base',label:ru?'Базовый тариф выбранного страховщика, ₽':'Selected insurer base tariff, RUB',initial:'',hint:ru?'Тариф зависит от страховщика, категории и факторов риска.':'The base tariff depends on insurer, category and risk factors.'},
 {key:'kt',label:ru?'КТ для населённого пункта регистрации':'Territorial coefficient for registration locality',initial:'',hint:ru?'В пределах одного региона КТ может отличаться. Возьмите применимое значение из приложения 2 к Указанию №7204-У.':'Use the applicable locality value from Appendix 2 of Directive 7204-U; one region can have several coefficients.'},
 {key:'kbm',label:ru?'Применимый КБМ по данным НСИС':'Applicable KBM from the insurance database',initial:'1.17',type:'select',options:KBM_VALUES.map(value=>[String(value),String(value)])},
 {key:'hp',label:ru?'Мощность, л.с.':'Power, HP',initial:'',show:v=>v.category!=='C'},
 {key:'limited',label:ru?'Список водителей':'Driver list',initial:'yes',type:'select',options:[['yes',ru?'Ограниченный':'Limited'],['no',ru?'Без ограничений':'Unlimited']]},
 {key:'drivers',label:ru?'Возраст и стаж каждого водителя':'Each driver age and experience',initial:'',type:'textarea',show:v=>v.limited==='yes',hint:ru?'Одна строка на водителя: 35 10. Калькулятор выбирает максимальный КВС. В поле КБМ задайте применимый максимальный КБМ для списка.':'One driver per line: 35 10. The highest KVS is used. Enter the applicable highest driver KBM separately.'},
 {key:'months',label:ru?'Месяцев сезонного использования в годовом договоре':'Months of seasonal use in an annual policy',initial:'12',type:'select',options:Array.from({length:10},(_,i)=>[String(i+3),String(i+3)])},
 ];
 return <VerifiedTool path="/osago" title={ru?'Калькулятор ОСАГО по тарифу страховщика':'OSAGO Tariff Calculator'} description={ru?'Проверка произведения тарифных коэффициентов для годового российского договора по Указанию Банка России №7204-У.':'Check the tariff-factor product for a Russian annual policy under Bank of Russia Directive 7204-U.'} fields={fields} compute={v=>{
 const drivers=v.limited==='yes'?v.drivers.trim().split('\n').map(line=>{const parts=line.trim().split(/\s+/);if(parts.length!==2)throw new Error('Возраст и стаж: по два числа в строке / Two numbers per driver line');return {age:numeric(parts[0],16,120),experience:numeric(parts[1],0,104)}}):[];
 const result=osago({base:numeric(v.base,0.01,1e6),territory:numeric(v.kt,0.01,10),kbm:numeric(v.kbm),hp:v.category==='C'?1:numeric(v.hp,0.01,10000),category:v.category,legal:v.legal==='yes',limited:v.limited==='yes',months:numeric(v.months,3,12),drivers});
 return [{key:'total',label:ru?'Произведение тарифных коэффициентов':'Tariff-factor product',value:result.total,unit:'₽'},{key:'kvs',label:'КВС',value:result.kvs,digits:3},{key:'ko',label:'КО',value:result.ko},{key:'km',label:'КМ',value:result.km},{key:'ks',label:'КС',value:result.ks}];
 }} notes={ru?[
 'Расчёт: ТБ × КТ × КБМ × КВС × КО × КМ × КС. Для грузовых, автобусов и остальных категорий без КМ этот множитель равен 1. Для мотоциклов действует отдельная таблица КМ и КВС. Без ограничений КВС = 1, КО = 3,16 для физлиц и 1,97 для юрлиц. При ограниченном списке КО = 1, выбирается максимальный КВС водителей.',
 'Сезонный коэффициент: 3 месяца — 0,5; 4 — 0,6; 5 — 0,65; 6 — 0,7; 7 — 0,8; 8 — 0,9; 9 — 0,95; 10 и более — 1. Это не краткосрочный полис и не расчёт для иностранной регистрации.',
 'Результат проверяет тарифное произведение по введённым параметрам, а не заменяет оферту страховщика. Окончательная премия зависит от корректного тарифа, сведений НСИС, применимых законодательных ограничений и условий договора. КТ не назначается одинаковым для всего региона. Для такси, прицепов, транзитных и иностранных ТС сначала требуется определить применимый режим.'
 ]:['The annual-policy factor product is TB × KT × KBM × KVS × KO × KM × KS. Trucks and buses do not use KM. Motorcycles have separate KVS and KM tables. Unlimited policies use KVS = 1 and KO = 3.16 for individuals or 1.97 for companies.','Seasonal coefficients differ from short-term policy coefficients. This is a check of entered tariff factors, not an insurer quotation. Correct base tariff, locality, insurance records, statutory limits and policy conditions must be established separately.']} sources={[[ru?'Банк России: Указание №7204-У':'Bank of Russia Directive 7204-U','https://www.cbr.ru/Queries/XsltBlock/File/105012/-1/2585'],[ru?'Банк России: вопросы ОСАГО':'Bank of Russia OSAGO FAQ','https://cbr.ru/faq/insh/osago/']]} />;
}
