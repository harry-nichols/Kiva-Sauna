const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1200,height:700}});
p.on('console',m=>console.log('console',m.text()));p.on('pageerror',e=>console.log('err',e.message));
const [,, ...jobs]=process.argv;
for(const j of jobs){const [name,m,c]=j.split('|');await p.goto(`http://localhost:8765/tools/popup-models/preview.html?m=${m}&c=${c||'1,0.6,1'}`);await p.waitForFunction(()=>document.title==='done',null,{timeout:60000});await p.screenshot({path:`/tmp/pv_${name}.jpg`,quality:80});}
await b.close()})();
