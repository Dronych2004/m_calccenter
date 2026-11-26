// @vitest-environment jsdom
import { createElement, type ComponentType } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import Discount from '../../calculators/DiscountCalculator';
import Fuel from '../../calculators/FuelCalculator';
import Interest from '../../calculators/InterestCalculator';
import BMI from '../../calculators/BMICalculator';
import Wallpaper from '../../calculators/WallpaperCalculator';
import Converter from '../../calculators/UnitConverter';
import RegionCodes from '../../calculators/RegionCodes';
import CountryCodes from '../../calculators/CountryCodes';
import OSAGO from '../../calculators/OSAGOCalculator';
import UtilFee from '../../calculators/UtilFeeCalculator';
afterEach(cleanup);
function setup(Component:ComponentType){const result=render(createElement(MemoryRouter,null,createElement(HelmetProvider,null,createElement(Component))));const inputs=()=>Array.from(result.container.querySelectorAll('input:not([type=checkbox]):not([type=range])'));return {...result,fill:(values:string[])=>values.forEach((value,index)=>fireEvent.change(inputs()[index],{target:{value}})), calculate:()=>fireEvent.click(screen.getByRole('button',{name:/рассчитать/i})),text:()=>result.container.textContent!.replace(/\s+/g,' ')};}
describe('Реальные формы: контрольные результаты',()=>{
 it('ОСАГО: смена региона очищает город и прежний результат',()=>{
  const x=setup(OSAGO);
  const set=(key:string,value:string)=>fireEvent.change(x.container.querySelector(`[data-field="${key}"]`)!,{target:{value}});
  set('region','82');set('locality','82');set('kbm','1');set('hp','100');set('drivers','35 10');x.calculate();
  expect(screen.getByTestId('tool-kt').textContent).toBe('1,80');
  expect(screen.getByTestId('tool-min').textContent?.replace(/\s/g,'')).toBe('2603,82₽');
  set('region','60');expect((x.container.querySelector('[data-field="locality"]') as HTMLSelectElement).value).toBe('');
  expect(screen.queryByTestId('tool-min')).toBeNull();expect(screen.getByRole('alert')).toBeTruthy();
  set('locality','60.4');expect(screen.getByTestId('tool-kt').textContent).toBe('2,34');
 });
 it('утильсбор: льгота требует подтверждения, мощный M1 выбирает иной тариф',()=>{
  const x=setup(UtilFee);
  const set=(key:string,value:string)=>fireEvent.change(x.container.querySelector(`[data-field="${key}"]`)!,{target:{value}});
  set('purpose','personal');set('manufacture','2025-01-01');set('imported','2026-01-01');set('cc','2000');set('hp','150');x.calculate();
  expect(screen.getByRole('alert')).toBeTruthy();expect(screen.queryByTestId('tool-fee')).toBeNull();
  set('eligible','yes');expect(screen.getByTestId('tool-fee').textContent?.replace(/\s/g,'')).toBe('3400,00₽');
  set('hp','161');expect(screen.getByTestId('tool-fee').textContent?.replace(/\s/g,'')).toBe('900000,00₽');
 });
 it('последовательные скидки 10% и 20% дают 28%, не 30%',()=>{const x=setup(Discount);x.fill(['1000','10','20']);x.calculate();expect(x.text()).toContain('720,00');expect(x.text()).toContain('28.0%');x.fill(['1000','10','101']);expect(x.text()).not.toContain('720,00')});
 it('топливо: 256 км × 7,5 / 100 = 19,2 л',()=>{const x=setup(Fuel);x.fill(['256','7,5','64']);x.calculate();expect(x.text()).toContain('19,2');expect(x.text()).toContain('1 229')});
 it('простые и сложные проценты, затем нулевая ставка',()=>{const x=setup(Interest);x.fill(['100000','12','12']);x.calculate();expect(x.text()).toContain('112 000');expect(x.text()).toContain('112 683');x.fill(['100000','0','12']);expect(x.text()).toContain('100 000');expect(x.text()).not.toContain('112 683')});
 it('ИМТ и набор веса: калории выше поддержания',()=>{const x=setup(BMI);x.fill(['180','80','90','30']);x.calculate();expect(x.text()).toContain('24.7');expect(x.text()).toContain('2 636');expect(x.text()).toContain('+500')});
 it('ИМТ не применяет взрослую шкалу к ребёнку',()=>{const x=setup(BMI);x.fill(['150','40','','12']);x.calculate();expect(x.text()).not.toContain('Ваш ИМТ');expect(screen.getByRole('alert')).toBeTruthy()});
 it('обои: целые полосы увеличивают расчёт до 12 рулонов',()=>{const x=setup(Wallpaper);x.fill(['4','5','2.7','0','0','0','0','0','0.53','10.05']);x.calculate();expect(x.text()).toContain('12 шт.');expect(x.text()).toContain('36');x.fill(['4','5','11','0','0','0','0','0','0.53','10.05']);x.calculate();expect(screen.getByRole('alert')).toBeTruthy()});
 it('конвертер: 1 метр = 3,2808 фута, затем обмен единиц',()=>{const x=setup(Converter);expect(x.text()).toContain('3.2808');const button=screen.getByTitle('Поменять местами');fireEvent.click(button);expect(x.text()).toContain('0.3048')});
 it('справочник регионов: поиск 83 не выдаёт Ямал',()=>{const x=setup(RegionCodes);x.fill([' 83 ']);expect(x.text()).toContain('Ненецкий автономный округ');expect(x.text()).not.toContain('Ямало-Ненецкий')});
 it('справочник стран: поиск на английском и без результатов',()=>{const x=setup(CountryCodes);x.fill(['Japan']);expect(x.text()).toContain('+81');x.fill(['zzzzzz']);expect(x.container.querySelectorAll('tbody tr')).toHaveLength(0)});
});
