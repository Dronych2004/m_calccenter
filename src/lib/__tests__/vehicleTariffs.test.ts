import { describe,expect,it } from 'vitest';
import { baseCorridor,m1Utilization,territorialCoefficient } from '../vehicleTariffs';
import { OSAGO_TERRITORIES } from '../../data/osagoTerritories';
import { UTILIZATION_2026 } from '../../data/utilization2026';

describe('Официальные тарифы ОСАГО, включая 7349-У',()=>{
 it('полнота справочника и исключённая строка Кстово',()=>{
  expect(new Set(OSAGO_TERRITORIES.map(r=>r.region)).size).toBe(90);
  expect(OSAGO_TERRITORIES).toHaveLength(269);
  expect(new Set(OSAGO_TERRITORIES.map(r=>r.id)).size).toBe(269);
  expect(OSAGO_TERRITORIES.some(r=>r.id==='58.3')).toBe(false);
 });
 it.each([['82','82',1.8,1.16],['83','83',1.64,1],['56','56',1.56,1],['60','60.1',1.86,1.26],['60','60.2',1.74,1.26],['60','60.3',1.5,1.26],['60','60.4',2.34,1.5],['60','60.5',1.5,1.14],['58','58.4',1.56,1]])('КТ %s / %s',(region,locality,normal,tractor)=>{
  expect(territorialCoefficient(region,locality)).toBe(normal);expect(territorialCoefficient(region,locality,true)).toBe(tractor);
 });
 it('город от другого региона и удалённая строка не принимаются',()=>{expect(()=>territorialCoefficient('82','60.4')).toThrow();expect(()=>territorialCoefficient('58','58.3')).toThrow()});
 it.each([['B',false,1399,8665],['B',true,724,6580],['taxi',false,1267,18119],['M',false,155,4260],['C',false,791,13709],['heavy',false,1489,17201],['D1',false,940,7846],['D',false,1175,9805],['regular',false,2295,11732],['Tb',false,1254,6411],['Tm',false,783,3999],['tractor',false,383,3678]] as const)('коридор %s, юрлицо %s',(category,legal,min,max)=>expect(baseCorridor(category,legal)).toEqual([min,max]));
});
const standard={engine:'ice',personal:true,eligible:true,cc:2000,power:160,unit:'hp',manufacture:'2023-06-15',assessed:'2026-06-15'};
describe('ФТС: M1, графы 2026 года, база 20 000 ₽',()=>{
 it('192 строки для 12 сочетаний двигателя / объёма / условий',()=>{
  expect(UTILIZATION_2026).toHaveLength(192);
  expect(new Set(UTILIZATION_2026.map(r=>r.row)).size).toBe(192);
  expect(UTILIZATION_2026.every(r=>r.new>0&&r.old>0)).toBe(true);
 });
 it('ровно 3 года — 3400, следующий день — 5200',()=>{
  expect(m1Utilization(standard).total).toBe(3400);
  expect(m1Utilization({...standard,assessed:'2026-06-16'}).total).toBe(5200);
 });
 it('160 л.с. — 117,68 кВт; 161 л.с. уже другой тариф',()=>{
  expect(m1Utilization(standard).kw).toBe(117.68);
  expect(m1Utilization({...standard,power:161}).total).toBe(900000);
 });
 it.each([
  [1000,117.68,true,0.17],[1000,117.69,true,15.36],
  [1001,117.69,true,45],[2000,117.69,true,45],[2001,117.69,true,115.34],
  [3000,117.68,true,0.17],[3001,117.68,true,129.2],[3500,117.68,true,129.2],[3501,117.68,true,164.53],
  [1000,117.68,false,14.88],[1000,117.69,false,15.36],
 ] as const)('объём %i, кВт %f, личный %s',(cc,power,personal,coefficient)=>{
  expect(m1Utilization({...standard,cc,power,personal,unit:'kw'}).coefficient).toBe(coefficient);
 });
 it('личный и общий тарифы для мощного ДВС отличаются: 28,44 и 28,43',()=>{
  const p={...standard,cc:1000,power:130,unit:'kw',manufacture:'2020-01-01'};
  expect(m1Utilization(p).coefficient).toBe(28.44);
  expect(m1Utilization({...p,personal:false}).coefficient).toBe(28.43);
 });
 it('электромобиль: 58,84 кВт и 58,85 кВт — разные ступени',()=>{
  const p={...standard,engine:'electric',cc:0,unit:'kw',power:58.84};
  expect(m1Utilization(p).total).toBe(3400);
  expect(m1Utilization({...p,power:58.85}).total).toBe(991200);
  expect(m1Utilization({...p,personal:false}).total).toBe(800800);
  expect(m1Utilization({...p,personal:false,manufacture:'2020-01-01'}).total).toBe(1408800);
 });
 it('нет подстановки тарифа при неподтверждённых условиях и вне 2026 года',()=>{
  expect(()=>m1Utilization({...standard,eligible:false})).toThrow();
  expect(()=>m1Utilization({...standard,assessed:'2027-01-01'})).toThrow();
  expect(()=>m1Utilization({...standard,manufacture:'2026-12-01'})).toThrow();
  expect(()=>m1Utilization({...standard,cc:0})).toThrow();
 });
});
