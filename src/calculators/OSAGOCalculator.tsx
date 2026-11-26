import VerifiedTool, { type ToolField } from '../components/VerifiedTool';
import { useLanguage } from '../hooks/useLanguage';
import { KBM_VALUES, osago } from '../lib/osago';
import { numeric } from '../lib/regulated';
import { OSAGO_TERRITORIES } from '../data/osagoTerritories';
import { baseCorridor, OSAGO_CATEGORIES, territorialCoefficient } from '../lib/vehicleTariffs';
export default function OSAGOCalculator(){
 const ru=useLanguage()==='ru';
 const fields:ToolField[]=[
 {key:'category',label:ru?'Категория ТС':'Vehicle category',initial:'B',type:'select',options:OSAGO_CATEGORIES.map(([key,rus,en])=>[key,ru?rus:en])},
 {key:'legal',label:ru?'Собственник':'Owner',initial:'no',type:'select',options:[['no',ru?'Физическое лицо':'Individual'],['yes',ru?'Юридическое лицо':'Company']]},
 {key:'pricing',label:ru?'Базовый тариф':'Base tariff',initial:'corridor',type:'select',options:[['corridor',ru?'Оценить по границам тарифного коридора':'Estimate using statutory base-rate bounds'],['exact',ru?'Ввести тариф из предложения страховщика':'Enter base tariff from insurer quotation']]},
 {key:'base',label:ru?'Базовый тариф выбранного страховщика, ₽':'Selected insurer base tariff, RUB',initial:'',show:v=>v.pricing==='exact',hint:ru?'Тариф проверяется на соответствие коридору выбранной категории.':'The tariff is checked against the selected category corridor.'},
 {key:'region',label:ru?'Регион регистрации собственника':'Owner registration region',initial:'',type:'select',clearOnChange:['locality'],options:[['',ru?'Выберите регион':'Select region'],...Array.from(new Map(OSAGO_TERRITORIES.map(row=>[row.region,row.regionName])).entries()).sort((a,b)=>a[1].localeCompare(b[1],'ru'))]},
 {key:'locality',label:ru?'Населённый пункт регистрации':'Registration locality',initial:'',type:'select',options:v=>[['',ru?'Выберите населённый пункт':'Select locality'],...OSAGO_TERRITORIES.filter(row=>row.region===v.region).map(row=>[row.id,row.name] as [string,string])],hint:ru?'КТ подставляется из таблицы Банка России с поправкой №7349-У. Для Кстово применяется строка Нижнего Новгорода.':'KT comes from the Bank of Russia table amended by 7349-U. Kstovo uses the Nizhny Novgorod row.'},
 {key:'kbm',label:ru?'Применимый КБМ по данным НСИС':'Applicable KBM from the insurance database',initial:'1.17',type:'select',options:KBM_VALUES.map(value=>[String(value),String(value)])},
 {key:'hp',label:ru?'Мощность, л.с.':'Power, HP',initial:'',show:v=>['B','taxi','M'].includes(v.category)},
 {key:'limited',label:ru?'Список водителей':'Driver list',initial:'yes',type:'select',options:[['yes',ru?'Ограниченный':'Limited'],['no',ru?'Без ограничений':'Unlimited']]},
 {key:'drivers',label:ru?'Возраст и стаж каждого водителя':'Each driver age and experience',initial:'',type:'textarea',show:v=>v.limited==='yes',hint:ru?'Одна строка на водителя: 35 10. Калькулятор выбирает максимальный КВС. В поле КБМ задайте применимый максимальный КБМ для списка.':'One driver per line: 35 10. The highest KVS is used. Enter the applicable highest driver KBM separately.'},
 {key:'months',label:ru?'Месяцев сезонного использования в годовом договоре':'Months of seasonal use in an annual policy',initial:'12',type:'select',options:Array.from({length:10},(_,i)=>[String(i+3),String(i+3)])},
 ];
 return <VerifiedTool path="/osago" title={ru?'Калькулятор ОСАГО: тарифы и КТ':'OSAGO Tariff and Territory Calculator'} description={ru?'КТ по региону и населённому пункту, тарифные коридоры и расчёт коэффициентов годового ОСАГО по Указанию №7204-У в редакции №7349-У.':'Check the tariff-factor product for a Russian annual policy under Bank of Russia Directive 7204-U.'} fields={fields} compute={v=>{
 const drivers=v.limited==='yes'?v.drivers.trim().split('\n').map(line=>{const parts=line.trim().split(/\s+/);if(parts.length!==2)throw new Error('Возраст и стаж: по два числа в строке / Two numbers per driver line');return {age:numeric(parts[0],16,120),experience:numeric(parts[1],0,104)}}):[];
 const territory=territorialCoefficient(v.region,v.locality,v.category==='tractor');
 const [minimum,maximum]=baseCorridor(v.category,v.legal==='yes');
 const base=v.pricing==='exact'?numeric(v.base,minimum,maximum):minimum;
 const params={base,territory,kbm:numeric(v.kbm),hp:['B','taxi','M'].includes(v.category)?numeric(v.hp,0.01,10000):1,category:v.category==='taxi'?'B':v.category,legal:v.legal==='yes',limited:v.limited==='yes',months:numeric(v.months,3,12),drivers};
 const result=osago(params);
 return [
 ...(v.pricing==='exact'?[{key:'total',label:ru?'Произведение по тарифу страховщика':'Product using insurer tariff',value:result.total,unit:'₽'}]:[
 {key:'min',label:ru?'Произведение при минимальном ТБ':'Product at minimum base tariff',value:result.total,unit:'₽'},
 {key:'max',label:ru?'Произведение при максимальном ТБ':'Product at maximum base tariff',value:osago({...params,base:maximum}).total,unit:'₽'}]),
 {key:'baseMin',label:ru?'Минимальный ТБ категории':'Category minimum base tariff',value:minimum,unit:'₽'},
 {key:'baseMax',label:ru?'Максимальный ТБ категории':'Category maximum base tariff',value:maximum,unit:'₽'},
 {key:'kt',label:'КТ',value:territory},{key:'kvs',label:'КВС',value:result.kvs,digits:3},{key:'ko',label:'КО',value:result.ko},{key:'km',label:'КМ',value:result.km},{key:'ks',label:'КС',value:result.ks}];

 }} notes={ru?[
 'Расчёт: ТБ × КТ × КБМ × КВС × КО × КМ × КС. Для грузовых, автобусов и остальных категорий без КМ этот множитель равен 1. Для мотоциклов действует отдельная таблица КМ и КВС. Без ограничений КВС = 1, КО = 3,16 для физлиц и 1,97 для юрлиц. При ограниченном списке КО = 1, выбирается максимальный КВС водителей.',
 'Сезонный коэффициент: 3 месяца — 0,5; 4 — 0,6; 5 — 0,65; 6 — 0,7; 7 — 0,8; 8 — 0,9; 9 — 0,95; 10 и более — 1. Это не краткосрочный полис и не расчёт для иностранной регистрации.',
 'Результат проверяет тарифное произведение по введённым параметрам, а не заменяет оферту страховщика. Окончательная премия зависит от корректного тарифа, сведений НСИС, применимых законодательных ограничений и условий договора. КТ не назначается одинаковым для всего региона. Для прицепов, транзитных и иностранных ТС требуется отдельный режим. Диапазон показывает произведения при нормативных границах ТБ, а не предложения страховых компаний; индивидуальный ТБ и КБМ из НСИС автоматически не запрашиваются. Ограничения максимальной страховой премии здесь не применяются.'
 ]:['The annual-policy factor product is TB × KT × KBM × KVS × KO × KM × KS. Trucks and buses do not use KM. Motorcycles have separate KVS and KM tables. Unlimited policies use KVS = 1 and KO = 3.16 for individuals or 1.97 for companies.','Seasonal coefficients differ from short-term policy coefficients. This is a check of entered tariff factors, not an insurer quotation. Correct base tariff, locality, insurance records, statutory limits and policy conditions must be established separately.']} sources={[[ru?'Банк России: поправка №7349-У':'Bank of Russia amendment 7349-U','https://www.cbr.ru/Queries/XsltBlock/File/131643/-1/2608'],[ru?'Банк России: Указание №7204-У':'Bank of Russia Directive 7204-U','https://www.cbr.ru/Queries/XsltBlock/File/105012/-1/2585'],[ru?'Банк России: вопросы ОСАГО':'Bank of Russia OSAGO FAQ','https://cbr.ru/faq/insh/osago/']]} />;
}
