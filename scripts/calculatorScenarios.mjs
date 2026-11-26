import assert from 'node:assert/strict'
/** Exercise every calculator/directory through the real built UI. */
export async function calculatorScenario(page, path, { click, fill }) {
 const text=()=>page.$eval('main',element=>element.textContent.replace(/\s+/g,' '))
 const put=async values=>{for(let i=0;i<values.length;i++){const element=(await page.$$('main input:not([type="range"]):not([type="checkbox"]):not([type="radio"])'))[i];assert(element,`Missing input ${path} #${i}`);await element.click();await page.keyboard.down('Control');await page.keyboard.press('KeyA');await page.keyboard.up('Control');await page.keyboard.type(values[i]);await page.keyboard.press('Tab')}}
 const field=async(key,value)=>fill(`[data-field="${key}"]`,value)
 const select=async(key,value)=>page.select(`[data-field="${key}"]`,value)
 const result=async(key)=>{await page.waitForSelector(`[data-testid="tool-${key}"]`);return page.$eval(`[data-testid="tool-${key}"]`,element=>Number(element.textContent.replace(/[^\d.,-]/g,'').replace(',','.')))}
 if(path==='/classic'){
  await page.keyboard.type('1.2+3.4');await page.keyboard.press('Enter');assert.equal(await page.$eval('[data-testid=calc-display]',el=>el.textContent.trim()),'4.6');
  await page.keyboard.press('Escape');await page.keyboard.type('2+*3');await page.keyboard.press('Enter');assert.equal(await page.$eval('[data-testid=calc-display]',el=>el.textContent.trim()),'6');
 }else if(path==='/engineering'){
  await page.keyboard.type('30+60');await click('sin');await page.keyboard.press('Enter');assert.equal(await page.$eval('[data-testid=calc-display]',el=>el.textContent.trim()),'1');
  await page.keyboard.press('Escape');await page.keyboard.type('4');await click('ln');await page.keyboard.press('Enter');assert(Math.abs(Number(await page.$eval('[data-testid=calc-display]',el=>el.textContent))-Math.log(4))<1e-10);
 }else if(['/mortgage','/credit','/auto-credit'].includes(path)){
  await put(path==='/auto-credit'?['120000','0','0','1']:['120000','0','1']);await click('РАССЧИТАТЬ');assert((await text()).includes('10 000'),path+' zero-interest payment');
 }else if(path==='/fuel'){
  await put(['256','7.5','64']);await click('РАССЧИТАТЬ');assert((await text()).includes('19,2'));assert((await text()).includes('1 229'));
 }else if(path==='/discount'){
  await put(['1000','10','20']);await click('РАССЧИТАТЬ');assert((await text()).includes('720,00'));
 }else if(path==='/interest'){
  await put(['100000','12','12']);await click('РАССЧИТАТЬ');assert((await text()).includes('112 683'));
 }else if(path==='/bmi'){
  await put(['180','80','90','30']);await click('РАССЧИТАТЬ');assert((await text()).includes('24.7'));assert((await text()).includes('2 636'));
 }else if(path==='/wallpaper'){
  await put(['4','5','2.7','0','0','0','0','0','0.53','10.05']);await click('РАССЧИТАТЬ');assert((await text()).includes('12 шт.'));
 }else if(path==='/days'){
  for(const [i,value] of ['2026-11-21','2026-11-23'].entries()){const inputs=await page.$$('main input[type=date]');await inputs[i].evaluate((el,value)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))},value)}
  await click('РАССЧИТАТЬ');assert.equal(await page.$eval('main p.text-5xl',el=>el.textContent.trim()),'2');
 }else if(path==='/password'){
  const button=await page.evaluate(()=>[...document.querySelectorAll('main button')].find(el=>/Сгенерировать/i.test(el.textContent))?.textContent.trim());assert(button,'Password generate button');await click(button);assert(await page.$eval('main',el=>[...el.querySelectorAll('*')].some(node=>node.children.length===0&&node.textContent.trim().length===16)));
 }else if(path==='/country-codes'){
  await put(['Japan']);assert((await text()).includes('+81'));
 }else if(path==='/region-codes'){
  await put(['83']);assert((await text()).includes('Ненецкий автономный округ'));assert(!(await text()).includes('Ямало-Ненецкий'));
 }else if(path==='/unit-converter'){
  assert((await text()).includes('3.2808'));await click('Температура');const selects=await page.$$('main select');await selects[0].select('c');await selects[1].select('f');await put(['0']);assert((await text()).includes('32.00'));
 }else if(path==='/customs'){
  await field('cost','10000');await field('eur','100');await field('cc','1500');
  // Date controls are set through native input events, independent of OS date format.
  await setDates(page,{manufacture:'2022-01-01',imported:'2026-01-01'});await click('Рассчитать');assert.equal(await result('duty'),255000);
  await select('utilMode','auto');await field('utilPower','150');await select('utilEligible','yes');await setDates(page,{utilDate:'2026-01-01'});assert.equal(await result('util'),5200);assert.equal(await result('total'),260200);
  await select('mode','commercial');await field('cost','10000');await field('duty','100000');await field('excise','50000');assert.equal(await result('vat'),253000);
 }else if(path==='/util-fee'){
  await select('purpose','personal');
  await setDates(page,{manufacture:'2025-01-01',imported:'2026-01-01'});await field('cc','2000');await field('hp','150');await select('eligible','yes');await click('Рассчитать');assert.equal(await result('fee'),3400);
  await select('eligible','no');await page.waitForSelector('[role=alert]');assert.equal(await page.$$eval('[data-testid=tool-fee]',els=>els.length),0);await select('eligible','yes');await field('hp','161');
  await select('mode','auto');await select('purpose','personal');assert.equal(await result('fee'),900000);assert.equal(await result('coefficient'),45);
  await select('engine','electric');await select('unit','kw');await field('hp','58.84');assert.equal(await result('fee'),3400);
  await field('hp','58.85');assert.equal(await result('fee'),991200);
  await select('purpose','general');await field('hp','58.84');assert.equal(await result('fee'),800800);
 }else if(path==='/penalty'){
  await select('legal','yes');await field('debt','100000');await setDates(page,{due:'2025-12-31',paid:'2026-04-10'});await field('rate','3');await click('Рассчитать');assert.equal(await result('days'),100);assert.equal(await result('penalty'),1600);
 }else if(path==='/vacation'){
  await setDates(page,{hire:'2026-01-01',end:'2026-11-30'});await field('daily','1000');await click('Рассчитать');assert.equal(await result('earned'),28);assert.equal(await result('compensation'),28000);
 }else if(path==='/osago'){
  await select('region','82');await select('locality','82');await select('kbm','1');await field('hp','100');await field('drivers','35 10');await click('Рассчитать');assert.equal(await result('min'),2603.82);assert.equal(await result('max'),16127.3);assert.equal(await result('kt'),1.8);
  await select('pricing','exact');await field('base','5000');assert.equal(await result('total'),9306);
  await select('limited','no');assert.equal(await result('total'),31284);
  await select('region','60');await page.waitForSelector('[role=alert]');assert.equal(await page.$eval('[data-field=locality]',el=>el.value),'');
  await select('locality','60.4');assert.equal(await result('kt'),2.34);
 }
}
async function setDates(page,values){for(const [key,value] of Object.entries(values))await page.$eval(`[data-field="${key}"]`,(el,value)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))},value)}
