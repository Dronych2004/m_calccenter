import { OSAGO_TERRITORIES } from '../data/osagoTerritories';
import { UTILIZATION_2026 } from '../data/utilization2026';
import { dateValue } from './input';
import { vehicleAgeBand } from './regulated';

export const OSAGO_CATEGORIES = [
 ['B','Легковой B/BE','Passenger B/BE'], ['taxi','Такси B/BE','Taxi B/BE'],
 ['M','Мотоцикл A/M/A1/B1','Motorcycle A/M/A1/B1'],
 ['C','Грузовой до 16 т включительно','Truck up to 16 t'], ['heavy','Грузовой свыше 16 т','Truck over 16 t'],
 ['D1','Автобус D1/D1E','Bus D1/D1E'], ['D','Автобус D/DE, кроме D1/D1E','Bus D/DE excluding D1/D1E'],
 ['regular','Автобус на регулярных перевозках','Regular-service bus'], ['Tb','Троллейбус','Trolleybus'],
 ['Tm','Трамвай','Tram'], ['tractor','Трактор, самоходная машина','Tractor / self-propelled machine'],
] as const;
export function baseCorridor(category:string,legal:boolean):[number,number] {
 if(category==='B')return legal?[724,6580]:[1399,8665];
 const ranges:Record<string,[number,number]>={taxi:[1267,18119],M:[155,4260],C:[791,13709],heavy:[1489,17201],D1:[940,7846],D:[1175,9805],regular:[2295,11732],Tb:[1254,6411],Tm:[783,3999],tractor:[383,3678]};
 if(!ranges[category])throw new Error('Выберите категорию ТС / Select vehicle category');
 return ranges[category];
}
export function territorialCoefficient(region:string,locality:string,tractor=false){
 const row=OSAGO_TERRITORIES.find(row=>row.region===region&&row.id===locality);
 if(!row)throw new Error('Выберите регион и населённый пункт / Select region and locality');
 return tractor?row.tractorKt:row.kt;
}
export function m1Utilization(input:{engine:string;personal:boolean;eligible:boolean;cc:number;power:number;unit:string;manufacture:string;assessed:string}){
 const {engine,personal,eligible,cc,power,unit,manufacture,assessed}=input;
 const date=dateValue(assessed);
 if(new Date(date).getUTCFullYear()!==2026)throw new Error('Автоматическая таблица действует для расчёта за 2026 год / Automatic table supports assessments in 2026');
 if(!['ice','electric'].includes(engine)||!['hp','kw'].includes(unit)||!Number.isFinite(power)||power<=0||power>10000||!Number.isFinite(cc)||cc<0||cc>20000||(engine==='ice'&&cc===0))throw new Error('Проверьте тип двигателя, объём и мощность / Check engine type, displacement and power');
 if(personal&&!eligible)throw new Error('Подтвердите условия личного ввоза или выберите общий тариф / Confirm personal-import conditions or select general tariff');
 const age=vehicleAgeBand(manufacture,assessed);
 // Official bands use two decimal places in kW; 1 metric HP = 0.735499 kW.
 const kw=Math.round(power*(unit==='hp'?0.735499:1)*100)/100;
 const row=UTILIZATION_2026.find(row=>row.engine===engine&&row.personal===personal&&(engine==='electric'||(cc>row.ccMin&&(row.ccMax===null||cc<=row.ccMax)))&&(row.kwMax===null||kw<=row.kwMax));
 if(!row)throw new Error('Подходящая строка тарифа не найдена / Applicable tariff row not found');
 const coefficient=age==='new'?row.new:row.old;
 return {base:20000,coefficient,kw,total:Math.round(20000*coefficient*100)/100,row:row.row};
}
