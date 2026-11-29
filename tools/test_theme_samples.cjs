const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const make=()=>({namespaceURI:'http://www.w3.org/2000/svg',attrs:{},children:[],dataset:{},style:{values:{},setProperty(k,v){this.values[k]=v;}},setAttribute(k,v){this.attrs[k]=v;},append(...n){this.children.push(...n);},replaceChildren(...n){this.children=n;}});
const ctx=vm.createContext({window:{},document:{createElementNS:make}});
vm.runInContext(fs.readFileSync(path.join(root,'data/www/studio-visual.js'),'utf8'),ctx);
const v=ctx.window.WordclockStudioVisual;
for(const count of [20,121])for(const kind of ['solid','breathing','color-cycle','rainbow','chase'])for(let speed=0;speed<=100;speed++){
 const base=[32,102,201],spec=v.sampleSpec(base,kind,speed,0,count);assert(spec.period>=.65&&spec.period<=8);assert.equal(spec.palette.length,6);assert(spec.palette.every(c=>/^#[0-9a-f]{6}$/.test(c)));
 if(kind==='color-cycle')assert.equal(spec.palette[0],'#2066c9');
 const pixels=Array.from({length:count},(_,i)=>({node:make(),i}));const el=make();v.animateSample(el,base,kind,speed,pixels,count);
 for(const {node,i} of pixels){assert.equal(node.dataset.sampleEffect,kind);assert.equal(node.style.values['--sample-delay'],v.sampleSpec(base,kind,speed,i,count).delay+'s');}
 if(['rainbow','chase'].includes(kind))assert.equal(new Set(pixels.map(p=>p.node.style.values['--sample-delay'])).size,count);
}
const rear=make(),pixels=v.rearSample(rear);assert.equal(pixels.length,20);assert.equal(new Set(pixels.map(p=>p.node.attrs.cx+','+p.node.attrs.cy)).size,20);
const source=fs.readFileSync(path.join(root,'data/www/app.js'),'utf8'),css=fs.readFileSync(path.join(root,'data/www/style.css'),'utf8');
assert(source.includes('sample.append(halo,preview)'));assert(!source.includes("face('Face arrière'"));assert(css.includes('filter:blur(7px)'));assert(css.includes('z-index:1'));assert.equal(v.sampleSpec([32,102,201],'breathing',0,0,20).period,8);assert(v.sampleSpec([32,102,201],'breathing',100,0,20).period<1);assert(css.includes('prefers-reduced-motion:reduce'));assert(!source.includes('preview.dataset.rearEffect=rear'));
console.log('PASS combined halo theme previews, 1010 effect/speed/count combinations, rear LED layout');
