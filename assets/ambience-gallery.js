(() => {
  'use strict';
  const grid = document.getElementById('ambienceGrid');
  if (!grid) return;
  const scriptRoot = new URL('../', document.currentScript.src);
  const base = (path) => new URL(path, scriptRoot).href;
  const featured = ['warm-white','ocean','rainbow'];
  const mediaUrl = base('data/ambience-media.json');
  const themesUrl = base('data/themes.json');
  const weatherUrl = base('data/weather-examples.json');
  function renderPhysicalPreview(preview, theme, weather = null) {
    preview.classList.add('ambience-preview--physical');
    preview.style.setProperty('--front',theme.front); preview.style.setProperty('--rear',theme.rear);
    const scene = document.createElement('div'); scene.className = 'clock-scene'; scene.setAttribute('aria-hidden','true');
    const leds = document.createElement('div'); leds.className = 'theme-halo-preview';
    const visual = window.WordclockStudioVisual;
    const effectNames = ['solid','breathing','color-cycle','rainbow','chase'];
    const frontColor = visual.rgb(theme.front);
    const harmonyOffsets = {1:0,2:180,3:30,4:-30,5:120};
    const rearColor = theme.harmony ? visual.rotate(frontColor,harmonyOffsets[theme.harmony] ?? 0) : visual.rgb(theme.rear);
    const rearPixels = visual.rearSample(leds);
    visual.animateSample(leds, rearColor, effectNames[theme.rearEffect] || 'solid', theme.rearSpeed, rearPixels, 20);
    scene.append(leds);
    const face = document.createElement('div'); face.className = 'clock-face';
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg'); svg.setAttribute('viewBox','0 0 110 110');
    visual.matrixPreview(svg,8,25);
    const frontKind = theme.spatial === 1 ? 'rainbow' : theme.spatial === 2 ? 'chase' : (effectNames[theme.frontEffect] || 'solid');
    const frontSpeed = theme.spatial ? theme.spatialSpeed : theme.frontSpeed;
    const frontPixels = [...svg.querySelectorAll('text')].map((node,i)=>({node,i})).filter(pixel=>pixel.node.classList.contains('lit'));
    visual.animateSample(svg,frontColor,frontKind,frontSpeed,frontPixels,121);
    face.append(svg);
    for (const position of ['top-left','top-right','bottom-left','bottom-right']) {
      const screw = document.createElement('span'); screw.className = `clock-screw clock-screw--${position}`; face.append(screw);
    }
    scene.append(face); preview.append(scene);
    if(weather && weather.motion !== "legacy") animateWeather(weather,rearPixels,frontPixels,frontColor,rearColor);
  }
  function renderCard(theme, media, physical = false) {
    const card = document.createElement('article'); card.className = 'ambience-card'; card.dataset.themeId = theme.id;
    const preview = document.createElement('div'); preview.className = 'ambience-preview';
    preview.style.setProperty('--front', theme.front); preview.style.setProperty('--rear', theme.rear);
    if (media && media.type === 'image' && media.src) {
      preview.classList.add('ambience-preview--media');
      const img = document.createElement('img'); img.src = base(media.src); img.alt = media.alt || `Wordclock dans l’ambiance ${theme.name}`; img.loading = 'lazy'; preview.append(img);
      const label = document.createElement('span'); label.className = 'media-label'; label.textContent = 'PHOTO'; preview.append(label);
    } else if (media && media.type === 'video' && media.src) {
      preview.classList.add('ambience-preview--media');
      const video = document.createElement('video'); video.src = base(media.src); video.muted = true; video.playsInline = true; video.controls = true; video.preload = 'none';
      if (media.poster) video.poster = base(media.poster); video.setAttribute('aria-label', media.alt || `Vidéo Wordclock dans l’ambiance ${theme.name}`); preview.append(video);
      const label = document.createElement('span'); label.className = 'media-label'; label.textContent = 'VIDÉO'; preview.append(label);
    } else {
      renderPhysicalPreview(preview,theme);
      const label = document.createElement('span'); label.className = 'simulated-label'; label.textContent = 'APERÇU SIMULÉ'; preview.append(label);
    }
    const copy = document.createElement('div'); copy.className = 'ambience-copy';
    const words = document.createElement('div'); const title = document.createElement('h3'); title.textContent = theme.name;
    const description = document.createElement('p'); description.textContent = theme.description; words.append(title,description);
    const swatch = document.createElement('span'); swatch.className = 'ambience-swatch'; swatch.style.setProperty('--front',theme.front); swatch.style.background = theme.front; swatch.setAttribute('aria-label',`Couleur de façade ${theme.front}`);
    copy.append(words,swatch); card.append(preview,copy); return card;
  }
  const requests=[fetch(themesUrl),fetch(mediaUrl)];
  if(document.getElementById('weatherPreviewHost')) requests.push(fetch(weatherUrl));
  Promise.all(requests).then(async ([tr,mr,wr]) => {
    if (!tr.ok || !mr.ok || (wr && !wr.ok)) throw new Error('Catalogue ou manifeste de prévisualisation indisponible');
    const [catalog, manifest, weatherCatalog] = await Promise.all([tr.json(),mr.json(),wr?wr.json():Promise.resolve(null)]);
    const ids = grid.dataset.mode === 'all' ? catalog.themes.map(t=>t.id) : featured;
    const byId = new Map(catalog.themes.map(t=>[t.id,t])); grid.replaceChildren();
    for (const id of ids) { const theme=byId.get(id); if(theme) grid.append(renderCard(theme,manifest.items?.[id])); }
    if(weatherCatalog) renderWeather(weatherCatalog);
  }).catch(error => { console.error('Catalogue d’ambiances indisponible',error); grid.replaceChildren(Object.assign(document.createElement('p'),{className:'loading-note',textContent:'Les ambiances sont momentanément indisponibles.'})); });
  const weatherDescriptions = {sunny:'Une lumière chaude, avec de légères variations sur les mots.',clouds:'Des masses lumineuses glissent lentement derrière le cadre.',rain:'Des gouttes bleues descendent de chaque côté.',lightning:'Un halo violet, ponctué de décharges blanches irrégulières.',snow:'Des flocons blancs descendent lentement dans un halo froid.'};
  // Illustrative browser port of WeatherAnimation (3.10.0 development).
  // No connection to the clock. The rear-view indices are mirrored for the front view.
  function animateWeather(item,rearPixels,frontPixels,front,rear){
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const clamp=x=>Math.max(0,Math.min(1,x));
    const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
    const wave=(t,p)=>smooth(1-Math.abs(2*((t%p)/p)-1));
    const peak=(d,r)=>smooth(1-d/r);
    const mix=(a,b,v)=>a.map((x,i)=>Math.round(x+(b[i]-x)*clamp(v)));
    const scale=(a,v)=>a.map(x=>Math.round(x*v));
    const white=[255,255,255],blue=[85,170,255];
    const points=[[10,100],[30,100],[50,100],[70,100],[90,100],[100,90],[100,70],[100,50],[100,30],[100,10],[90,0],[70,0],[50,0],[30,0],[10,0],[0,10],[0,30],[0,50],[0,70],[0,90]];
    const order=[10,11,12,13,14,15,16,17,18,19,0,1,2,3,4,5,6,7,8,9];
    const random=(a,b)=>a+Math.random()*(b-a);
    const start=performance.now(); let next=3000,strokes=[];
    const clouds=(x,y,t)=>clamp(.75*peak(Math.abs(x-(wave(t,26000)*160-30))+Math.abs(y-25)/4,62)+.5*peak(Math.abs(x-(wave(t+17000,37000)*160-30))+Math.abs(y-75)/4,58));
    const particles=(x,y,t,snow)=>Math.max(...Array.from({length:4},(_,k)=>{const period=(snow?4800:1600)+k*(snow?430:170),shift=t+k*period/4;const py=(shift%period)*140/period-20;const dist=Math.abs(x-(k%2?100:0))+Math.abs(y-py)*(snow?1:2)+(snow?wave(shift,period)*8:0);return peak(snow?Math.max(0,dist-9):dist,snow?24:42);}));
    function envelope(s,t){const a=t-s.at;if(a<0||a>=s.width)return 0;return s.strength*(a<6?a/6:a<18?1:smooth((s.width-a)/(s.width-18)));}
    function paint(now){
      if(!rearPixels[0].node.isConnected)return;
      const t=now-start;
      if(reduced.matches){for(const {node} of rearPixels)node.style.fill=window.WordclockStudioVisual.css(rear);for(const {node} of frontPixels)node.style.fill=window.WordclockStudioVisual.css(front);next=t+3000;strokes=[];requestAnimationFrame(paint);return;}
      if(item.motion==='lightning'&&t>=next){const r=Math.random(),s={at:t,width:random(75,220),center:Math.floor(random(0,20)),radius:r<.45?1:r<.85?3:6,strength:random(.8,1),lag:random(5,15),dir:Math.random()<.5?1:-1};strokes=[s];if(Math.random()<.30)strokes.push({...s,at:t+Math.max(350,s.width+s.radius*s.lag+random(100,280)),width:random(65,140),radius:Math.floor(random(1,4)),strength:random(.51,.8)});next=t+random(5000,25000);}
      for(const {node,i} of rearPixels){const j=order[i],[x,y]=points[j];let c=rear;
        if(item.motion==='clouds')c=mix(scale(rear,.255),white,clouds(x,y,t)*.97);
        if(item.motion==='rain'||item.motion==='snow'){const snow=item.motion==='snow';c=mix(scale(rear,.314),snow?white:blue,particles(x,y,t,snow));}
        if(item.motion==='lightning'){const level=Math.max(0,...strokes.map(s=>{const dist=((j-s.center)*s.dir+20)%20;return dist>s.radius?0:envelope(s,t-dist*s.lag)*(1-dist*100/255/(s.radius+1));}));c=mix(scale(rear,(220+wave(t,15000)*32)/255),white,level*.86);}
        node.style.fill=window.WordclockStudioVisual.css(c);
      }
      for(const {node,i} of frontPixels){let c=front;const a=.098*(item.motion==='sunny'?wave(t,35000):item.motion==='clouds'?clouds((i%11)*10,Math.floor(i/11)*10,t):item.motion==='lightning'?Math.max(0,...strokes.map(s=>envelope(s,t))):wave(t+i*137,item.motion==='rain'?3400:6800));if(item.motion==='clouds')c=scale(front,1-a);else c=mix(front,item.motion==='rain'?[165,220,255]:white,a);node.style.fill=window.WordclockStudioVisual.css(c);}
      requestAnimationFrame(paint);
    }
    for(const {node} of [...rearPixels,...frontPixels])delete node.dataset.sampleEffect;
    requestAnimationFrame(paint);
  }
  function renderWeather(weatherCatalog) {
    const host=document.getElementById('weatherPreviewHost'),gridButtons=document.getElementById('weatherConditions');
    const label=document.getElementById('weatherConditionLabel');
    if(!host||!gridButtons)return;
    const choose=(item,button)=>{
      const theme={front:item.front,rear:item.rear,frontEffect:0,frontSpeed:50,rearEffect:['solid','breathing','color-cycle','rainbow','chase'].indexOf(item.rearEffect),rearSpeed:item.rearSpeed,spatial:0,spatialSpeed:50,harmony:0};
      const shell=document.createElement('div');shell.className='ambience-preview ambience-preview--physical weather-physical-preview';
      renderPhysicalPreview(shell,theme,item);shell.querySelector('.clock-scene')?.classList.add('clock-scene--large');host.replaceChildren(shell);
      for(const b of gridButtons.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button));
      label.textContent=item.name;
      const description=document.getElementById("weatherMotionDescription");
      if(description) description.textContent=weatherDescriptions[item.motion] || (item.id=== "fog" ? "Un halo diffus qui respire doucement." : "Une lumière bleue profonde et calme.");
    };
    gridButtons.replaceChildren();
    for(const item of weatherCatalog.examples){
      const button=document.createElement('button');button.type='button';button.className='weather-condition';button.textContent=item.name;button.setAttribute('aria-pressed','false');
      button.addEventListener('click',()=>choose(item,button));gridButtons.append(button);
    }
    const first=weatherCatalog.examples[0];if(first)choose(first,gridButtons.querySelector('button'));
  }
})();
