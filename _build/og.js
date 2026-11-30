// Dev-only: generates assets/og/<id>.png (1200x630) using the app's own share-card renderer.
// Usage: serve repo root (python3 -m http.server 8765), then: NODE_PATH=<playwright> node og.js
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const OUT=path.join(__dirname,'..','assets','og'),BASE=process.env.BASE||'http://localhost:8765';
(async()=>{fs.mkdirSync(OUT,{recursive:true});
 const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:1280,height:900},locale:'en-IN',timezoneId:'Asia/Kolkata',reducedMotion:'reduce',acceptDownloads:true}),p=await ctx.newPage();
 await p.goto(BASE+'/');const ids=await p.evaluate(()=>G.CALCS.map(c=>c.id));let ok=0,miss=[];
 for(const id of ids){try{await p.goto(BASE+'/'+id+'/');await p.waitForSelector('.ract button:has-text("Share image")',{timeout:5000});
  const [d]=await Promise.all([p.waitForEvent('download',{timeout:8000}),p.click('.ract button:has-text("Share image")')]);
  await d.saveAs(path.join(OUT,id+'.png'));ok++;}catch(e){miss.push(id);}}
 // default card
 await p.goto(BASE+'/emi/');await p.setContent(`<style>@font-face{font-family:P;font-weight:700;src:url(${BASE}/assets/fonts/poppins-latin-700-normal.woff2)}@font-face{font-family:P;font-weight:400;src:url(${BASE}/assets/fonts/poppins-latin-400-normal.woff2)}body{margin:0;width:1200px;height:630px;background:linear-gradient(135deg,#2a2870,#1c1b4b);font-family:P;color:#fff9ee;position:relative;overflow:hidden}.g{position:absolute;inset:0;background:radial-gradient(circle at 100% 0,rgba(255,180,0,.3),transparent 60%)}h1{position:absolute;left:72px;top:190px;margin:0;font-size:120px;font-weight:700}h1 b{color:#ffb400}p{position:absolute;left:76px;top:360px;margin:0;font-size:36px;color:#d8d7f5;width:900px;line-height:1.35}i{position:absolute;left:76px;bottom:56px;font-style:normal;font-size:26px}</style><div class=g></div><h1>Gana<b>ka</b></h1><p>119 free calculators that work offline. No ads, no sign-up, no tracking.</p><i>ganaka.eknathalabs.com · EknathaLabs</i>`);
 await p.waitForTimeout(500);await p.screenshot({path:path.join(OUT,'default.png'),clip:{x:0,y:0,width:1200,height:630}});
 console.log('og ok',ok,'/',ids.length,'missing',miss.join(','));await b.close();})();
