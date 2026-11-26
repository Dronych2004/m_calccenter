import VerifiedTool, { type ToolField } from '../components/VerifiedTool';
import { useLanguage } from '../hooks/useLanguage';
import { numeric, vehicleAgeBand, utilizationFee } from '../lib/regulated';
import { todayLocal } from '../lib/input';

export default function UtilFeeCalculator() {
 const ru=useLanguage()==='ru';
 const fields:ToolField[]=[
 {key:'mode',label:ru?'Режим':'Mode',initial:'personal',type:'select',options:[['personal',ru?'Льготный личный ввоз — легковой ДВС':'Personal relief — passenger ICE car'],['manual',ru?'Расчёт по коэффициенту из официальной таблицы':'Calculation using the applicable official coefficient']]},
 {key:'manufacture',label:ru?'Дата выпуска':'Manufacture date',initial:'',type:'date',show:v=>v.mode==='personal'},
 {key:'imported',label:ru?'Дата ввоза':'Import date',initial:todayLocal(),type:'date',show:v=>v.mode==='personal'},
 {key:'cc',label:ru?'Рабочий объём ДВС, см³':'ICE displacement, cm³',initial:'',show:v=>v.mode==='personal'},
 {key:'hp',label:ru?'Мощность ДВС, л.с.':'ICE power, HP',initial:'',show:v=>v.mode==='personal'},
 {key:'eligible',label:ru?'Все условия льготного личного ввоза соблюдены':'All personal-import relief conditions are met',initial:'no',type:'select',options:[['no',ru?'Не подтверждено':'Not confirmed'],['yes',ru?'Да, подтверждено':'Yes, confirmed']],show:v=>v.mode==='personal',hint:ru?'Включая личное пользование, ограничения на повторный ввоз и отчуждение, а также применимые условия происхождения и оформления.':'Including personal use, repeat-import and resale restrictions and applicable origin/clearance conditions.'},
 {key:'base',label:ru?'Базовая ставка для категории ТС, ₽':'Base rate for vehicle category, RUB',initial:'',show:v=>v.mode==='manual'},
 {key:'coefficient',label:ru?'Коэффициент по действующей таблице':'Coefficient from the applicable official table',initial:'',show:v=>v.mode==='manual'},
 ];
 return <VerifiedTool path="/util-fee" title={ru?'Калькулятор утилизационного сбора':'Utilization Fee Calculator'} description={ru?'Льготный сбор для подтверждённого личного ввоза автомобиля с ДВС либо произведение официальной базовой ставки и коэффициента.':'Confirmed personal ICE-car relief or the product of an official base rate and coefficient.'} fields={fields} compute={v=>{
 const personal=v.mode==='personal';const age=personal?vehicleAgeBand(v.manufacture,v.imported):'new';
 const value=utilizationFee(v.mode,personal?20000:numeric(v.base,0.01),personal?1:numeric(v.coefficient,0.0001),personal?numeric(v.cc,1):0,personal?numeric(v.hp,0.01):0,age,v.eligible==='yes');
 return [{key:'fee',label:ru?'Утилизационный сбор':'Utilization fee',value,unit:'₽'}];
 }} notes={ru?[
 'Для льготного личного ввоза легкового автомобиля с ДВС мощностью не более 160 л.с. и объёмом не более 3 литров: 20 000 × 0,17 = 3 400 ₽ при возрасте не более трёх лет; 20 000 × 0,26 = 5 200 ₽ старше трёх лет. Само по себе физическое лицо не получает льготу автоматически — должны выполняться все предусмотренные условия.',
 'Для электромобилей, гибридов, коммерческого ввоза и остальных категорий используйте режим официального коэффициента. Коэффициент зависит от категории, объёма, мощности, возраста и даты; для разных категорий применяются разные строки таблицы. Базовую ставку и нужную строку действующего Перечня к ПП РФ №1291 необходимо определить по документам автомобиля.'
 ]:['Personal passenger ICE-car relief requires all eligibility conditions, displacement up to 3 litres and power up to 160 HP. Fees are 3,400 RUB up to three years and 5,200 RUB thereafter.','Electric vehicles, hybrids, commercial imports and other categories use an independently established base and coefficient from the applicable official table. No invented general multiplier is applied.']} sources={[[ru?'ФТС':'FCS','https://customs.gov.ru/'],[ru?'Прокуратура: условия и размеры':'Prosecutor: relief conditions','https://epp.genproc.gov.ru/ru/ptp/activity/legal-education/explain/e8298570/']]} />;
}
