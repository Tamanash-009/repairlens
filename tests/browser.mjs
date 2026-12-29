import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile,truncate,copyFile,mkdtemp,rm} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const server=spawn(process.execPath,['scripts/serve.mjs','dist'],{env:{...process.env,PORT:'4177'},stdio:['ignore','pipe','inherit']});
let browser;
try {
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',()=>reject(new Error('Server exited')));});
 browser=await chromium.launch({executablePath:process.env.BROWSER_OVERRIDE||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process']});
 const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4177');
 await page.locator('#boot.done').waitFor({state:'attached'});
 await page.evaluate(()=>navigator.serviceWorker.ready);
 assert.match(await page.locator('#title').inputValue(),/Laptop display/);
 const contrast=await page.evaluate(()=>{
  const read=s=>s.match(/[\d.]+/g).slice(0,3).map(Number);
  const luminance=rgb=>read(rgb).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;}).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
  const ratio=(a,b)=>{const [x,y]=[luminance(a),luminance(b)].sort((a,b)=>a-b);return (y+.05)/(x+.05)};
  const f=getComputedStyle(document.getElementById('title')),p=getComputedStyle(document.querySelector('#summary .primary')),h=getComputedStyle(document.getElementById('heading')),hero=getComputedStyle(document.querySelector('.hero'));
  return {fieldText:ratio(f.color,f.backgroundColor),fieldBorder:ratio(f.borderTopColor,f.backgroundColor),primaryText:ratio(p.color,p.backgroundColor),heroTitle:ratio(h.color,hero.backgroundColor)};
 });
 assert.ok(contrast.fieldText>=4.5&&contrast.primaryText>=4.5&&contrast.heroTitle>=4.5&&contrast.fieldBorder>=3,JSON.stringify(contrast));
 console.log('Contrast:',contrast);
 await mkdir('docs',{recursive:true});
 await page.screenshot({path:'docs/preview-v1.2-desktop.png'});
 await page.locator('[data-page=quotes]').click();
 assert.match(await page.locator('#comparison').innerText(),/2,800.00/);
 assert.match(await page.locator('#comparison').innerText(),/5,015.00/);
 await page.screenshot({path:'docs/preview-v1.2-comparison.png'});
 await page.locator('#addQuote').click();
 const quote=page.locator('[data-quote]').last();
 await quote.locator('[data-qfield="name"]').fill('Synthetic quote C');
 await quote.locator('[data-linefield="description"]').fill('Unverified part');
 await quote.locator('[data-linefield="amount"]').fill('1.25');
 assert.match(await page.locator('#comparison').innerText(),/1 incomplete quote/);
 await quote.locator('[data-qfield="taxMode"]').selectOption('included');
 assert.match(await quote.locator('[data-totals]').innerText(),/1.25/);
 assert.match(await page.locator('#comparison').innerText(),/Synthetic quote C/);
 await page.locator('[data-page=handoff]').click();
 await page.locator('#includeQuotes').uncheck();
 assert.doesNotMatch(await page.locator('#report').innerText(),/Budget:|Synthetic quote C/);
 const dl=page.waitForEvent('download'); await page.locator('#downloadReport').click();
 const file=await dl; const report=await readFile(await file.path(),'utf8');
 assert.match(report,/RepairLens handoff/); assert.doesNotMatch(report,/Sample shop/);
 await page.locator('[data-page=intake]').click();
 await page.locator('#photoInput').setInputFiles('icons/icon-192.png');
 await page.locator('#gallery img').first().waitFor();
 assert.match(await page.locator('#photoFeedback').innerText(),/1 photo added/);
 // Actual PNG with trailing bytes: size rejection happens before any decode attempt.
 const temp=await mkdtemp(join(tmpdir(),'repairlens-qa-'));
 try {
  const oversized=join(temp,'oversized.png'),corrupt=join(temp,'corrupt.png');
  await copyFile('icons/icon-192.png',oversized);await truncate(oversized,19*1024*1024);
  await writeFile(corrupt,'not valid PNG');
  await page.locator('#photoInput').setInputFiles(oversized);
  await page.locator('#photoFeedback').getByText(/12 MB/).waitFor();
  assert.match(await page.locator('#photoFeedback').innerText(),/No photos added.*Existing photos are unchanged/);
  assert.equal(await page.locator('#gallery img').count(),1);
  assert.match(await page.locator('#summary').innerText(),/1 local photo/);
  await page.waitForTimeout(4300);assert.match(await page.locator('#photoFeedback').innerText(),/12 MB/);
  await page.locator('#photoFeedback').scrollIntoViewIfNeeded();await page.screenshot({path:'docs/preview-v1.2-photo-feedback.png'});
  await page.locator('[data-page=quotes]').click();await page.locator('[data-page=intake]').click();assert.match(await page.locator('#photoFeedback').innerText(),/12 MB/);
  await page.locator('#photoInput').setInputFiles(corrupt);
  await page.locator('#photoFeedback').getByText(/could not read/i).waitFor();assert.equal(await page.locator('#gallery img').count(),1);
  await page.locator('#photoInput').setInputFiles(['icons/icon-192.png',corrupt]);
  await page.locator('#photoFeedback').getByText(/1 photo added.*could not read/i).waitFor();
  assert.equal(await page.locator('#gallery img').count(),2);
  await page.locator('#photoInput').setInputFiles(['icons/icon-192.png','icons/icon-512.png','icons/icon-192.png']);
  await page.locator('#photoFeedback').getByText(/up to four photos/).waitFor();
  assert.equal(await page.locator('#gallery img').count(),2);
 } finally {await rm(temp,{recursive:true,force:true});}

 await page.getByRole('checkbox',{name:'Recent liquid exposure'}).check();
 assert.match(await page.locator('#safetyMessage').innerText(),/Do not charge or power on/);
 await page.reload(); await page.locator('#boot.done').waitFor({state:'attached'});
 assert.equal(await page.locator('#gallery img').count(),2);
 assert.match(await page.locator('#safetyMessage').innerText(),/Do not charge or power on/);
 await context.setOffline(true); await page.reload(); await page.locator('#boot.done').waitFor({state:'attached'});
 assert.match(await page.locator('#title').inputValue(),/Laptop display/);
 await page.locator('#menu').click(); await page.locator('#newCase').click();
 assert.equal(await page.locator('#caseSelect option').count(),2);
 await page.locator('#title').fill('Offline saved case');
 await page.reload(); await page.locator('#boot.done').waitFor({state:'attached'});
 assert.equal(await page.locator('#title').inputValue(),'Offline saved case');
 await context.setOffline(false);
 // A different saved snapshot refuses local deletion before any write.
 const before=await page.evaluate(()=>localStorage.getItem('repairlens.v1'));
 await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('repairlens.v1'));s.cases[0].title='Synthetic other-tab edit';localStorage.setItem('repairlens.v1',JSON.stringify(s));});
 await page.locator('#menu').click();page.once('dialog',d=>d.accept());await page.locator('#deleteCase').click();
 assert.match(await page.locator('#toast').innerText(),/Saved data changed.*No case was deleted/);
 assert.match(await page.evaluate(()=>localStorage.getItem('repairlens.v1')),/Synthetic other-tab edit/);
 assert.equal(await page.locator('#caseSelect option').count(),2);
 await page.evaluate(raw=>localStorage.setItem('repairlens.v1',raw),before);
 // Cancel deletion leaves both synthetic cases intact.
 await page.locator('#menu').click();page.once('dialog',d=>d.dismiss());await page.locator('#deleteCase').click();
 assert.equal(await page.locator('#caseSelect option').count(),2);
 assert.equal(await page.locator('#title').inputValue(),'Offline saved case');
 await page.locator('#menu').click();page.once('dialog',d=>d.accept());await page.locator('#deleteCase').click();
 assert.equal(await page.locator('#caseSelect option').count(),1);
 assert.match(await page.locator('#title').inputValue(),/Laptop display/);
 assert.equal(await page.locator('#gallery img').count(),2);
 await page.reload();await page.locator('#boot.done').waitFor({state:'attached'});assert.equal(await page.locator('#gallery img').count(),2);
 // Confirm currency change never converts numeric amounts.
 const original=await page.locator('#currency').inputValue();page.once('dialog',d=>d.dismiss());
 await page.locator('#currency').selectOption('USD');assert.equal(await page.locator('#currency').inputValue(),original);
 page.once('dialog',d=>d.accept());await page.locator('#currency').selectOption('USD');
 await page.locator('[data-page=quotes]').click();assert.match(await page.locator('#comparison').innerText(),/2,800.00/);
 await page.locator('[data-page=intake]').click();
 await page.locator('#caseSelect').selectOption({index:0});
 for(const width of [360,390,768]){
  await page.setViewportSize({width,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'No horizontal overflow '+width);
  await page.locator('#menu').click(); await page.locator('#overview').click(); await page.locator('#infoDialog').waitFor({state:'visible'});await page.locator('#closeInfo').click();
 }
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'docs/preview-v1.2-mobile.png'});
 assert.deepEqual(errors,[]);
 console.log('PASS: demo totals, incomplete quote handling, quote comparison, handoff privacy, file download, photo input, red flag, persistence, offline reload, new case preservation, responsive 360/390/768, menu, persistent per-file size/corrupt/cap feedback, mixed batch, cancel and confirm local case removal, unaffected photos across reload, currency cancel/confirm, no browser page errors');
} finally {await browser?.close();server.kill();}
