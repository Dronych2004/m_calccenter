export const KBM_VALUES = [3.92, 2.94, 2.25, 1.76, 1.17, 1, 0.91, 0.83, 0.78, 0.74, 0.68, 0.63, 0.57, 0.52, 0.46];
const AGE_LIMITS = [21,24,29,34,39,49,59,Infinity];
const EXP_LIMITS = [1,2,3,5,7,10,15,Infinity];
const KVS = [
 [2.27,1.92,1.84,1.65,1.62], [1.88,1.72,1.71,1.13,1.10,1.09], [1.72,1.60,1.54,1.09,1.08,1.07,1.02],
 [1.56,1.50,1.48,1.05,1.04,1.01,0.97,0.95], [1.54,1.47,1.46,1,0.97,0.95,0.94,0.93],
 [1.50,1.44,1.43,0.96,0.95,0.94,0.93,0.91], [1.46,1.40,1.39,0.93,0.92,0.91,0.90,0.86], [1.43,1.36,1.35,0.91,0.90,0.89,0.88,0.83],
];
const KVS_M = [
 [2.27,2.23,2.02,1.8,1.5], [2.23,2.23,2.02,1.73,1.49,1.44], [2.01,2.01,1.81,1.57,1.35,1.29,1.17],
 [1.7,1.7,1.54,1.33,1.13,1.08,1.01,0.96], [1.51,1.51,1.37,1.19,1.01,0.96,0.9,0.89],
 [1.43,1.43,1.3,1.12,0.95,0.91,0.85,0.84], [1.39,1.39,1.26,1.08,0.92,0.87,0.82,0.81], [1.15,1.12,1.01,0.91,0.86,0.81,0.79,0.76],
];
export function driverCoefficient(age:number, experience:number, motorcycle=false):number {
 const minimum=motorcycle?16:18;
 if(!Number.isInteger(age)||!Number.isInteger(experience)||age<minimum||age>120||experience<0||experience>age-minimum) throw new Error('Проверьте возраст и стаж водителя / Check driver age and experience');
 const value=(motorcycle?KVS_M:KVS)[AGE_LIMITS.findIndex(limit=>age<=limit)][EXP_LIMITS.findIndex(limit=>experience<limit)];
 if(value===undefined)throw new Error('Невозможное сочетание возраста и стажа / Invalid age and experience');return value;
}
export function powerCoefficient(hp:number,motorcycle=false){
 if(!Number.isFinite(hp)||hp<=0||hp>10000)throw new Error('Проверьте мощность / Check engine power');
 const limits=motorcycle?[50,60,70,80,90,Infinity]:[50,70,100,120,150,Infinity];
 return (motorcycle?[1,1.11,1.22,1.36,1.5,1.66]:[0.6,1,1.1,1.2,1.4,1.6])[limits.findIndex(limit=>hp<=limit)];
}
export function osago(input:{base:number;territory:number;kbm:number;hp:number;category:string;legal:boolean;limited:boolean;months:number;drivers:{age:number;experience:number}[]}){
 const {base,territory,kbm,hp,category,legal,limited,months,drivers}=input;
 if(!Number.isFinite(base)||base<=0||base>1e6||!Number.isFinite(territory)||territory<=0||territory>10||!KBM_VALUES.includes(kbm)||!Number.isInteger(months)||months<3||months>12)throw new Error('Проверьте тариф, КТ, КБМ и период / Check base, KT, KBM and period');
 const motorcycle=category==='M';
 const kvs=limited?Math.max(...drivers.map(driver=>driverCoefficient(driver.age,driver.experience,motorcycle)))*(legal?1.8:1):1;
 if(!Number.isFinite(kvs))throw new Error('Укажите хотя бы одного водителя / Enter at least one driver');
 const ko=limited?1:legal?1.97:3.16;
 const km=category==='B'||motorcycle?powerCoefficient(hp,motorcycle):1;
 const ks=months>=10?1:({3:0.5,4:0.6,5:0.65,6:0.7,7:0.8,8:0.9,9:0.95} as Record<number,number>)[months];
 const total=Math.round(base*territory*kbm*kvs*ko*km*ks*100)/100;
 return {kvs,ko,km,ks,total};
}
