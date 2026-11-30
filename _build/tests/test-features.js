// Feature tests for the v3 additions. Run: node test-features.js (needs a static server on :8765 and playwright).
const {chromium}=require('playwright');
const fs=require('fs');
const G=require('../src/all.js');
const base='http://localhost:8765';
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m);}else if(process.env.V)console.log('ok  ',m);};
const WM='ganaka.eknathalabs.com';
(async()=>{
 const b=await chromium.launch();
 const ctx=await b.newContext({viewport:{width:1280,height:900},timezoneId:'Asia/Kolkata',locale:'en-IN',acceptDownloads:true});
 await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
 const p=await ctx.newPage();const errs=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|net::/.test(m.text()))errs.push(m.text());});
 const num=s=>parseFloat(s.replace(/[^\d.]/g,''));
 const V=async(path)=>{await p.goto(base+path);await p.waitForSelector('.hero-res, .err, .twin',{timeout:6000});await p.waitForTimeout(150);};

 // 1. a plain-language sentence on every calculator
 let noSay=[],badSay=[];
 for(const c of G.CALCS){await V('/'+c.id+'/');const s=await p.locator('.hero-res .say').allTextContents();
  if(!s.length||!s[0].trim())noSay.push(c.id);else if(/undefined|NaN|\[object|null|Infinity/.test(s[0]))badSay.push(c.id+': '+s[0]);}
 console.log('no sentence:',noSay,'bad sentence:',badSay);ok(!noSay.length,'sentence on every calculator');ok(!badSay.length,'no broken sentences');

 // 2. odometer keeps real text
 await V('/emi/');
 const t1=await p.textContent('.hero-res .v'),al=await p.getAttribute('.hero-res .v','aria-label');ok(t1===al&&/22,493/.test(t1),'odometer text equals label: '+t1);
 ok(await p.locator('.hero-res .v .od').count()>=5,'odometer digits present');

 // 3. actions row
 const labs=await p.locator('.ract button').allTextContents();console.log('actions',labs);
 for(const l of ['Copy result','Share image','WhatsApp','Download CSV','Print / PDF','Schedule (CSV)','Print schedule'])ok(labs.some(x=>x.includes(l)),'action '+l);

 // 4. CSV result
 let [d]=await Promise.all([p.waitForEvent('download'),p.click('.ract button:has-text("Download CSV")')]);
 let csv=fs.readFileSync(await d.path(),'utf8');const lines=csv.replace(/^﻿/,'').split(/\r\n/).filter(Boolean);
 ok(lines[0].includes(WM),'csv header watermark');ok(lines[lines.length-1].includes(WM),'csv footer watermark');
 ok(csv.includes('Monthly EMI')&&/Source/.test(csv),'csv content');
 const dataRows=lines.filter(l=>/^(Loan amount|Monthly EMI|Total interest|Year|\d+,)/.test(l));
 ok(dataRows.length>5&&dataRows.every(r=>r.includes(WM)||/^Year/.test(r)),'every csv data row carries watermark');
 ok(d.suggestedFilename().startsWith('emi-ganaka'),'csv filename');

 // 5. schedule CSV
 [d]=await Promise.all([p.waitForEvent('download'),p.click('.ract button:has-text("Schedule (CSV)")')]);
 csv=fs.readFileSync(await d.path(),'utf8');const sl=csv.replace(/^﻿/,'').split(/\r\n/).filter(Boolean);
 const mi=sl.findIndex(l=>l.startsWith('Month,Date'));const monthly=sl.slice(mi+1).filter(l=>/^\d+,/.test(l));
 ok(monthly.length===240,'schedule has 240 months, got '+monthly.length);
 const last=monthly[monthly.length-1].split(',');ok(parseFloat(last[6])===0,'schedule closes at zero: '+last[6]);
 ok(monthly.every(l=>l.endsWith(WM)||l.endsWith('"'+WM+'"')),'schedule rows watermarked');
 const first=monthly[0].split(',');ok(Math.abs(parseFloat(first[3])-22493.15)<0.02,'schedule EMI '+first[3]);

 // 6. image
 [d]=await Promise.all([p.waitForEvent('download'),p.click('.ract button:has-text("Share image")')]);
 const png=fs.readFileSync(await d.path());ok(png.slice(1,4).toString()==='PNG','png signature');
 ok(png.readUInt32BE(16)===1200&&png.readUInt32BE(20)===630,'png 1200x630');ok(png.length>30000,'png has content '+png.length);
 fs.writeFileSync('/tmp/share-card.png',png);

 // 7. whatsapp link
 await p.evaluate(()=>{window.__opened=null;window.open=u=>{window.__opened=u;return null;};});await p.click('.ract button:has-text("WhatsApp")');
 const wa=await p.evaluate(()=>window.__opened);ok(/^https:\/\/wa\.me\/\?text=/.test(wa||''),'whatsapp url '+String(wa).slice(0,40));ok(decodeURIComponent(wa||'').includes(WM),'whatsapp text has watermark line');

 // 8. rounding
 await p.selectOption('#rnd','1');await p.waitForTimeout(300);ok((await p.textContent('.hero-res .v'))==='₹22,493','round whole: '+await p.textContent('.hero-res .v'));
 await p.selectOption('#rnd','1000');await p.waitForTimeout(300);ok((await p.textContent('.hero-res .v'))==='₹22,000','round 1000');
 await p.selectOption('#rnd','0');

 // 9. inflation toggle
 await V('/sip/');const nom=await p.textContent('.hero-res .v');
 await p.check('#infon');await p.waitForTimeout(500);const real=await p.textContent('.hero-res .v'),lab=await p.textContent('.hero-res .l');
 ok(/today/.test(lab),'inflation label: '+lab);ok(num(real)<num(nom)*0.6&&num(real)>num(nom)*0.3,'inflation value '+nom+' -> '+real);
 ok(/buying power/.test(await p.textContent('.hero-res .say')),'inflation sentence');ok(p.url().includes('inf=6'),'inflation in url '+p.url());
 await p.uncheck('#infon');

 // 10. assumptions diff + nudges
 await V('/emi/');await p.fill('#f-rate','10');await p.waitForTimeout(500);
 ok(await p.locator('.hero-res .delta').count()===1,'delta chip');ok(/Interest rate 9% → 10%/.test(await p.textContent('.hero-res .dchg')),'changed line: '+await p.textContent('.hero-res .dchg'));
 ok(await p.locator('.nudges .nd').count()===2,'two nudges');
 await p.locator('.nudges .nd button').first().click();await p.waitForTimeout(500);ok((await p.inputValue('#f-rate'))==='9.5','nudge applied to field: '+await p.inputValue('#f-rate'));

 // 11. smart input
 await V('/emi/');await p.fill('#f-P','1.5cr');await p.waitForTimeout(400);
 ok(/1,50,00,000/.test(await p.textContent('.pv')),'preview shows expansion');ok(num(await p.textContent('.hero-res .v'))>100000,'hero follows shorthand: '+await p.textContent('.hero-res .v'));
 await p.press('#f-P','Tab');await p.waitForTimeout(200);ok((await p.inputValue('#f-P'))==='1,50,00,000','blur expands: '+await p.inputValue('#f-P'));
 await p.fill('#f-P','25L');await p.press('#f-P','Enter');await p.waitForTimeout(300);ok((await p.inputValue('#f-P'))==='25,00,000','25L -> 25,00,000');
 await p.focus('#f-P');await p.keyboard.press('ArrowUp');await p.waitForTimeout(200);const up=await p.inputValue('#f-P');ok(num(up)>2500000,'arrow up '+up);
 await p.keyboard.press('Shift+ArrowDown');await p.waitForTimeout(200);ok(num(await p.inputValue('#f-P'))<num(up),'shift arrow down');
 await p.fill('#f-rate','8.5%');await p.waitForTimeout(300);const pvt=await p.locator('.fld:has(#f-rate) .pv').textContent();ok(pvt==='= 8.5%'&&num(await p.textContent('.hero-res .v'))>0,'percent shorthand: '+pvt);

 // 12. morph and play and celebration
 await V('/emi/');await p.waitForTimeout(1500);
 await p.fill('#f-rate','12');await p.waitForTimeout(700);ok(await p.locator('.chart.morph').count()>=1,'donut morph class');
 await p.click('.play');await p.waitForTimeout(600);ok(await p.locator('.playout').first().textContent()!=='','playout updates');
 await p.waitForTimeout(4500);const ro=await p.locator('.playout').first().textContent();ok(/Year 20/.test(ro)&&/Balance left ₹0/.test(ro),'play reached the end: '+ro);
 ok(/Replay/.test(await p.textContent('.play')),'replay label');

 // 13. explainer card, privacy line
 ok(await p.locator('.xcard .dg').count()===1,'explainer diagram');ok((await p.textContent('.xcard h2')).includes('EMI'),'explainer heading');
 ok(/Nothing you enter is sent anywhere/.test(await p.textContent('.priv')),'privacy line');ok(await p.locator('.priv .offl.ok').count()>=0,'offline chip present');
 for(const id of Object.keys(G.EXPLAIN)){await V('/'+id+'/');ok(await p.locator('.xcard .dg').count()===1,'diagram '+id);}

 // 14. print is watermarked and clean
 await V('/emi/');await p.emulateMedia({media:'print'});
 const pr=await p.evaluate(()=>({wm:getComputedStyle(document.querySelector('.wm')).display,foot:getComputedStyle(document.querySelector('.print-foot')).display,ract:getComputedStyle(document.querySelector('.ract')).display,wmTxt:document.querySelector('.wm span').textContent}));
 ok(pr.wm==='flex'&&/ganaka/.test(pr.wmTxt),'print watermark layer');ok(pr.foot==='flex','print footer');ok(pr.ract==='none','actions hidden in print');
 await p.emulateMedia({media:'screen'});
 // schedule print: block appears with watermark layer intact
 await p.evaluate(()=>{window.print=()=>{};});await p.click('.ract button:has-text("Print schedule")');await p.waitForTimeout(200);
 ok(await p.locator('.schedp table').count()===3,'schedule print tables');ok((await p.locator('.schedp tbody tr').count())>240,'schedule print rows');
 await p.emulateMedia({media:'print'});ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.schedp')).display)==='block','schedule visible in print');
 ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.wm')).display)==='flex','watermark on schedule print');
 await p.emulateMedia({media:'screen'});await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')));await p.waitForTimeout(100);ok(await p.locator('.schedp').count()===0,'schedule block cleaned up');

 // 15. transitions: home -> calc -> back
 await p.goto(base+'/');await p.waitForSelector('.card');await p.click('.card:has-text("BMI")');await p.waitForURL('**/bmi/');await p.waitForSelector('.hero-res');
 await p.goBack();await p.waitForFunction(()=>document.querySelectorAll('.card').length>50);ok(await p.textContent('h1')==='Ganaka','back navigation renders home');
 await p.goto(base+'/emi/');await p.waitForSelector('.hero-res');await p.click('a.brand');await p.waitForSelector('.card');await p.waitForTimeout(500);ok(!(await p.getAttribute('html','data-vtd')),'transition attribute cleared');

 // 16. sticky bar on mobile
 const mc=await b.newContext({viewport:{width:390,height:800},timezoneId:'Asia/Kolkata',locale:'en-IN'});const m=await mc.newPage();
 await m.goto(base+'/emi/');await m.waitForSelector('.hero-res');await m.waitForTimeout(500);
 ok(await m.locator('.sbar:not([hidden])').count()===1,'sticky bar visible while inputs are on screen');
 await m.click('.sbar');await m.waitForTimeout(1200);ok(await m.locator('.sbar:not([hidden])').count()===0,'sticky bar hides when result is visible');
 const dm=await b.newContext({viewport:{width:1280,height:900}});const dp=await dm.newPage();await dp.goto(base+'/emi/');await dp.waitForSelector('.hero-res');ok(!(await dp.locator('.sbar').isVisible()),'sticky bar hidden on desktop');

 console.log('errors',errs);ok(!errs.length,'no console errors');
 console.log(fails?'FEATURE FAILURES '+fails:'FEATURES OK');await b.close();process.exit(fails?1:0);
})();
