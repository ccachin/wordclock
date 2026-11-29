// Check the actual editor's wire mapping without browser dependencies.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.resolve(__dirname,'../data/www/app.js'),'utf8');
const html=fs.readFileSync(path.resolve(__dirname,'../data/www/index.html'),'utf8');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'Duplicate DOM IDs');
assert(!html.includes('data-settings="animations"'));assert(html.includes('id="themeEditor"'));assert(html.includes('id="themeResetAll"'));
const controls={front:{effect:{value:'solid'},speed:{value:'61'}},rear:{effect:{value:'breathing'},speed:{value:'12'}}};
const values={effectsEnabled:{checked:true},effectsHourly:{checked:false},effectsTransition:{value:'11'},effectsChime:{value:'2'},effectsDuration:{value:'2500'},effectsIntensity:{value:'34'},transitionEnabled:{checked:true},transitionDuration:{value:'1800'}};
const ctx=vm.createContext({animationControls:controls,frontColor:{value:'#aabbcc'},rearColor:{value:'#112233'},harmony:{value:'manual'},ambEl:id=>values[id]});
for(const [a,b] of [['function decodeBehavior','\nlet themeTimer'],['function editorValues','\nasync function ambienceAction']]){const x=source.indexOf(a),y=source.indexOf(b,x);assert(x>=0&&y>x);vm.runInContext(source.slice(x,y),ctx);}
for(const [effect,spatial] of [['solid',0],['breathing',0],['color-cycle',0],['rainbow',1],['chase',2]]){
 controls.front.effect.value=effect;const p=ctx.editorValues();assert.equal(p.spatial,spatial);assert.equal(p.frontEffect,spatial?'solid':effect);assert.equal(Number(p.spatialSpeed),spatial?61:50);assert(!('brightness'in p));assert.equal(p.fadeDuration,'1800');
}
values.transitionEnabled.checked=false;assert.equal(ctx.editorValues().fadeDuration,0);
for(const transition of [0,1,2,3,4,5,7,8,9,10,11])for(let sp=0;sp<=2;sp++){
 const packed=1|2|((transition&7)<<2)|((transition>>3)<<29)|(2<<5)|(sp<<7)|(34<<9)|(25<<16)|(61<<22);
 const b=ctx.decodeBehavior(packed);assert.equal(b.transition,transition);assert.equal(b.spatial,sp);assert.equal(b.duration,2500);assert.equal(b.intensity,34);assert.equal(b.spatialSpeed,61);assert.equal(b.hourlyColor,true);
 const a=ctx.frontStyle({frontBehavior:packed,frontEffect:'breathing',frontSpeed:12});assert.equal(a.effect,sp===1?'rainbow':sp===2?'chase':'breathing');assert.equal(a.speed,sp?61:12);
}
const send=source.slice(source.indexOf('function sendTheme()'),source.indexOf('function scheduleThemeUpdate()'));
assert.match(send,/new URLSearchParams\(\{brightness:brightness.value,frontBrightness,rearBrightness\}\)/);assert(!send.includes('frontColor.value'));
console.log('PASS ambience editor mapping, spatial controls, brightness separation and unique HTML IDs');
