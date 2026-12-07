// New in December: capital gains, stamp duty, home-loan affordability, formula drawer, tax waterfall,
// calculator of the day, PWA shortcuts and install nudge, conditional fields.
const {chromium}=require('playwright'),BASE=process.env.BASE||'http://localhost:8765';let bad=0;
function ok(c,m){if(!c){bad++;console.log('FAIL',m);}}
(async()=>{const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:1280,height:900},locale:'en-IN',timezoneId:'Asia/Kolkata',serviceWorkers:'block'}),p=await ctx.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 const hero=async()=>(await p.textContent('.hero-res .v')).replace(/\s+/g,'');
 // capital gains
 await p.goto(BASE+'/capital-gains-india/');await p.waitForSelector('.hero-res .v');ok((await hero()).includes('35,750'),'cgt default 35,750 got '+await hero());
 ok(!(await p.locator('#f-fy').isVisible().catch(()=>false)),'indexation fields hidden for equity');
 await p.selectOption('#f-asset','prop');await p.waitForTimeout(300);ok(await p.locator('#f-pre').isVisible(),'property shows pre-2024 select');
 await p.selectOption('#f-pre','y');await p.waitForTimeout(300);ok(await p.locator('#f-fy').isVisible(),'fy visible when indexation chosen');
 ok((await p.textContent('.res')).includes('Tax before cess'),'cgt breakdown present');
 await p.goto(BASE+'/capital-gains-india/?asset=eq&buy=100000&sell=90000&mo=6');await p.waitForSelector('.hero-res .v');ok((await hero()).includes('₹0'),'loss gives zero tax');
 // stamp duty
 await p.goto(BASE+'/stamp-duty-india/');await p.waitForSelector('.hero-res .v');ok((await hero()).includes('4,50,000'),'KA 75L = 4.5L got '+await hero());
 await p.goto(BASE+'/stamp-duty-india/?st=dl&who=f&price=10000000');await p.waitForSelector('.hero-res .v');ok((await hero()).includes('50,00,000')===false&&(await hero()).includes('5,00,000'),'Delhi women 4%+1% of 1Cr = 5L got '+await hero());
 ok((await p.locator('.tbl tbody tr').count())>=10,'state comparison table');
 // affordability
 await p.goto(BASE+'/home-loan-affordability/');await p.waitForSelector('.hero-res .v');ok((await hero()).includes('55,55,555'),'afford default got '+await hero());
 // formula drawer
 await p.click('.ract button:has-text("Show the formula")');await p.waitForTimeout(400);ok((await p.locator('#fdr li').count())>=4,'formula steps');
 await p.goto(BASE+'/emi/');await p.waitForSelector('.hero-res .v');await p.click('.ract button:has-text("Show the formula")');await p.waitForTimeout(300);
 ok((await p.textContent('#fdr')).includes('22,493.15'),'emi formula ends at the EMI');
 await p.fill('#f-rate','10');await p.waitForTimeout(600);ok(await p.locator('#fdr').isVisible(),'drawer stays open on recalculation');
 await p.goto(BASE+'/bmi/');await p.waitForSelector('.hero-res .v');await p.click('.ract button:has-text("Show the formula")');await p.waitForTimeout(300);ok((await p.textContent('#fdr')).includes('BMI'),'bmi formula');
 await p.goto(BASE+'/age/');await p.waitForSelector('.hero-res .v');await p.click('.ract button:has-text("Show the formula")');await p.waitForTimeout(300);ok((await p.locator('#fdr .fyour li').count())>=1,'generic fallback lists your numbers');
 // waterfall
 await p.goto(BASE+'/income-tax-india/');await p.waitForSelector('.wfall svg');await p.waitForTimeout(900);
 const l1=await p.getAttribute('.wfall svg','aria-label');await p.click('.wtab:has-text("Old regime")');await p.waitForTimeout(900);const l2=await p.getAttribute('.wfall svg','aria-label');
 ok(l1&&l2&&l1!==l2&&/Old regime/.test(l2),'waterfall tab switches regime');ok((await p.locator('.wfall rect.wb.end').count())===1,'waterfall total bar');
 await p.fill('#f-gross','1600000');await p.waitForTimeout(600);ok(/Old regime/.test(await p.getAttribute('.wfall svg','aria-label')),'tab kept across recalculation');
 // calculator of the day
 await p.goto(BASE+'/');await p.waitForSelector('.cotd-c');const a=await p.textContent('.cotd-c h3');await p.reload();await p.waitForSelector('.cotd-c');ok(a===await p.textContent('.cotd-c h3'),'cotd stable within a day');
 // manifest and shortcuts
 const m=await (await p.request.get(BASE+'/site.webmanifest')).json();ok(m.shortcuts&&m.shortcuts.length>=5,'manifest shortcuts');ok(m.shortcuts.every(s=>s.url.startsWith('/')&&s.icons.length),'shortcut urls/icons');ok(m.id==='/'&&m.screenshots.length===2,'manifest id and screenshots');
 for(const s of m.screenshots){const r=await p.request.get(BASE+s.src);ok(r.ok(),'screenshot exists '+s.src);}
 // install nudge
 const c2=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'}),q=await c2.newPage();await q.addInitScript(()=>{localStorage.setItem('ga-visits','1');});
 await q.goto(BASE+'/');await q.evaluate(()=>{const e=new Event('beforeinstallprompt');e.prompt=()=>{window.__prompted=1};window.dispatchEvent(e);});await q.waitForSelector('.inst',{timeout:6000});
 await q.click('.inst button:has-text("Install")');ok(await q.evaluate(()=>window.__prompted===1),'install prompt invoked');
 const q2=await (await b.newContext({serviceWorkers:'block'})).newPage();await q2.goto(BASE+'/');await q2.evaluate(()=>{const e=new Event('beforeinstallprompt');e.prompt=()=>{};window.dispatchEvent(e);});await q2.waitForTimeout(3200);ok(await q2.locator('.inst').count()===0,'no nudge on first visit');
 // new calculators all render with defaults and have OG images
 for(const id of ['capital-gains-india','stamp-duty-india','home-loan-affordability']){const r=await p.request.get(BASE+'/assets/og/'+id+'.png');ok(r.ok(),'og '+id);}
 ok(errs.length===0,'console errors '+JSON.stringify(errs.slice(0,3)));
 await b.close();console.log(bad?'DECEMBER FAIL '+bad:'DECEMBER OK');process.exit(bad?1:0);})();
