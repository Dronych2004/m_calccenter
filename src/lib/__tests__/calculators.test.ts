import { describe, expect, it } from 'vitest';
import { commercialCustoms, penalty, personalCustoms, utilizationFee, vacation, vehicleAgeBand } from '../regulated';
import { driverCoefficient, osago, powerCoefficient } from '../osago';
import { dateDifference, numberValue } from '../input';
import { calculateLoan } from '../../hooks/useLoanCalculator';
import { safeEval } from '../safeEval';
import { securePassword, PASSWORD_GROUPS } from '../password';
import { regionCodes } from '../../data/regionCodes';

describe('Таможня и утильсбор', () => {
 it('новое авто: максимум 54% и 2,5 €/см³', () => {expect(personalCustoms(8000,1000,'new',100).dutyRUB).toBe(432000);expect(personalCustoms(1000,2000,'new',100).dutyRUB).toBe(500000)});
 it.each([[8500,4590],[8500.01,4080.0048],[16700,8016],[16700.01,8016.0048],[42300,20304],[84500,40560],[169000,81120]])('граница цены %s', (price,expected)=>expect(personalCustoms(price,1,'new',100).dutyRUB).toBeCloseTo(expected*100,0));
 it.each([[1000,1500,3000],[1500,2550,4800],[1800,4500,6300],[2300,6210,11040],[3000,9000,15000],[3001,10803.6,17105.7]])('объём %s: разные возрастные ставки', (cc,middle,old)=>{expect(personalCustoms(10000,cc,'middle',1).dutyEUR).toBe(middle);expect(personalCustoms(10000,cc,'old',1).dutyEUR).toBe(old)});
 it('НДС коммерческого ввоза включает акциз',()=>expect(commercialCustoms(1000000,100000,50000)).toEqual({vat:253000,total:403000}));
 it('возраст не округляется по 365,25 дня',()=>{expect(vehicleAgeBand('2023-01-01','2026-01-01')).toBe('new');expect(vehicleAgeBand('2023-01-01','2026-01-02')).toBe('middle');expect(vehicleAgeBand('2021-01-01','2026-01-02')).toBe('old')});
 it('отклоняет будущую дату выпуска',()=>expect(()=>vehicleAgeBand('2027-01-01','2026-01-01')).toThrow());
 it('личная льгота 3400/5200',()=>{expect(utilizationFee('personal',20000,1,3000,160,'new',true)).toBe(3400);expect(utilizationFee('personal',20000,1,3000,160,'old',true)).toBe(5200)});
 it.each([[3001,160,true],[3000,160.01,true],[3000,160,false]])('не подставляет льготу при %s/%s/%s',(cc,hp,eligible)=>expect(()=>utilizationFee('personal',20000,1,cc,hp,'new',eligible)).toThrow());
 it('официальный коэффициент без вымышленного 1,42',()=>expect(utilizationFee('manual',20000,40.04,0,0,'new',false)).toBe(800800));
});

describe('Пени и отпуск',()=>{
 it.each([[30,300],[31,320],[90,1500],[91,1510],[100,1600]])('организация: %s дней',(days,expected)=>expect(penalty(100000,days,3,'tax',true).penalty).toBe(expected));
 it('физлицо всегда 1/300',()=>expect(penalty(100000,100,3,'tax',false).penalty).toBe(1000));
 it('зарплата: со следующего дня, 1/150',()=>expect(penalty(100000,1,3,'salary',false).penalty).toBe(20));
 it.each([[30,0],[31,10],[90,600],[91,623.08]])('ЖКХ: %s дней',(days,expected)=>expect(penalty(100000,days,3,'utilities',false).penalty).toBe(expected));
 it('нулевая ставка не превращается в 21%',()=>expect(penalty(100000,100,0,'tax',true).penalty).toBe(0));
 it('11 месяцев дают полную компенсацию',()=>{const r=vacation('2026-01-01','2026-11-30',28,0,1000,'',false);expect(r.earned).toBe(28);expect(r.compensation).toBe(28000)});
 it('месячный отпуск не округляется вниз до 2 дней',()=>{const r=vacation('2026-01-01','2026-01-31',28,0,1000,'',false);expect(r.earned).toBeCloseTo(28/12);expect(r.compensation).toBe(2333.33)});
 it('14 дней не месяц, 15 — месяц',()=>{expect(vacation('2026-01-01','2026-01-14',28,0,1000,'',false).months).toBe(0);expect(vacation('2026-01-01','2026-01-15',28,0,1000,'',false).months).toBe(1)});
 it('пересекающиеся исключения не удваиваются',()=>expect(vacation('2026-01-01','2026-12-31',28,0,1000,'2026-02-01 2026-02-10\n2026-02-05 2026-02-15',false).excluded).toBe(15));
 it('дни авансом не дают отрицательную компенсацию',()=>{const r=vacation('2026-01-01','2026-01-31',28,28,1000,'',false);expect(r.compensation).toBe(0);expect(r.overused).toBeGreaterThan(25)});
});

describe('ОСАГО: официальные коэффициенты',()=>{
 it.each([[50,0.6],[50.01,1],[70,1],[70.01,1.1],[100,1.1],[120,1.2],[150,1.4],[151,1.6]])('КМ %s',(hp,expected)=>expect(powerCoefficient(hp)).toBe(expected));
 it('КВС выбирается по полной таблице',()=>{expect(driverCoefficient(18,0)).toBe(2.27);expect(driverCoefficient(35,10)).toBe(0.94);expect(driverCoefficient(60,20)).toBe(0.83);expect(driverCoefficient(35,10,true)).toBe(0.9)});
 const base={base:5000,territory:1.8,kbm:1,hp:100,category:'B',legal:false,limited:true,months:12,drivers:[{age:35,experience:10}]};
 it('ограниченный список использует стаж водителя',()=>expect(osago(base).total).toBe(9306));
 it('выбирает худший КВС',()=>expect(osago({...base,drivers:[...base.drivers,{age:18,experience:0}]}).kvs).toBe(2.27));
 it('без ограничений КО=3,16 и КВС=1',()=>{const r=osago({...base,limited:false,drivers:[]});expect(r.ko).toBe(3.16);expect(r.kvs).toBe(1);expect(r.total).toBe(31284)});
 it('для грузового мощность не влияет',()=>expect(osago({...base,category:'C',hp:500}).km).toBe(1));
 it.each([[3,0.5],[4,0.6],[5,0.65],[6,0.7],[7,0.8],[8,0.9],[9,0.95],[10,1],[11,1],[12,1]])('КС %s месяцев',(months,expected)=>expect(osago({...base,months}).ks).toBe(expected));
 it('отклоняет невозможный стаж',()=>expect(()=>driverCoefficient(18,20)).toThrow());
});

describe('Кредиты: платежи и согласованность графика',()=>{
 const base={loanAmount:'120000',interestRate:'0',loanTerm:'1',paymentType:'annuity' as const};
 it('нулевая ставка: 10000 ежемесячно без переплаты',()=>{const r=calculateLoan(base)!;expect(r.monthlyAnnuity).toBe(10000);expect(r.totalAnnuity).toBe(120000);expect(r.monthSchedule).toHaveLength(12);expect(r.monthSchedule.at(-1)!.remaining).toBeCloseTo(0)});
 it.each(['annuity','differentiated'] as const)('график соответствует типу %s',paymentType=>{const r=calculateLoan({...base,interestRate:'12',paymentType})!;expect(r.monthSchedule.reduce((sum,row)=>sum+row.principal,0)).toBeCloseTo(r.S);expect(r.monthSchedule.reduce((sum,row)=>sum+row.payment,0)).toBeCloseTo(paymentType==='annuity'?r.totalAnnuity:r.totalDiff);if(paymentType==='annuity')expect(r.monthSchedule[0].payment).toBeCloseTo(r.monthSchedule[10].payment);else expect(r.monthSchedule[0].payment).toBeGreaterThan(r.monthSchedule[10].payment)});
 it('первый взнос уменьшает основной долг',()=>expect(calculateLoan({...base,downPayment:20000})!.S).toBe(100000));
 it.each([{interestRate:'-1'},{loanAmount:'12oops'},{downPayment:120001},{loanTerm:'1000000'},{interestRate:'Infinity'}])('плохие параметры %o',patch=>expect(calculateLoan({...base,...patch})).toBeNull());
});

describe('Инженерный и обычный калькуляторы',()=>{
 it.each([['pow(2,3)',8],['2**3**2',512],['-2**2',-4],['2**-3',0.125],['2*3!',12],['(2+3)!',120],['ln(e)',1],['log(100)',2],['1e-5*100000',1],['-(2+3)',-5]])('%s => %s',(expression,result)=>expect(safeEval(expression)).toBeCloseTo(result));
 it.each([['sin(30+60)',1],['cos(60)',0.5],['asin(0.5)',30],['sin(cos(0)*90)',1]])('градусы, вложенные выражения %s',(expression,result)=>expect(safeEval(expression,true)).toBeCloseTo(result));
 it.each(['1.2.3','3.5!','-3!+sqrt(-1)','10+','pow(2)','1%0','1e9999'])('отклоняет %s',expression=>expect(()=>safeEval(expression)).toThrow());
});

describe('Даты, числовой ввод, справочник и пароли',()=>{
 it('даты симметричны включая будни/выходные',()=>expect(dateDifference('2026-11-23','2026-11-21')).toEqual(dateDifference('2026-11-21','2026-11-23')));
 it('суббота–понедельник: два выходных, нет будних',()=>expect(dateDifference('2026-11-21','2026-11-23')).toMatchObject({calendarDays:2,weekdays:0,weekendDays:2}));
 it('високосный день',()=>expect(dateDifference('2024-02-28','2024-03-01')!.calendarDays).toBe(2));
 it('не принимает несуществующую дату',()=>expect(dateDifference('2026-02-30','2026-03-01')).toBeNull());
 it.each(['NaN','Infinity','12.3.4','10oops'])('строгий ввод %s',raw=>expect(Number.isNaN(numberValue(raw))).toBe(true));
 it('ввод с пробелом и запятой',()=>expect(numberValue('1 234,56')).toBe(1234.56));
 it.each([['83','Ненецкий'],['87','Чукотский'],['89','Ямало'],['96','Свердловская'],['777','Москва']])('код %s',(code,name)=>expect(regionCodes.find(row=>row.code===code)?.region).toContain(name));
 it('нет повторяющихся автомобильных кодов',()=>expect(new Set(regionCodes.map(row=>row.code)).size).toBe(regionCodes.length));
 it.each([4,16,64])('пароль длиной %s содержит каждую включённую группу',length=>{for(let i=0;i<20;i++){const value=securePassword(length,{uppercase:true,lowercase:true,digits:true,symbols:true});expect(value).toHaveLength(length);for(const chars of Object.values(PASSWORD_GROUPS))expect([...value].some(char=>chars.includes(char))).toBe(true)}});
 it('только цифры',()=>expect(securePassword(16,{uppercase:false,lowercase:false,digits:true,symbols:false})).toMatch(/^\d{16}$/));
 it('без выбранных групп не генерирует скрытый fallback',()=>expect(()=>securePassword(16,{uppercase:false,lowercase:false,digits:false,symbols:false})).toThrow());
});
