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
  function renderPhysicalPreview(preview, theme) {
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
  function renderWeather(weatherCatalog) {
    const host=document.getElementById('weatherPreviewHost'),gridButtons=document.getElementById('weatherConditions');
    const label=document.getElementById('weatherConditionLabel');
    if(!host||!gridButtons)return;
    const choose=(item,button)=>{
      const theme={front:item.front,rear:item.rear,frontEffect:0,frontSpeed:50,rearEffect:['solid','breathing','color-cycle','rainbow','chase'].indexOf(item.rearEffect),rearSpeed:item.rearSpeed,spatial:0,spatialSpeed:50,harmony:0};
      const shell=document.createElement('div');shell.className='ambience-preview ambience-preview--physical weather-physical-preview';
      renderPhysicalPreview(shell,theme);shell.querySelector('.clock-scene')?.classList.add('clock-scene--large');host.replaceChildren(shell);
      for(const b of gridButtons.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button));
      label.textContent=item.name;
    };
    gridButtons.replaceChildren();
    for(const item of weatherCatalog.examples){
      const button=document.createElement('button');button.type='button';button.className='weather-condition';button.textContent=item.name;button.setAttribute('aria-pressed','false');
      button.addEventListener('click',()=>choose(item,button));gridButtons.append(button);
    }
    const first=weatherCatalog.examples[0];if(first)choose(first,gridButtons.querySelector('button'));
  }
})();
