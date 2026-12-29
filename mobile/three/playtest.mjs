import {chromium,webkit} from 'playwright';
import {strict as assert} from 'node:assert';
import {mkdirSync,writeFileSync} from 'node:fs';
const [game,device='android',kind='chromium']=process.argv.slice(2);
const path='proof/three/'+game+'-'+device+'-'+kind;
mkdirSync(path,{recursive:true});
const store = process.argv.includes('--screenshots');
const ipad=device==='ipad';
const shape=ipad?{width:1032,height:1376}:{width:440,height:956};
const browser=await (kind==='webkit'?webkit.launch():chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']}));
const p=await browser.newPage({viewport:shape,deviceScaleFactor:store?(ipad?2:3):1,locale:'en-US',hasTouch:true,isMobile:true,reducedMotion:'reduce'});
const errors=[];
p.setDefaultTimeout(50000);
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,170))});
p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url().slice(0,55))});
await p.addInitScript((android)=>{
 const config={mirror:JSON.parse(localStorage.getItem('mirror')||'{}'),safeArea:android?[36,0,0,0]:undefined};
 const bridge={initialState:()=>JSON.stringify(config),postMessage(m){
   const {type,key,value}=JSON.parse(m);
   if(type==='save'){
     if(!/^[a-zA-Z0-9.:-]{1,96}$/.test(key)||m.length>524288)throw Error('Invalid save '+key);
     const d=JSON.parse(localStorage.getItem('mirror')||'{}');d[key]=value;localStorage.setItem('mirror',JSON.stringify(d));
   }
   if(type==='reload')location.reload();
 }};
 if(android)window.Native1876=bridge;
 else{window.game1876=config;window.webkit={messageHandlers:{native1876:bridge}}}
},device==='android');
const el=key=>p.locator(key.startsWith('.')?key:'[data-pc="'+key+'"]:visible').first();
const tap=async key=>{console.log('tap',key);await el(key).tap()};
const snap=async name=>{
 await p.waitForTimeout(700);
 await p.screenshot({path:path+'/'+name+'.png',timeout:45000});
 console.log(name,await p.evaluate(()=>Array.from(document.querySelectorAll('button')).filter(b=>b.offsetWidth&&b.offsetHeight).slice(0,14).map(b=>b.getAttribute('aria-label')||b.innerText).join('|').slice(0,170)));
};
const choose=async()=>{
 await p.locator('#enable-3d,[data-pc=settings],.trail-start').first().waitFor();
 if(await p.locator('#enable-3d').isVisible())await p.locator('#enable-3d').tap();
 await el('settings').waitFor();
}
try{
 await p.goto(new URL('../dist/'+game+'3d/index.html',import.meta.url).href);
 await choose();await snap('title');
 await tap('settings');await tap('camera');await tap('privacy');
 assert.ok((await p.locator('.game-privacy').innerText()).includes('Katun 1876 3D'));
 await p.locator('dialog [data-pc=settings]').tap();await tap('camera');await tap('closeDesk');
 if(game==='katun'){
   await tap('.trail-start');await p.locator('.k-on-foot .k-stick').waitFor();
   await snap('walk');await tap('.k-switch');await p.locator('[data-mode="farm"]').waitFor();await snap('farm');
   await tap('.k-primary [data-pc="build"]');await p.locator('.k-buildlist').waitFor();await snap('build');
   await tap('plan:haystack');await tap('.cancel3');
 }else if(game==='odbrana'){
   await tap('campaign');await snap('atlas');await tap('launch:story');await tap('pad:0');await snap('choices');
   await tap('build:0');await tap('send');await p.waitForTimeout(1800);await snap('battle');
 }else{
   await tap('begin');await snap('atlas');await tap('play:0');await el('pause').waitFor();
   await snap('battle');await p.locator('#j-radar').tap();await snap('radar');
 }
 if(store){assert.deepEqual(errors,[]);console.log('Captured',game,device);await browser.close();process.exit(0)}
 await p.setViewportSize({width:shape.height,height:shape.width});
 await p.evaluate(()=>window.onMountainEvent({type:'safe-area',payload:[0,0,0,47]}));
 await snap('wide');
 await p.evaluate(()=>window.onMountainEvent({type:'suspend'}));
 await p.evaluate(()=>window.onMountainEvent({type:'resume'}));
 await snap('pause');
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('mirror')));
 console.log('saved',Object.keys(saved),errors);writeFileSync(path+'/save.json', JSON.stringify(saved));
 assert.ok(Object.keys(saved).some(x=>x.startsWith(game+'.')||x.includes(game)));
 await p.reload();await choose();await snap('reopen');
 if(game==='junak'){await tap('begin');await el('pause').waitFor()}
 if(game==='odbrana'){await tap('resume:story');await el('pause').waitFor()}
 assert.deepEqual(errors,[]);
 console.log('PASS',game,device,kind);
}catch(e){console.log('errors',errors);await snap('failure').catch(()=>{});throw e}
finally{await browser.close()}
