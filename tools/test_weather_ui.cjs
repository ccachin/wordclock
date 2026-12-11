// Actual weather UI code against a small DOM and deterministic mocked transport.
// No device, network access or browser dependencies required.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'data/www/app.js'),'utf8');
const html=fs.readFileSync(path.join(root,'data/www/index.html'),'utf8');
const start=source.indexOf('// Weather settings and home information.');
const end=source.indexOf('})();',source.indexOf('setInterval(()=>{if(!el(\'homeView\')',start))+5;
assert(start>=0&&end>start);
function node(){const events={};return {value:'',checked:false,hidden:false,disabled:false,children:[],style:{setProperty(){}},textContent:'',innerHTML:'',dataset:{},addEventListener:(k,fn)=>events[k]=fn,emit(k,event={}){return events[k]?.(event);},setAttribute(k,v){this[k]=v;},append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;},querySelectorAll(){return [];},focus(){},checkValidity(){return true;},click(){return this.emit('click');}};}
const ids=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],node()]));
ids.settingsView.hidden=true;ids['settings-weather'].hidden=true;ids.weatherDemo.value='0';ids.weatherRetrySave.hidden=true;
const listeners={};
const document={getElementById:k=>ids[k],hidden:false,createElement:node,querySelector:node,addEventListener(k,f){listeners[k]=f;}};
let serial=0;const timers=new Map();const setTimer=(fn,delay)=>{timers.set(++serial,{fn,delay});return serial;};
async function runTimer(delay){const item=[...timers].find(([,t])=>t.delay===delay);assert(item,`Missing timer ${delay}`);timers.delete(item[0]);await item[1].fn();}
let device={lat:4638000,lon:623000,configured:1,place:'Nyon — Vaud — Suisse',show:1,enabled:0,forecast:1,zone:0,intensity:30,valid:true,code:95,currentCode:61,day:1,currentDay:1,temperature:73,age:65,status:'ok',daily:Array.from({length:4},(_,i)=>({date:1796601600+i*86400,code:61,min:30,max:80}))};
const posts=[];let fail=false,searches=0;
async function request(p,opts={}){assert.equal(p,'/api/weather');if(opts.method==='POST'){assert.equal(opts.headers['X-Wordclock-Action'],'weather');const body=Object.fromEntries(opts.body);posts.push(body);if(fail)throw Error('HTTP 503');const moved=Number(body.lat)!==device.lat||Number(body.lon)!==device.lon;for(const k in body)device[k]=k==='place'?body[k]:Number(body[k]);if(moved){device.valid=false;device.status='waiting';device.daily=[];}}return JSON.parse(JSON.stringify(device));}
const ctx={document,window:{WordclockLocal:{busy:false}},request,fetch:async url=>{searches++;assert.equal(new URL(url).searchParams.get('name'),'Gen');return {ok:true,json:async()=>({results:[{name:'Genève',admin1:'Genève',country:'Suisse',latitude:46.2,longitude:6.15}]})};},URL,URLSearchParams,TextEncoder,AbortController,Intl,Date,setTimeout:setTimer,clearTimeout:id=>timers.delete(id),setInterval(){},requestAnimationFrame:()=>1,localStorage:{getItem:()=>null}};
vm.runInNewContext(source.slice(start,end),ctx);
(async()=>{
 await runTimer(1500);assert.equal(ids.homeWeatherCity.textContent,device.place);assert.equal(ids.homeWeatherCondition.textContent,'Pluie');assert.equal(ids.homeWeatherDays.children.length,4);assert.equal(ids.homeWeatherSummary.hidden,false);assert.equal(ids.homeWeatherToggle.textContent,'Éclairage : désactivé');
 ids.homeWeatherPanel.dataset.wifiState='offline';listeners['wordclock:wifi-state']();
 assert.equal(ids.homeWeatherSummary.hidden,true);assert.match(ids.homeWeatherPrompt.textContent,/hors connexion/);assert.match(ids.weatherStatus.textContent,/hors connexion/);assert.equal(ids.weatherRefresh.disabled,true);await ids.weatherRefresh.click();assert.equal(posts.length,0);
 ids.homeWeatherPanel.dataset.wifiState='online';listeners['wordclock:wifi-state']();await new Promise(r=>setImmediate(r));assert.equal(ids.homeWeatherSummary.hidden,false);assert.equal(ids.weatherRefresh.disabled,false);assert.equal(ids.homeWeatherCondition.textContent,'Pluie');
 ids.weatherCity.value='Ge';ids.weatherCity.emit('input');assert.equal(searches,0);assert.equal(ids.weatherResults.hidden,true);
 ids.weatherCity.value='Gen';ids.weatherCity.emit('input');await runTimer(350);assert.equal(searches,1);assert.equal(ids.weatherResults.children.length,1);assert.equal(posts.length,0);
 ids.weatherResults.children[0].click();await runTimer(0);assert.equal(posts.length,1);assert.equal(device.place,'Genève — Genève — Suisse');assert.equal(device.show,1);assert.equal(device.enabled,0);assert.equal(ids.weatherMessage.textContent,'Réglages enregistrés.');assert.equal(ids.homeWeatherDays.children.length,0);assert.equal(ids.homeWeatherTemp.textContent,'—');
 ids.weatherEnabled.checked=true;ids.weatherEnabled.emit('input');await runTimer(650);assert.equal(device.enabled,1);assert.equal(device.show,1);
 ids.weatherShow.checked=false;ids.weatherShow.emit('input');await runTimer(650);assert.equal(device.enabled,1);assert.equal(device.show,0);assert.equal(ids.homeWeatherSummary.hidden,true);
 fail=true;ids.weatherEnabled.checked=false;ids.weatherEnabled.emit('input');await runTimer(650);assert.equal(device.enabled,1);assert.equal(ids.weatherRetrySave.hidden,false);assert.match(ids.weatherMessage.textContent,/non confirmé/);
 fail=false;await ids.weatherRetrySave.click();assert.equal(device.enabled,0);assert.equal(ids.weatherRetrySave.hidden,true);
 console.log('PASS weather UI: automatic search, selection, current conditions, daily forecast, independent toggles and retry');
})().catch(e=>{console.error(e);process.exitCode=1;});
