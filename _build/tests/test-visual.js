// Visual regression. Baselines in ./visual (Linux Chromium; regenerate with --update on a different OS).
// Run: python3 -m http.server 8765 (repo root) ; NODE_PATH=<playwright+sharp> node test-visual.js [--update]
const {chromium}=require('playwright'),sharp=require('sharp'),fs=require('fs'),path=require('path');
const BASE=process.env.BASE||'http://localhost:8765',DIR=path.join(__dirname,'visual'),UPDATE=process.argv.includes('--update');
const TOL=0.004; // fraction of differing pixels allowed
const PAGES=['/','/emi/','/bmi/','/income-tax-india/','/capital-gains-india/','/scientific/'];
const MODES=[{n:'desktop-light',vp:{width:1280,height:900},scheme:'light'},{n:'mobile-dark',vp:{width:390,height:844},scheme:'dark',mobile:true}];
async function diff(a,b){const A=await sharp(a).ensureAlpha().raw().toBuffer({resolveWithObject:true}),B=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 if(A.info.width!==B.info.width||A.info.height!==B.info.height)return 1;let n=0;for(let i=0;i<A.data.length;i+=4){if(Math.abs(A.data[i]-B.data[i])+Math.abs(A.data[i+1]-B.data[i+1])+Math.abs(A.data[i+2]-B.data[i+2])>48)n++;}return n/(A.info.width*A.info.height);}
(async()=>{fs.mkdirSync(DIR,{recursive:true});const br=await chromium.launch();let fail=0,n=0;
 for(const m of MODES){const ctx=await br.newContext({viewport:m.vp,colorScheme:m.scheme,reducedMotion:'reduce',locale:'en-IN',timezoneId:'Asia/Kolkata',isMobile:!!m.mobile,deviceScaleFactor:1,serviceWorkers:'block'});
  await ctx.addInitScript(()=>{try{localStorage.setItem('ga-set',JSON.stringify({motion:'off'}));}catch(e){}const F=new Date('2026-12-07T10:00:00+05:30').getTime(),D=Date;globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(F)}static now(){return F}};});
  const p=await ctx.newPage();
  for(const u of PAGES){await p.goto(BASE+u,{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);await p.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'});await p.waitForTimeout(250);
   const name=m.n+'-'+(u.replace(/\//g,'')||'home')+'.png',f=path.join(DIR,name),shot=await p.screenshot({fullPage:false});n++;
   if(UPDATE||!fs.existsSync(f)){fs.writeFileSync(f,shot);console.log('baseline',name);continue;}
   const d=await diff(f,shot);if(d>TOL){fail++;fs.writeFileSync(path.join(DIR,name.replace('.png','.actual.png')),shot);console.log('FAIL',name,(d*100).toFixed(2)+'% differs');}else console.log('ok  ',name,(d*100).toFixed(3)+'%');}
  // print stylesheet
  await p.goto(BASE+'/emi/',{waitUntil:'networkidle'});await p.emulateMedia({media:'print'});await p.waitForTimeout(200);
  if(m.n==='desktop-light'){const name='print-emi.png',f=path.join(DIR,name),shot=await p.screenshot({fullPage:true});n++;
   if(UPDATE||!fs.existsSync(f)){fs.writeFileSync(f,shot);console.log('baseline',name);}else{const d=await diff(f,shot);if(d>TOL){fail++;fs.writeFileSync(path.join(DIR,'print-emi.actual.png'),shot);console.log('FAIL',name);}else console.log('ok  ',name);}}
  await ctx.close();}
 await br.close();console.log(fail?'VISUAL FAIL '+fail+'/'+n:'VISUAL OK '+n);process.exit(fail?1:0);})();
