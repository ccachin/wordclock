const animationControls = Object.fromEntries(["front", "rear"].map(face => [face, {
    effect: document.getElementById(face + "Effect"),
    speed: document.getElementById(face + "Speed"),
    row: document.getElementById(face + "SpeedRow"),
    value: document.getElementById(face + "SpeedValue")
}]));
function updateAnimationControls() {
    for (const c of Object.values(animationControls)) {
        c.row.hidden = c.effect.value === "solid";
        c.value.textContent = c.speed.value + " %";
    }
}

const timeElement =
    document.getElementById("time");

const statusElement =
    document.getElementById("status");

const frontColor =
    document.getElementById("frontColor");

const rearColor =
    document.getElementById("rearColor");

const brightness =
    document.getElementById("brightness");

const brightnessValue =
    document.getElementById("brightnessValue");

const harmony =
    document.getElementById("harmony");

const harmonyDescription =
    document.getElementById("harmonyDescription");

const manualRearRow =
    document.getElementById("manualRearRow");

const automaticRearRow =
    document.getElementById("automaticRearRow");

const effectiveRearColor =
    document.getElementById("effectiveRearColor");

const frontPreview =
    document.getElementById("frontPreview");

const rearPreview =
    document.getElementById("rearPreview");

const themeList =
    document.getElementById("themeList");

const activeTheme =
    document.getElementById("activeTheme");

const message =
    document.getElementById("message");


let themes = [];
let activePreset=-1, savedTheme=null, themeDraft=false, themeAutoTimer=null;
const ambEl=id=>document.getElementById(id);
const transitionNames=["Aucune","Fondu","Balayage","Matrix","Apparition","Explosion","Coucou","Dissolution","Vague diagonale","Scanner","Étincelles","Onde circulaire"];
function decodeBehavior(n){return {enabled:!!(n&1),hourlyColor:!!(n&2),transition:((n>>>2)&7)|(((n>>>29)&1)<<3),chime:(n>>>5)&3,spatial:(n>>>7)&3,intensity:(n>>>9)&127,duration:((n>>>16)&63)*100,spatialSpeed:(n>>>22)&127};}
function frontStyle(t){const b=decodeBehavior(t.frontBehavior);return {effect:!b.enabled?"solid":b.spatial===1?"rainbow":b.spatial===2?"chase":t.frontEffect,speed:b.spatial?b.spatialSpeed:t.frontSpeed};}

let themeTimer = null;

let pending = false;

let currentRequest = null;

let applyingTheme = false;

let initialized = false;

let revision = 0;

let effectiveRear = "#3c64b4";


const harmonyDescriptions = {

    "manual":
        "Deux couleurs entièrement indépendantes.",

    "identical":
        "La même couleur à l'avant et à l'arrière.",

    "complementary":
        "Une couleur opposée sur le cercle chromatique.",

    "analogous-plus":
        "Une couleur voisine, décalée de +30°.",

    "analogous-minus":
        "Une couleur voisine, décalée de -30°.",

    "triadic":
        "Une couleur décalée de 120°."

};


// ======================================================
// HTTP API
// ======================================================

// One local HTTP request at a time, including body consumption. The ESP8266
// has a small heap and handles clients sequentially. Maintenance can exclude
// normal requests while a release is in progress.
window.WordclockLocal = (() => {
    let tail = Promise.resolve(), maintenance = false;
    return {
        get busy() { return maintenance; },
        setBusy(value) { maintenance = value; },
        run(task, privileged=false) {
            const next = tail.then(() => {
                if (maintenance && !privileged) throw Error('Mise à jour en cours');
                return task();
            });
            tail = next.catch(() => {});
            return next;
        }
    };
})();

async function request(url, options = {}) {
    return window.WordclockLocal.run(async () => {
    const response = await fetch(url, {

        cache: "no-store",
        signal: AbortSignal.timeout(10000),
        ...options

    });

    if (!response.ok) {

        throw new Error(
            "HTTP " + response.status
        );
    }

    return await response.json();
    });
}


// ======================================================
// Messages
// ======================================================

// Confirm deferred persistence without continuous polling.
async function confirmStored(element, label) {
    const waiting=label+' — enregistrement en cours…';
    element.textContent=waiting;
    for(let i=0;i<6;i++) {
        await new Promise(resolve=>setTimeout(resolve,700));
        if(element.textContent!==waiting)return;
        try {
            const state=await request('/api/system');
            if(element.textContent!==waiting)return;
            if(state.saveFailed){element.textContent=label+' — sauvegarde en échec.';return;}
            if(!state.savePending){element.textContent=label+' — enregistré.';return;}
        } catch(e) { /* retry bounded read, never repeat write */ }
    }
    if(element.textContent===waiting)element.textContent=label+' — sauvegarde non confirmée.';
}

function showMessage(text, error = false) {

    message.textContent = text;

    message.classList.toggle(
        "error",
        error
    );
}


// ======================================================
// System status
// ======================================================

let clockAnchor = null;
function tickLocalClock() {
    if (!clockAnchor) return;
    const sec=(clockAnchor.seconds+Math.floor((performance.now()-clockAnchor.at)/1000))%86400;
    const h=Math.floor(sec/3600),m=Math.floor(sec/60)%60;
    timeElement.textContent=[h,m,sec%60].map(n=>String(n).padStart(2,'0')).join(':');
}
setInterval(tickLocalClock,1000);
async function updateStatus() {
    if (window.WordclockLocal.busy || document.hidden) { setTimeout(updateStatus,5000); return; }
    try {

        const data =
            await request("/api/status");

        timeElement.textContent =
            data.timeValid
                ? data.time
                : "--:--:--";

        const full=data.timeValid&&/^(\d{2}):(\d{2}):(\d{2})$/.exec(data.time);
        clockAnchor=full?{seconds:Number(full[1])*3600+Number(full[2])*60+Number(full[3]),at:performance.now()}:null;
        const weatherPanel = document.getElementById('homeWeatherPanel');
        const wifiState = data.connected ? 'online' : 'offline';
        if (weatherPanel.dataset.wifiState !== wifiState) {
            weatherPanel.dataset.wifiState = wifiState;
            document.dispatchEvent(new Event('wordclock:wifi-state'));
        }
        statusElement.textContent = data.connected ? "Connectée au Wi-Fi" : "Hors ligne";
        statusElement.style.color = data.connected ? "var(--success)" : "var(--muted)";

    } catch (error) {

        statusElement.textContent =
            "Connexion perdue";

        statusElement.style.color =
            "var(--error)";

        clockAnchor=null;
        timeElement.textContent =
            "--:--:--";

    } finally {

        setTimeout(updateStatus, 5000);
    }
}


// ======================================================
// User controls
// ======================================================

let frontBrightness = 100;
let rearBrightness = 100;
const faceBrightnessHome = {front:document.getElementById('frontBrightnessHome'),rear:document.getElementById('rearBrightnessHome')};
function updateFaceBrightnessLabels(){
    for(const [face,value] of Object.entries({front:frontBrightness,rear:rearBrightness})){
        faceBrightnessHome[face].value=value;
        document.getElementById(face+'BrightnessHomeValue').textContent=value+' %';
    }
}
function setControlsEnabled(enabled) {
    document.getElementById("powerToggle").disabled = !enabled;

    frontColor.disabled = !enabled;

    rearColor.disabled = !enabled;

    brightness.disabled = !enabled;
    for(const control of Object.values(faceBrightnessHome))control.disabled=!enabled;

    harmony.disabled = !enabled;
    for (const c of Object.values(animationControls)) { c.effect.disabled = !enabled; c.speed.disabled = !enabled; }

    ambEl("effectsFields").disabled=!enabled;
    ambEl("transitionEnabled").disabled=!enabled;
    ambEl("transitionDuration").disabled=!enabled||!ambEl("transitionEnabled").checked;
    ambEl("effectsSave").disabled=!enabled||!themeDraft;
    ambEl("effectsCancel").disabled=!enabled||!themeDraft;
    const customized=themeDraft||!!themes.find(t=>t.index===activePreset)?.modified;
    ambEl("themeReset").hidden=!customized;
    ambEl("themeReset").disabled=!enabled||!customized;
    ambEl("themeResetAll").disabled=!enabled;
    ambEl("effectsTest").disabled=!enabled||themeDraft;
    themeList.querySelectorAll(".theme-card,.ambience-edit").forEach(button=>button.disabled=!enabled);
}

function updateBrightnessLabel() {
    updateFaceBrightnessLabels();

    document.getElementById("powerToggle").textContent=Number(brightness.value)===0?"Allumer":"Éteindre";
    if(Number(brightness.value)>0){lastBrightness=Number(brightness.value);try{localStorage.setItem("wordclock-last-brightness",String(lastBrightness));}catch(e){}}
    brightnessValue.textContent =

        Math.round(
            Number(brightness.value) / 255 * 100
        ) + " %";
}


// ======================================================
// Palette preview
// ======================================================

function readableTextColor(hex) {

    const rgb = parseInt(
        hex.replace("#", ""),
        16
    );

    const r = (rgb >> 16) & 255;

    const g = (rgb >> 8) & 255;

    const b = rgb & 255;

    const luminance =

        (r * 299 + g * 587 + b * 114) / 1000;

    return luminance > 155

        ? "#000000"

        : "#ffffff";
}

function setPreviewColor(element, color) {

    element.style.backgroundColor = color;

    element.style.color =
        readableTextColor(color);
}

function updatePalettePreview() {

    const rear = harmony.value === "manual"

        ? rearColor.value

        : effectiveRear;

    setPreviewColor(
        frontPreview,
        frontColor.value
    );

    setPreviewColor(
        rearPreview,
        rear
    );

    effectiveRearColor.style.backgroundColor =
        rear;

    effectiveRearColor.title =
        rear.toUpperCase();
}


// ======================================================
// Harmony controls
// ======================================================

function updateHarmonyControls() {

    const manual =
        harmony.value === "manual";

    manualRearRow.hidden = !manual;

    automaticRearRow.hidden = manual;

    harmonyDescription.textContent =
        harmonyDescriptions[harmony.value] || "";

    updatePalettePreview();
}


// ======================================================
// Synchronize controls
// ======================================================

function updateControls(data) {
    savedTheme={...data};activePreset=data.preset;
    if(!themeDraft){
        const b=decodeBehavior(data.frontBehavior);
        for(const [face,c] of Object.entries(animationControls)){
            c.effect.value=face==='front'&&b.spatial?b.spatial===1?'rainbow':'chase':data[face+'Effect']||'solid';
            c.speed.value=face==='front'&&b.spatial?b.spatialSpeed:data[face+'Speed']??50;
        }
        frontColor.value=data.front.toLowerCase();rearColor.value=data.rear.toLowerCase();harmony.value=data.harmony||'manual';
        effectiveRear=(data.effectiveRear||data.rear).toLowerCase();
        ambEl('effectsEnabled').checked=b.enabled;ambEl('effectsHourly').checked=b.hourlyColor;
        for(const k of ['transition','chime','duration','intensity'])ambEl('effects'+k[0].toUpperCase()+k.slice(1)).value=b[k];
        ambEl('transitionEnabled').checked=data.fadeDuration>0;
        if(data.fadeDuration>0)ambEl('transitionDuration').value=data.fadeDuration;
        updateAnimationControls();updateAmbienceLabels();updateHarmonyControls();
    }
    brightness.value=data.brightness;frontBrightness=data.frontBrightness??100;rearBrightness=data.rearBrightness??100;
    updateBrightnessLabel();updateActiveTheme();
}
function updateActiveTheme(){
    const selected=themes.find(t=>t.index===activePreset);
    activeTheme.textContent=selected?.name||'Chargement…';
    ambEl('homeTheme').textContent=activeTheme.textContent;
    ambEl('themeEditorTitle').textContent=selected?'Personnaliser '+selected.name:'Personnaliser le thème choisi';
    themeList.querySelectorAll('.theme-card').forEach(button=>{
        const t=themes.find(x=>x.id===button.dataset.id),active=!!selected&&selected.id===button.dataset.id;
        button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
        button.querySelector('.theme-state').textContent=(active?'Thème choisi':'Choisir')+(t?.modified?' · Personnalisé':'');
        button.parentElement.querySelector('.ambience-edit').hidden=!active;
    });
}

// ======================================================
// Theme library
// ======================================================

function renderThemeLibrary() {

    themeList.replaceChildren();

    for (const theme of themes) {

        const button =
            document.createElement("button");

        button.type = "button";

        button.className = "theme-card";

        button.dataset.id = theme.id;

        const preview =
            document.createElement("div");

        preview.className = "theme-preview";

        const v = window.WordclockStudioVisual;
        const f = v.rgb(theme.front);
        const offsets = {identical:0,complementary:180,'analogous-plus':30,'analogous-minus':-30,triadic:120};
        const r = theme.harmony && theme.harmony !== 'manual' ? v.rotate(f, offsets[theme.harmony] ?? 0) : v.rgb(theme.rear);
        const behavior=decodeBehavior(theme.frontBehavior),front=frontStyle(theme),rear=behavior.enabled?theme.rearEffect:'solid';
        const sample=document.createElement('div');sample.className='theme-animation-samples';
        const halo=document.createElement('div');halo.className='theme-halo-preview';
        const pixels=v.rearSample(halo);
        v.animateSample(halo,r,rear,theme.rearSpeed,pixels,20);
        v.matrixPreview(preview,8,25);
        v.animateSample(preview,f,front.effect,front.speed,[...preview.querySelectorAll('text')].map((node,i)=>({node,i})).filter(p=>p.node.classList.contains('lit')),121);
        sample.append(halo,preview);
        const effectLabel=document.createElement('span');effectLabel.className='theme-effect-label';
        effectLabel.textContent=behavior.enabled?[behavior.transition?transitionNames[behavior.transition]:'',behavior.chime?'Signal horaire':'',behavior.hourlyColor?'Couleur horaire':''].filter(Boolean).join(' · '):'Animations désactivées';
        const description=document.createElement('span');description.className='theme-description';description.textContent=theme.description||'';

        const name =
            document.createElement("span");

        name.className = "theme-name";

        name.textContent = theme.name;


        const colors =
            document.createElement("div");

        colors.className = "theme-colors";

        for (const color of [
            theme.front,
            theme.rear
        ]) {

            const dot =
                document.createElement("span");

            dot.className = "color-dot";

            dot.style.backgroundColor = color;

            colors.appendChild(dot);
        }

        button.append(
            sample,
            name,
            colors, description, effectLabel
        );
        const state=document.createElement("span");state.className="theme-state";button.append(state);

        button.addEventListener(
            "click",
            () => applyTheme(theme.id)
        );

        const tile=document.createElement('div');tile.className='library-tile';
        const edit=document.createElement('button');edit.type='button';edit.className='action-button ambience-edit';edit.textContent='Personnaliser';edit.hidden=true;edit.addEventListener('click',()=>{ambEl('themeEditor').open=true;ambEl('themeEditor').scrollIntoView({block:'start'});});
        tile.append(button,edit);themeList.appendChild(tile);
    }

    updateActiveTheme();

    setControlsEnabled(
        initialized && !applyingTheme
    );
}


// ======================================================
// Initialization
// ======================================================

async function initialize() {
    if (window.WordclockLocal.busy) { setTimeout(initialize,3000); return; }
    setControlsEnabled(false);

    try {

        const data =
            await request("/api/theme");

        if (!data.harmony || !data.frontEffect || !data.rearEffect || !Number.isInteger(data.preset) || !Number.isInteger(data.frontBehavior)) {

            throw new Error(
                "Firmware update required"
            );
        }

        updateControls(data);

        themes =
            await request("/api/themes?version=3&factoryOnly=1");

        initialized = true;

        renderThemeLibrary();

        setControlsEnabled(true);

        showMessage("");

    } catch (error) {

        showMessage(

            "Impossible de charger les réglages. Nouvelle tentative en cours…",

            true
        );

        setTimeout(initialize, 3000);
    }
}


// ======================================================
// Manual theme updates
// ======================================================

function sendTheme() {

    if (!initialized || applyingTheme) {

        return;
    }

    if (currentRequest) {

        pending = true;

        return;
    }

    pending = false;

    const requestRevision = revision;

    const params = new URLSearchParams({brightness:brightness.value,frontBrightness,rearBrightness});

    currentRequest = request(

        "/api/theme",

        {

            method: "POST",

            body: params

        }

    )

        .then(data => {

            // Ignore stale responses.

            if (
                requestRevision === revision &&
                !applyingTheme
            ) {

                updateControls(data);

                showMessage("Réglages modifiés"); void confirmStored(message,"Réglages modifiés");
            }
        })

        .catch(error => {

            if (requestRevision === revision) {

                showMessage(

                    "Impossible d'appliquer les réglages.",

                    true
                );
            }
        })

        .finally(() => {

            currentRequest = null;

            if (pending && !applyingTheme) {

                sendTheme();
            }
        });
}

function scheduleThemeUpdate() {

    revision++;
    showMessage("Modification en cours…");
    updateAnimationControls();

    updateBrightnessLabel();

    updateHarmonyControls();

    clearTimeout(themeTimer);

    themeTimer = setTimeout(
        sendTheme,
        100
    );
}


// ======================================================
// Apply predefined theme
// ======================================================

async function applyTheme(id) {

    if (applyingTheme || !initialized) {

        return false;
    }

    if(themeDraft){await ambienceAction('save');if(themeDraft)return false;}
    clearTimeout(themeAutoTimer);
    themeDraft=false;
    applyingTheme = true;

    revision++;

    clearTimeout(themeTimer);

    pending = false;

    setControlsEnabled(false);

    if (currentRequest) {

        await currentRequest;
    }

    try {

        // Preserve the latest brightness.

        await request(

            "/api/theme",

            {

                method: "POST",

                body: new URLSearchParams({

                    brightness: brightness.value,frontBrightness,rearBrightness

                })

            }
        );

        const levels={frontBrightness,rearBrightness};
        let data = await request(

            "/api/themes/apply",

            {

                method: "POST",

                body: new URLSearchParams({
                    id
                })

            }
        );

        // Factory presets store face levels. Restore the user's home controls.
        if(data.frontBrightness!==levels.frontBrightness||data.rearBrightness!==levels.rearBrightness){
            data=await request('/api/theme',{method:'POST',body:new URLSearchParams(levels)});
        }
        updateControls(data);

        ambEl('effectsMessage').textContent='';
        ambEl("themeLibraryMessage").textContent="Thème choisi : "+(themes.find(t=>t.index===activePreset)?.name||"");
        showMessage("Thème appliqué"); void confirmStored(message,"Thème appliqué");
        return true;

    } catch (error) {

        ambEl("themeLibraryMessage").textContent="Impossible de choisir ce thème. Réessayez.";
        showMessage(

            "Impossible d'appliquer le thème.",

            true
        );

        try {

            const data =
                await request("/api/theme");

            updateControls(data);

        } catch (syncError) {

            console.error(syncError);
        }

        return false;

    } finally {

        applyingTheme = false;

        setControlsEnabled(true);
    }
}


// ======================================================
// Event listeners
// ======================================================

frontColor.addEventListener(

    "input",

    markThemeDraft

);

rearColor.addEventListener(

    "input",

    markThemeDraft

);

brightness.addEventListener(

    "input",

    scheduleThemeUpdate

);

for(const [face,control] of Object.entries(faceBrightnessHome))control.addEventListener('input',()=>{
    if(face==='front')frontBrightness=Number(control.value);else rearBrightness=Number(control.value);
    scheduleThemeUpdate();
});

harmony.addEventListener(

    "change",

    markThemeDraft

);


// ======================================================
// Start
// ======================================================

let lastBrightness=8;
try {const n=Number(localStorage.getItem('wordclock-last-brightness'));if(Number.isInteger(n)&&n>0&&n<=255)lastBrightness=n;}catch(e){}
const powerToggle=document.getElementById('powerToggle');
powerToggle.addEventListener('click',()=>{brightness.value=Number(brightness.value)?0:lastBrightness;scheduleThemeUpdate();});
// Defer initialization until all deferred scripts have executed.
document.addEventListener('DOMContentLoaded',()=>{
    const v=window.WordclockStudioVisual, el=document.querySelector('.home-preview');
    v.matrixPreview(el,-1,-1);
    const cells=[...el.querySelectorAll('text')];
    const mode=document.getElementById('homeDisplayMode'), note=document.getElementById('homePreviewNote');
    const weatherStatus=document.getElementById('homeWeatherStatus');
    const modes=['Thème choisi','Mode météo actif','Mode nuit','Programmation en cours','Aperçu temporaire','Mise à l’heure','Horloge éteinte'];
    const notes=['Votre thème habituel est affiché.','Les couleurs suivent la météo.','Le mode nuit adapte la lumière.','Une programmation adapte votre horloge.','Un aperçu est affiché temporairement.','L’horloge attend de connaître l’heure.','La lumière de l’horloge est éteinte.'];
    const weatherNotes=['L’éclairage météo est désactivé.','La météo adapte les couleurs.','L’éclairage météo est activé. En attente des données.','L’éclairage météo est activé, mais son intensité est à 0 %.','L’éclairage météo est activé, mais ne modifie pas l’affichage pour le moment.'];
    const zones=['à l’arrière','à l’avant','sur les deux faces'];
    let failures=0, lastFlash=0, flashTimer=null, currentRear=[];
    const reducedMotion=typeof window.matchMedia==='function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // PCB seen from the front: mirror X relative to the physical rear view.
    const rearXY=Array.from({length:20},(_,i)=>{const t=10+(i%5)*20;return [[100-t,100],[0,100-t],[t,0],[100,t]][Math.floor(i/5)];});
    const screen=c=>v.css(c.map(n=>255*Math.pow(n/255,0.42)));
    function paintRear(rear){
        const off=rear.every(c=>!c.some(Boolean));
        el.classList.toggle('rear-off',off);
        el.style.boxShadow='none';
        el.style.setProperty('--live-rear',off?'none':rear.map((c,i)=>{
            const [x,y]=rearXY[i];return c.some(Boolean)?`radial-gradient(circle 40px at calc(${x}% + ${46-x*.92}px) calc(${y}% + ${46-y*.92}px),${screen(c)} 0%,transparent 100%)`:null;
        }).filter(Boolean).join(','));
    }
    function stopFlash(){if(flashTimer!==null){clearTimeout(flashTimer);flashTimer=null;}}
    function paint(d){
        if(!Number.isInteger(d.mode)||!modes[d.mode]||!Number.isInteger(d.weather)||!weatherNotes[d.weather]||!Number.isInteger(d.zone)||!zones[d.zone]||!(/^[0-9a-f]{846}$/.test(d.pixels)))throw Error('Affichage indisponible');
        // Show the device's RGB values with a screen gamma adjustment; no browser priority calculation.
        const colors=d.pixels.match(/.{6}/g).map(h=>v.rgb('#'+h));
        for(let i=0;i<121;i++){
            const lit=colors[i].some(Boolean),cell=cells[i];
            cell.classList.toggle('lit',lit);
            cell.style.fill=lit?screen(colors[i]):'';
            cell.style.filter=lit?'drop-shadow(0 0 1px '+screen(colors[i])+')':'';
        }
        currentRear=colors.slice(121);
        el.classList.remove('front-off','rear-off');
        if(d.mode!==1){stopFlash();lastFlash=0;}
        if(!reducedMotion && d.mode===1 && Number.isInteger(d.flashId) && d.flashId>0 && d.flashId!==lastFlash && Number.isInteger(d.flashAge) && d.flashAge<1200 && /^[0-9a-f]{120}$/.test(d.flashRear||'')){
            lastFlash=d.flashId;stopFlash();
            paintRear(d.flashRear.match(/.{6}/g).map(h=>v.rgb('#'+h)));
            flashTimer=setTimeout(()=>{flashTimer=null;paintRear(currentRear);},300);
        }else if(flashTimer===null)paintRear(currentRear);
        const label=modes[d.mode];
        mode.textContent=label;
        mode.dataset.active=String(d.mode===1||d.mode===2||d.mode===3);
        note.textContent=(d.mode===1?'Les couleurs suivent la météo '+zones[d.zone]+'.':notes[d.mode])+(d.capped?' Luminosité limitée par une programmation.':'');
        weatherStatus.textContent=document.getElementById('homeWeatherPanel').dataset.wifiState==='offline'?'Actualisation météo indisponible hors connexion.':(d.weather===1?(d.mode===2?'La météo reste active sous les limites du mode nuit.':'La météo adapte les couleurs '+zones[d.zone]+'.'):d.weather===4&&d.mode===2?'Activée, mais non visible pendant le mode nuit.':d.weather===4&&d.mode===3?'Activée, en pause pendant la programmation.':weatherNotes[d.weather]);
        document.getElementById('homeWeatherPanel').dataset.liveWeather=String(d.weather===1);
    }
    async function poll(){
        let delay=1500;
        try{
            if(!document.hidden&&!document.getElementById('homeView').hidden&&!window.WordclockLocal.busy){
                const d=await request('/api/display',{signal:AbortSignal.timeout(3000)});
                if(!window.WordclockLocal.busy&&!document.getElementById('homeView').hidden){paint(d);failures=0;delay=d.animated?(d.mode===1?400:600):1500;}
            }else{stopFlash();}
        }catch(e){
            if(++failures>=2){stopFlash();lastFlash=0;currentRear=Array.from({length:20},()=>[0,0,0]);paintRear(currentRear);mode.textContent='Aperçu indisponible';mode.dataset.active='false';note.textContent='Impossible de lire l’affichage actuel. Nouvelle tentative automatique.';weatherStatus.textContent=document.getElementById('homeWeatherPanel').dataset.wifiState==='offline'?'Actualisation météo indisponible hors connexion.':'État de l’affichage momentanément indisponible.';document.getElementById('homeWeatherPanel').dataset.liveWeather='false';cells.forEach(c=>{c.classList.remove('lit');c.style.fill='';c.style.filter='';});el.classList.add('rear-off');}
            delay=3000;
        }finally{setTimeout(poll,delay);}
    }
    setTimeout(poll,1200);updateStatus();initialize();
});

function updateAmbienceLabels(){
    ambEl('effectsDurationValue').textContent=(Number(ambEl('effectsDuration').value)/1000).toLocaleString('fr-CH')+' s';
    ambEl('effectsIntensityValue').textContent=ambEl('effectsIntensity').value+' %';
    ambEl('transitionValue').textContent=ambEl('transitionEnabled').checked?(Number(ambEl('transitionDuration').value)/1000).toLocaleString('fr-CH')+' s':'Instantané';
    ambEl('effectsState').textContent=themeDraft?'Enregistrement automatique en attente…':ambEl('effectsEnabled').checked?'Les animations sont activées.':'Les animations sont désactivées.';
}
function markThemeDraft(){if(!initialized||applyingTheme)return;themeDraft=true;updateAnimationControls();updateHarmonyControls();updateAmbienceLabels();setControlsEnabled(true);ambEl('effectsMessage').textContent='Enregistrement automatique…';clearTimeout(themeAutoTimer);themeAutoTimer=setTimeout(()=>{if(themeDraft&&!applyingTheme)ambienceAction('save');},650);}
function editorValues(){
    const front=animationControls.front.effect.value,spatial=front==='rainbow'?1:front==='chase'?2:0;
    return {front:frontColor.value,rear:rearColor.value,harmony:harmony.value,frontEffect:spatial?'solid':front,frontSpeed:spatial?50:animationControls.front.speed.value,rearEffect:animationControls.rear.effect.value,rearSpeed:animationControls.rear.speed.value,
        enabled:ambEl('effectsEnabled').checked?1:0,hourlyColor:ambEl('effectsHourly').checked?1:0,transition:ambEl('effectsTransition').value,chime:ambEl('effectsChime').value,spatial,spatialSpeed:spatial?animationControls.front.speed.value:50,duration:ambEl('effectsDuration').value,intensity:ambEl('effectsIntensity').value,fadeDuration:ambEl('transitionEnabled').checked?ambEl('transitionDuration').value:0};
}
async function ambienceAction(action){
    if(!initialized||applyingTheme)return;
    const selected=themes.find(t=>t.index===activePreset);if(!selected)return;
    if(action==='reset'&&!confirm('Rétablir les couleurs et les animations d’origine de '+selected.name+' ?'))return;
    if(action==='reset-all'&&!confirm('Effacer toutes les personnalisations de thèmes ? Vos autres réglages seront conservés.'))return;
    clearTimeout(themeAutoTimer);
    const msg=ambEl(action==='reset-all'?'themeResetAllMessage':'effectsMessage');
    const params={action,id:selected.id,...(action==='save'?editorValues():{})};
    applyingTheme=true;revision++;clearTimeout(themeTimer);pending=false;setControlsEnabled(false);msg.textContent='Enregistrement…';
    try{
        if(currentRequest)await currentRequest;
        await request('/api/theme',{method:'POST',body:new URLSearchParams({brightness:brightness.value,frontBrightness,rearBrightness})});
        const data=await request('/api/themes/personalize',{method:'POST',headers:{'X-Wordclock-Action':'ambience'},body:new URLSearchParams(params)});
        themeDraft=false;updateControls(data);await refreshThemeLibrary();
        msg.textContent=action==='save'?'Thème enregistré.':action==='reset'?'Thème d’origine rétabli.':'Tous les thèmes d’origine sont rétablis.';
    }catch(e){msg.textContent='Action non confirmée. Réessayez ou rechargez la page.';}
    finally{applyingTheme=false;updateAmbienceLabels();setControlsEnabled(true);}
}
for(const c of Object.values(animationControls)){c.effect.addEventListener('change',markThemeDraft);c.speed.addEventListener('input',markThemeDraft);}
for(const key of ['effectsEnabled','effectsHourly','effectsTransition','effectsChime','effectsDuration','effectsIntensity','transitionEnabled','transitionDuration'])ambEl(key).addEventListener('input',markThemeDraft);
ambEl('effectsSave').addEventListener('click',()=>ambienceAction('save'));
ambEl('effectsCancel').addEventListener('click',()=>{if(savedTheme&&!applyingTheme){clearTimeout(themeAutoTimer);themeDraft=false;updateControls(savedTheme);ambEl('effectsMessage').textContent='Modifications annulées.';setControlsEnabled(true);}});
ambEl('themeReset').addEventListener('click',()=>ambienceAction('reset'));
ambEl('themeResetAll').addEventListener('click',()=>ambienceAction('reset-all'));
ambEl('effectsTest').addEventListener('click',async()=>{if(themeDraft||applyingTheme)return;try{await request('/api/animations/test',{method:'POST',headers:{'X-Wordclock-Action':'animations'},body:new URLSearchParams({kind:ambEl('effectsTestKind').value})});ambEl('effectsMessage').textContent='Effet lancé sur l’horloge.';}catch(e){ambEl('effectsMessage').textContent='Test indisponible. Vérifiez que l’horloge est allumée et que les animations sont activées.';}});

async function refreshThemeLibrary() {
    themes = await request("/api/themes?version=3&factoryOnly=1");
    renderThemeLibrary();
}

// Browser-local appearance, independent of device settings.
const appearanceToggle=document.getElementById('appearanceToggle');
function setAppearance(dark){document.documentElement.dataset.appearance=dark?'dark':'light';appearanceToggle.textContent=dark?'Mode clair':'Mode sombre';appearanceToggle.setAttribute('aria-pressed',String(dark));}
let darkAppearance=true;try{darkAppearance=localStorage.getItem('wordclock-appearance')!=='light';}catch(e){}
setAppearance(darkAppearance);
appearanceToggle.addEventListener('click',()=>{darkAppearance=!darkAppearance;setAppearance(darkAppearance);try{localStorage.setItem('wordclock-appearance',darkAppearance?'dark':'light');}catch(e){}});

// Device-wide physical face color. Preview only; never changes theme data.
(()=>{
 const fields=document.getElementById('faceFields'), picker=document.getElementById('facePicker'), msg=document.getElementById('faceMessage'), presets=document.getElementById('facePresets');
 const sample=document.getElementById('faceSample');
 const colors=[['Noir','#151515'],['Blanc','#F5F5F5'],['Anthracite','#454545'],['Gris','#909090'],['Rouge','#A13835'],['Bleu','#304D70'],['Vert','#536B49'],['Terracotta','#B46B50']];
 let saved='#151515',busy=false;
 function paint(el,c){const rgb=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));const l=rgb[0]*.299+rgb[1]*.587+rgb[2]*.114;const v=rgb.map(n=>Math.round(n*.78+(l>135?0:255)*.22));el.style.setProperty('--face-color',c);el.style.setProperty('--face-unlit',`rgb(${v.join(',')})`);}
 function draft(c){picker.value=c;paint(sample,c);for(const b of presets.children)b.setAttribute('aria-pressed',String(b.dataset.color.toLowerCase()===c.toLowerCase()));}
 function apply(c){saved=c;paint(document.documentElement,c);draft(c);}
 for(const [name,c] of colors){const b=document.createElement('button');b.type='button';b.dataset.color=c;const sw=document.createElement('span');sw.className='face-swatch';sw.style.background=c;b.append(sw,document.createTextNode(name));b.addEventListener('click',()=>{draft(c);saveFace();});presets.append(b);}
 picker.addEventListener('input',()=>draft(picker.value));
 async function load(){try{const data=await request('/api/appearance');if(!/^#[0-9a-f]{6}$/i.test(data.faceColor))throw Error('Invalid color');apply(data.faceColor);fields.disabled=false;msg.textContent='';}catch(e){msg.textContent='Apparence indisponible. Nouvelle tentative…';setTimeout(load,3000);}}
 picker.addEventListener('change',saveFace);
 async function saveFace(){if(busy)return;busy=true;fields.disabled=true;try{const data=await request('/api/appearance',{method:'POST',body:new URLSearchParams({faceColor:picker.value})});apply(data.faceColor);void confirmStored(msg,'Couleur appliquée');}catch(e){draft(saved);msg.textContent='Échec de la modification';}finally{busy=false;fields.disabled=false;}}
 function init(){
    try { window.WordclockStudioVisual.matrixPreview(sample); }
    catch (error) { console.error('Face preview initialization failed', error); }
    load();
 }
 // Deferred scripts execute while readyState is interactive, before DOMContentLoaded.
 document.addEventListener('DOMContentLoaded', init, {once:true});
})();


(() => {
    document.addEventListener("DOMContentLoaded", () => {
        const el = id => document.getElementById(id);
        const change = el("wifiChange"), forget = el("wifiForget"), message = el("wifiMessage");
        const form = el("wifiAuthForm"), password = el("wifiPassword"), retry = el("wifiRetry");
        const submit = el("wifiSubmit"), cancel = el("wifiCancel");
        const welcome = el("offlineWelcome"), connect = el("offlineConnect"), manual = el("offlineManual");
        let busy = false, reading = false, available = false, pending = "";
        let manualChosen = false;
        const compact = el("offlineCompact");
        function enable() { connect.disabled = change.disabled = forget.disabled = busy || !!pending || !available; }
        async function refresh() {
            if (busy || reading || pending) return;
            reading = true; retry.hidden = true;
            try {
                const data = await request("/api/wifi");
                el("wifiSsid").textContent = data.ssid || "—";
                el("wifiIp").textContent = data.ip;
                el("wifiHost").textContent = data.connected ? data.hostname : "—";
                el("wifiState").textContent = data.connected ? "Connectée" : data.offlineAP ? "Accès direct (sans routeur)" : "Déconnectée";
                available = !!(data.connected || data.offlineAP);
                const offline = data.offlineAP && !data.connected;
                if (!offline) manualChosen = false;
                welcome.hidden = !offline;
                compact.hidden = !manualChosen;
                el("offlineChoices").hidden = manualChosen;
            } catch (_) { el("wifiState").textContent = "Indisponible"; available = false; retry.hidden = false; }
            finally { reading = false; enable(); }
        }
        function open(action) {
            if (busy || pending || !available) return;
            pending = action; password.value = ""; password.required = action === "forget";
            el("wifiAuthHint").textContent = action === "forget" ? "Effacer les identifiants Wi-Fi et redémarrer ? Les thèmes sont conservés." : "Ouvrir le portail Wi-Fi ? Cette interface sera temporairement inaccessible. Sans mot de passe administrateur configuré, laissez ce champ vide.";
            message.textContent = ""; form.hidden = false; enable(); password.focus();
        }
        cancel.addEventListener("click", () => {
            if (busy) return;
            pending = ""; password.value = ""; form.hidden = true; message.textContent = ""; enable(); refresh();
        });
        form.addEventListener("submit", async event => {
            event.preventDefault();
            if (busy || !pending || !form.checkValidity()) return;
            const action = pending;
            busy = true; enable(); submit.disabled = cancel.disabled = password.disabled = true;
            message.textContent = "Envoi de la demande…";
            try {
                const token = btoa(Array.from(new TextEncoder().encode("admin:" + password.value), b => String.fromCharCode(b)).join(""));
                password.value = "";
                await request("/api/wifi", {method:"POST", credentials:"omit", headers:{"X-Wordclock-Action":"wifi", Authorization:"Basic " + token}, body:new URLSearchParams({action})});
                form.hidden = true; pending = "";
                message.textContent = "Commande acceptée. Connecte-toi à Wordclock-Setup (mot de passe : Wordclock123), puis ouvre http://192.168.4.1. Après configuration, recharge cette page.";
            } catch (err) {
                busy = false;
                message.textContent = err.message === "HTTP 401" ? "Mot de passe administrateur incorrect. Réessayez." : "Commande non confirmée : " + err.message + ". Vérifie si le portail est apparu avant de réessayer.";
            } finally { password.value = ""; submit.disabled = cancel.disabled = password.disabled = false; enable(); }
        });
        function openGeneral() {
            el("settingsTab").click();
            document.querySelector('[data-settings="general"]').click();
        }
        connect.addEventListener("click", () => {
            if (connect.disabled) return;
            openGeneral(); open("change");
            form.scrollIntoView({block:"center"});
        });
        el("offlineExpand").addEventListener("click", () => {
            manualChosen = false; compact.hidden = true; el("offlineChoices").hidden = false;
        });
        manual.addEventListener("click", () => {
            manualChosen = true; compact.hidden = false; el("offlineChoices").hidden = true;
            openGeneral(); el("clockPanel").scrollIntoView({block:"start"});
        });
        change.addEventListener("click", () => open("change"));
        forget.addEventListener("click", () => open("forget"));
        retry.addEventListener("click", refresh);
        el("settingsTab").addEventListener("click", refresh);
        el("homeTab").addEventListener("click", refresh);
        refresh();
    });
})();

// Local access and browser shortcut guidance (works on plain HTTP).
document.addEventListener('DOMContentLoaded', () => {
    const el = id => document.getElementById(id);
    const host = el('accessHost'), ip = el('accessIp'), message = el('accessMessage');
    if (!host || !ip || !message) return;
    async function copy(field) {
        if (!field.value) return;
        try {
            if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(field.value);
            else { field.focus(); field.select(); field.setSelectionRange(0, field.value.length); if (!document.execCommand('copy')) throw new Error('copy'); }
            message.textContent = 'Adresse copiée.';
        } catch (_) { field.focus(); field.select(); message.textContent = 'Adresse sélectionnée : copiez-la manuellement.'; }
    }
    el('copyHost').addEventListener('click', () => copy(host));
    el('copyIp').addEventListener('click', () => copy(ip));
    async function refreshAccess() {
        try {
            const data = await request('/api/wifi');
            ip.value = (data.connected || data.offlineAP) && /^\d{1,3}(\.\d{1,3}){3}$/.test(data.ip) ? 'http://' + data.ip + '/' : '';
        } catch (_) { ip.value = ''; }
        el('copyIp').disabled = !ip.value;
    }
    const platform = el('accessPlatform');
    const help = {android: 'Dans Chrome, ouvrez le menu ⋮ puis Ajouter à l’écran d’accueil (ou Créer un raccourci), et confirmez.',ios: 'Dans Safari, ouvrez Partager, puis Sur l’écran d’accueil et confirmez.',windows: 'Dans Chrome, recherchez Créer un raccourci dans le menu. Sinon, sur le bureau Windows, clic droit > Nouveau > Raccourci et saisissez http://wordclock.local/.'};
    platform.value = /Android/i.test(navigator.userAgent) ? 'android' : /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios' : 'windows';
    function updateHelp() { el('accessHelp').textContent = help[platform.value]; }
    platform.addEventListener('change', updateHelp); updateHelp();
    el('settingsTab').addEventListener('click', refreshAccess);
    refreshAccess();
});


// Clock control: UTC epoch for phone sync; manual date interpreted in the clock timezone.
document.addEventListener('DOMContentLoaded', () => {
    const el = id => document.getElementById(id);
    const phone = el('clockPhone'), manual = el('clockManual'), apply = el('clockApply');
    const source = el('clockSource'), message = el('clockMessage');
    let busy = false;
    function show(data, fill) {
        source.textContent = !data.valid ? 'Heure non réglée' : 'Source : ' + ({ntp:'Internet (NTP)',manual:'Réglage local',unknown:'Non déterminée'}[data.source] || 'Non déterminée');
        if (fill && document.activeElement !== manual) manual.value = data.local || '';
    }
    function lock(value) { phone.disabled = manual.disabled = apply.disabled = value; }
    async function refresh() {
        if (busy) return;
        try { show(await request('/api/clock'), true); lock(false); }
        catch (_) { source.textContent = 'Réglage de l’heure indisponible'; lock(true); }
    }
    async function save(fields) {
        if (busy) return;
        busy = true; lock(true);
        try {
            show(await request('/api/clock',{method:'POST',headers:{'X-Wordclock-Action':'clock'},body:new URLSearchParams(fields)}),true);
            message.textContent = 'Heure synchronisée.';
        } catch (e) { message.textContent = 'Réglage non confirmé : '+e.message; }
        finally { busy = false; lock(false); }
    }
    phone.addEventListener('click', () => save({epoch:String(Math.floor(Date.now()/1000))}));
    apply.addEventListener('click', () => {
        const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(manual.value);
        if (!m || !manual.checkValidity()) { message.textContent = 'Date ou heure invalide.'; return; }
        const [_,year,month,day,hour,minute,second='00'] = m;
        save({year,month,day,hour,minute,second});
    });
    el('settingsTab').addEventListener('click', refresh);
    refresh();
});

// Automation configuration is fetched only when Settings is opened.
(() => {
    const el=id=>document.getElementById(id), fields=el('rulesFields'), msg=el('rulesMessage');
    const effects=transitionNames.slice(1);
    const keys=['start','end','days','month','day','action','value'];
    let rules=null,selected=null,dirty=false,busy=false;
    const list=el('rulesList'), add=el('rulesAdd');
    const option=(text,value)=>{const o=document.createElement('option');o.textContent=text;o.value=value;return o;};
    ['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'].forEach((name,i)=>{const label=document.createElement('label'), input=document.createElement('input');input.type='checkbox';input.id='ruleDay'+i;label.append(input,document.createTextNode(name));el('ruleDays').append(label);});
    function valid(r){if(!r||!keys.every(k=>Number.isInteger(r[k])))return false;const {start,end,days,month,day,action,value}=r;return start>=0&&start<1440&&end>=0&&end<1440&&days>=1&&days<=127&&month>=0&&month<=12&&day>=0&&day<=31&&(!month||!day||day<=[0,31,29,31,30,31,30,31,31,30,31,30,31][month])&&value>=0&&value<=255&&(action===0||(action===1&&value<themes.length&&start!==end)||(action===2&&value<=100&&start!==end)||(action===3&&value>=1&&value<=effects.length&&start===end));}
    function validate(list){if(!Array.isArray(list)||list.length!==16||!list.every(valid))throw Error('Configuration invalide');return list.map(r=>Object.fromEntries(keys.map(k=>[k,r[k]])));}
    function decode(hex){if(typeof hex!=='string'||!/^([0-9a-f]{18}){16}$/i.test(hex))throw Error('Réponse invalide');const bytes=hex.match(/../g).map(x=>parseInt(x,16));return validate(Array.from({length:16},(_,i)=>{const b=bytes.slice(i*9,i*9+9);return {start:b[0]+256*b[1],end:b[2]+256*b[3],days:b[4],month:b[5],day:b[6],action:b[7],value:b[8]};}));}
    function encode(list){return validate(list).flatMap(r=>[r.start&255,r.start>>8,r.end&255,r.end>>8,r.days,r.month,r.day,r.action,r.value]).map(b=>b.toString(16).padStart(2,'0')).join('');}
    function time(n){return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
    function minute(id){const v=el(id).value;if(!/^\d{2}:\d{2}$/.test(v))throw Error('Heure invalide');const [h,m]=v.split(':').map(Number);return h*60+m;}
    function actions(value){const action=Number(el('ruleAction').value);el('ruleEndRow').hidden=action===3;el('ruleValueRow').hidden=action===2;el('ruleCapRow').hidden=action!==2;el('ruleValue').replaceChildren(...(action===3?effects:themes.map(t=>t.name)).map((x,i)=>option(x,i+(action===3?1:0))));if(value!==undefined)el('ruleValue').value=value;}
    const empty=()=>({start:1080,end:1320,days:127,month:0,day:0,action:0,value:0});
    function daysText(days){return ({127:'Tous les jours',62:'En semaine',65:'Le week-end'})[days]||['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'].filter((_,i)=>days&(1<<i)).join(', ');}
    function showList(){list.replaceChildren();if(!rules)return;let count=0;rules.forEach((r,i)=>{if(!r.action)return;count++;const card=document.createElement('article');card.className='rule-card';const title=document.createElement('strong');title.textContent=r.action===1?themes[r.value]?.name:r.action===2?'Luminosité maximale : '+r.value+' %':effects[r.value-1];const detail=document.createElement('p');detail.className='muted';detail.textContent=(r.action===3?time(r.start):time(r.start)+' – '+time(r.end))+' · '+daysText(r.days)+(r.month?' · Mois '+r.month:'')+(r.day?' · Jour '+r.day:'');const buttons=document.createElement('div');buttons.className='rule-buttons';for(const [name,fn] of [['Modifier',()=>edit(i)],['Supprimer',()=>{if(confirm('Supprimer cette programmation ?'))run(()=>persist(rules.map((x,j)=>j===i?empty():x)));}]]){const b=document.createElement('button');b.type='button';b.className='action-button';b.textContent=name;b.disabled=busy||selected!==null;b.addEventListener('click',fn);buttons.append(b);}card.append(title,detail,buttons);list.append(card);});if(!count){const p=document.createElement('p');p.className='muted';p.textContent='Aucune programmation. Ajoutez par exemple une ambiance du soir.';list.append(p);}add.disabled=busy||selected!==null||rules.every(r=>r.action);}
    function edit(i){if(busy||selected!==null)return;selected=i;const r=rules[i].action?rules[i]:{...empty(),action:1};el('ruleLegend').textContent=rules[i].action?'Modifier la programmation':'Nouvelle programmation';el('ruleAction').value=r.action;el('ruleStart').value=time(r.start);el('ruleEnd').value=time(r.end);el('ruleMonth').value=r.month;el('ruleDay').value=r.day;el('ruleCap').value=r.action===2?r.value:50;for(let j=0;j<7;j++)el('ruleDay'+j).checked=!!(r.days&(1<<j));el('rulePreset').value=[127,62,65].includes(r.days)?String(r.days):'custom';el('ruleDays').hidden=el('rulePreset').value!=='custom';el('ruleDateMode').value=r.month||r.day?'custom':'any';el('ruleDateFields').hidden=el('ruleDateMode').value==='any';actions(r.value);fields.hidden=false;fields.disabled=false;dirty=true;showList();msg.textContent='Brouillon — non enregistré.';}
    function close(){selected=null;dirty=false;fields.hidden=true;showList();}
    function capture(){const action=Number(el('ruleAction').value),start=minute('ruleStart');let days=0;for(let i=0;i<7;i++)if(el('ruleDay'+i).checked)days|=1<<i;const any=el('ruleDateMode').value==='any';const r={start,end:action===3?start:minute('ruleEnd'),days,month:any?0:Number(el('ruleMonth').value),day:any?0:Number(el('ruleDay').value),action,value:action===2?Number(el('ruleCap').value):Number(el('ruleValue').value)};if(!valid(r))throw Error('Vérifiez les jours, les dates et les heures (début et fin différents).');return r;}
    async function run(work){if(busy)return;busy=true;fields.disabled=true;showList();try{await work();}catch(e){msg.textContent=e.message;}finally{busy=false;fields.disabled=!rules||selected===null;showList();}}
    async function persist(next){const wire=encode(next);msg.textContent='Enregistrement en cours…';const r=await request('/api/automations',{method:'POST',headers:{'X-Wordclock-Action':'automations'},body:new URLSearchParams({rules:wire})});const saved=decode(r.rules);if(encode(saved)!==wire)throw Error('Enregistrement non confirmé.');rules=saved;close();msg.textContent='Programmations enregistrées.';}
    document.addEventListener('wordclock:settings-section',e=>{if(e.detail==='rules'&&!dirty)run(async()=>{if(!themes.length)await refreshThemeLibrary();const r=await request('/api/automations');if(r.version!==1)throw Error('Version incompatible');rules=decode(r.rules);close();msg.textContent='';});});
    add.addEventListener('click',()=>{if(rules)edit(rules.findIndex(r=>!r.action));});
    el('ruleAction').addEventListener('change',()=>{actions();if(Number(el('ruleAction').value)!==3&&el('ruleStart').value&&el('ruleStart').value===el('ruleEnd').value)el('ruleEnd').value=time((minute('ruleStart')+60)%1440);});
    el('rulePreset').addEventListener('change',()=>{const v=el('rulePreset').value;el('ruleDays').hidden=v!=='custom';if(v!=='custom')for(let i=0;i<7;i++)el('ruleDay'+i).checked=!!(Number(v)&(1<<i));});
    el('ruleDateMode').addEventListener('change',()=>{el('ruleDateFields').hidden=el('ruleDateMode').value==='any';});
    el('rulesSave').addEventListener('click',()=>run(async()=>{const r=capture();await persist(rules.map((x,i)=>i===selected?r:x));}));
    el('rulesCancel').addEventListener('click',()=>{if(!busy){close();msg.textContent='Modifications annulées.';}});

})();

// Settings navigation, no additional API traffic for local previews.
document.addEventListener('DOMContentLoaded',()=>{
    const el=id=>document.getElementById(id), buttons=[...document.querySelectorAll('[data-settings]')];
    let section='general';
    function open(key){section=key;for(const b of buttons){const active=b.dataset.settings===key;b.setAttribute('aria-pressed',String(active));el('settings-'+b.dataset.settings).hidden=!active;}document.dispatchEvent(new CustomEvent('wordclock:settings-section',{detail:key}));}
    buttons.forEach(b=>b.addEventListener('click',()=>open(b.dataset.settings)));
    el('settingsTab').addEventListener('click',()=>open(section));
    const v=window.WordclockStudioVisual, preview=el('effectPreview'), setTime=v.matrixPreview(preview,8,25), cells=[...preview.querySelectorAll('text')];
    let start=performance.now(), last=0, lastFrame='';
    const reset=()=>{start=performance.now();lastFrame='';};
    el('themeEditor').addEventListener('toggle',reset);
    el('effectReplay').addEventListener('click',reset);
    el('effectsFields').addEventListener('input',reset);
    function draw(now){
        if(!document.hidden&&!el('libraryView').hidden&&el('themeEditor').open&&now-last>33){
            last=now;const select=el('effectsTransition'),kind=Number(select.value),duration=Number(el('effectsDuration').value)||2500, strength=Number(el('effectsIntensity').value)/100;
            const t=Math.min(1,Math.max(0,(now-start)/duration)),p=t*255, wave=(d,w)=>Math.max(0,1-d/w), ease=x=>x*x*(3-2*x);
            const frame=[kind,Math.round(p),strength,frontColor.value].join(':');if(frame===lastFrame){requestAnimationFrame(draw);return;}lastFrame=frame;
            setTime(8,25);preview.style.setProperty('--front',frontColor.value);
            el('effectPreviewName').textContent=select.selectedOptions[0]?.textContent+' — simulation locale, sans action sur l’horloge';
            const envelope=ease(Math.min(1,t*8,(1-t)*8));
            cells.forEach((c,i)=>{const x=i%11,y=Math.floor(i/11),r=Math.abs(x-5)+Math.abs(y-5),hash=(i*73+19)%117;let a=0,reveal=1;
                if(i<117&&t<1){switch(kind){case 1:reveal=ease(t);break;case 2:a=wave(Math.abs(x*24-p),48);break;case 3:{const h=(Math.floor(p*13/256)+x*7)%14;a=h>=y&&h-y<3?(3-h+y)/3:0;break;}case 4:reveal=ease(Math.max(0,Math.min(1,(t*141-i)/24)));break;case 5:a=wave(Math.abs(r*24-p),48);break;case 7:reveal=ease(Math.max(0,Math.min(1,(t*141-hash)/24)));break;case 8:a=wave(Math.abs((x+y)*12-p),42);break;case 9:a=wave(Math.abs(x*24-(p<128?p*2:(255-p)*2)),34);break;case 10:a=wave(Math.abs(hash*17%256-p),18);break;case 11:a=wave(Math.abs(((x-5)**2+(y-5)**2)*5-p),48);break;}}
                const lit=c.classList.contains('lit');c.style.fill=lit?frontColor.value:a>0?frontColor.value:'';c.style.opacity=lit?String(1-(1-reveal)*strength*.75):a>0?String(a*envelope*strength):'';
            });
        }
        requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
});

// Weather settings and home information. Keep the selected location on the
// device, keep edits separate from background polling, and save on selection.
(()=>{
const el=id=>document.getElementById(id),fields=el('weatherFields'),msg=el('weatherMessage');
const city=el('weatherCity'),results=el('weatherResults'),searchStatus=el('weatherSearchStatus');
const homeToggle=el('homeWeatherToggle'),homeStatus=el('homeWeatherStatus');
const offline=()=>el('homeWeatherPanel').dataset.wifiState==='offline';
const offlineMessage='La météo n’est pas disponible hors connexion.';
function renderOffline(){
 el('homeWeatherSummary').hidden=true;el('homeWeatherPrompt').hidden=false;el('homeWeatherPrompt').textContent=offlineMessage;
 homeStatus.textContent='Actualisation météo indisponible hors connexion.';
 el('weatherStatus').textContent=offlineMessage+' Vos réglages sont conservés.';
 el('weatherRefresh').disabled=true;
}

let saved=null,location=null,dirty=false,saving=false,polling=false,editRev=0,saveTimer=0,searchTimer=0,searchId=0,searchAbort=null,migrationAttempted=false;
const configKeys=['lat','lon','enabled','forecast','zone','intensity','show','configured','place'];
const keys=['Show','Enabled','Forecast','Zone','Intensity'];
const labelPlace=p=>[p.name,p.admin1,p.country].filter(Boolean).join(' — ');
const byteLength=s=>new TextEncoder().encode(s).length;
function boundedPlace(name){let out='';for(const ch of name.replace(/[\x00-\x1f\x7f]/g,' ')){if(byteLength(out+ch)>120)break;out+=ch;}return out.trim();}
function stopSearch(){clearTimeout(searchTimer);++searchId;if(searchAbort)searchAbort.abort();searchAbort=null;results.hidden=true;results.replaceChildren();}
function selectPlace(p){
 const first=!location?.configured;
 location={lat:Math.round(p.latitude*100000),lon:Math.round(p.longitude*100000),configured:1,place:boundedPlace(labelPlace(p))};
 stopSearch();city.value='';searchStatus.textContent='';setLocationFields();if(first)el('weatherShow').checked=true;
 markDirty(true);
}
async function searchCity(){
 stopSearch();const q=city.value.trim(),id=searchId;
 if(q.length<3){searchStatus.textContent='Saisissez au moins trois caractères.';return;}
 const controller=new AbortController();searchAbort=controller;const timeout=setTimeout(()=>controller.abort(),10000);
 searchStatus.textContent='Recherche…';
 try{
  const u=new URL('https://geocoding-api.open-meteo.com/v1/search');u.search=new URLSearchParams({name:q,count:8,language:'fr',format:'json'});
  const r=await fetch(u,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw Error('HTTP '+r.status);
  const d=await r.json();if(id!==searchId)return;
  const places=(Array.isArray(d.results)?d.results:[]).filter(p=>typeof p.name==='string'&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude)&&Math.abs(p.latitude)<=90&&Math.abs(p.longitude)<=180);
  for(const p of places){
   const button=document.createElement('button');button.type='button';button.className='weather-result';
   const name=document.createElement('strong');name.textContent=p.name;
   const detail=document.createElement('small');detail.textContent=[p.admin2,p.admin1,p.country].filter(Boolean).join(' · ');
   button.append(name,detail);button.addEventListener('click',()=>selectPlace(p));results.append(button);
  }
  results.hidden=!places.length;searchStatus.textContent=places.length?'Choisissez le lieu correspondant. Il sera enregistré automatiquement.':'Aucun résultat. Essayez une ville proche.';
 }catch(e){if(id===searchId)searchStatus.textContent='Recherche indisponible. Vérifiez votre connexion Internet ou utilisez les coordonnées dans les réglages avancés.';}
 finally{clearTimeout(timeout);if(searchAbort===controller)searchAbort=null;}
}
city.addEventListener('input',()=>{stopSearch();if(city.value.trim().length<3){searchStatus.textContent='Saisissez au moins trois caractères.';return;}searchStatus.textContent='Recherche…';searchTimer=setTimeout(searchCity,350);});
city.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();searchCity();}if(e.key==='Escape'){stopSearch();searchStatus.textContent='';}});
const front=['#ffe8ae','#e2e8f0','#a5dcff','#ded1ff','#ffffff','#dddeda','#d5dfff'],rear=['#ed9b29','#64748b','#2266df','#7036ba','#8dddf7','#909b9e','#293d86'];let demoStart=0,demoFrame=0,demoMode=-1,bolt=null,nextBolt=0,demoLast=-100;
const mix=(a,b,k)=>a.map((n,i)=>n+(b[i]-n)*Math.max(0,Math.min(1,k)));
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const wave=(t,p)=>smooth(1-Math.abs(2*((t%p)/p)-1));
const rearXY=Array.from({length:20},(_,i)=>{const t=10+i%5*20;return [[100-t,100],[0,100-t],[t,0],[100,t]][Math.floor(i/5)];});
function preview(){
 const p=Number(el('weatherDemo').value),v=el('weatherPreview'),z=Number(el('weatherZone').value),a=Number(el('weatherIntensity').value)/100;
 el('weatherLevel').textContent=Math.round(a*100)+' %';
 if(p!==demoMode){demoMode=p;demoStart=performance.now();bolt=null;nextBolt=2500;}
 if(!demoFrame)demoFrame=requestAnimationFrame(paintDemo);
}
function paintDemo(now){
 demoFrame=0;if(document.hidden||el('settingsView').hidden||el('settings-weather').hidden)return;
 if(now-demoLast<32){demoFrame=requestAnimationFrame(paintDemo);return;}demoLast=now;
 const v=el('weatherPreview'),visual=window.WordclockStudioVisual,p=demoMode,z=Number(el('weatherZone').value),a=Number(el('weatherIntensity').value)/100;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches,t=reduced?0:Math.max(0,now-demoStart);
 const f=visual.rgb(frontColor.value||savedTheme?.front||'#ffe8ae'),r=visual.rgb(savedTheme?.effectiveRear||effectiveRear||'#64748b');
 const fa=z===0?0:a,ra=z===1?0:a,fb=mix(f,visual.rgb(front[p]),fa),rb=mix(r,visual.rgb(rear[p]),ra);
 if(p===3&&!reduced&&ra>0&&t>=nextBolt){const center=Math.floor(Math.random()*20),radius=1+Math.floor(Math.random()*6),width=75+Math.random()*145;bolt={at:t,center,radius,width,direction:Math.random()<.5?1:-1,lag:5+Math.random()*9,strength:.8+Math.random()*.2,echo:Math.random()<.3?350+Math.random()*180:0};nextBolt=t+5000+Math.random()*20000;}
 function lightning(i){if(!bolt||reduced)return 0;const d=((i-bolt.center)*bolt.direction+20)%20;if(d>bolt.radius)return 0;const age=t-bolt.at-d*bolt.lag;const pulse=(x,w)=>x<0||x>=w?0:x<6?x/6:x<18?1:smooth((w-x)/(w-18));return Math.max(pulse(age,bolt.width)*bolt.strength,bolt.echo?pulse(age-bolt.echo,90)*.65:0)*(1-d*.4/(bolt.radius+1));}
 const target=visual.rgb(rear[p]);
 const colors=rearXY.map(([x,y],i)=>{let c=target;if(!reduced&&ra>0){if(p===1){const u=wave(t,26000)*160-30,w=wave(t+17000,37000)*160-30,level=Math.min(1,.75*smooth(1-(Math.abs(x-u)+Math.abs(y-25)/4)/62)+.5*smooth(1-(Math.abs(x-w)+Math.abs(y-75)/4)/58));c=mix(target.map(n=>n*.26),[255,255,255],level*.9);}else if(p===2||p===4){let level=0;for(let k=0;k<4;k++){const period=(p===4?4800:1600)+k*(p===4?430:170),yy=((t+k*period/4)%period)/period*140-20,dist=Math.abs(x-(k%2?100:0))+Math.abs(y-yy)*(p===4?1:2);level=Math.max(level,smooth(1-Math.max(0,dist-(p===4?9:0))/(p===4?24:42)));}c=mix(target.map(n=>n*.32),p===4?[255,255,255]:[85,170,255],level);}else if(p===3)c=mix(target,[255,255,255],lightning(i));else if(p===5)c=target.map(n=>n*(.3+.7*wave(t,24000)));}return mix(r,c,ra);});
 v.style.setProperty('--front',visual.css(fb));v.style.setProperty('--demo-rear',colors.map((c,i)=>{const [x,y]=rearXY[i];return `radial-gradient(circle 40px at calc(${x}% + ${46-x*.92}px) calc(${y}% + ${46-y*.92}px),${visual.css(c)} 0%,transparent 100%)`;}).join(','));
 v.querySelectorAll('text.lit').forEach((cell,i)=>{const level=reduced?0:p===3?Math.max(...rearXY.map((_,j)=>lightning(j))):p<=4?wave(t+i*197,p===0?35000:p===1?26000:p===2?3400:6800):0;cell.style.fill=visual.css(mix(fb,p===2?[165,220,255]:[255,255,255],fa*level*.09));});
 if(!reduced)demoFrame=requestAnimationFrame(paintDemo);
}
document.addEventListener('DOMContentLoaded',()=>{window.WordclockStudioVisual.matrixPreview(el('weatherPreview'),8,25);preview();},{once:true});
document.addEventListener('wordclock:settings-section',e=>{if(e.detail==='weather')preview();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)preview();});
function weatherLabel(code,day=true){
 if(code>=95)return 'Orage';if([71,73,75,77,85,86].includes(code))return 'Neige';if([45,48].includes(code))return 'Brouillard';if(code>=51)return 'Pluie';if(code===3)return 'Couvert';if(code===2)return 'Nuageux';if(code===1)return day?'Peu nuageux':'Nuit peu nuageuse';return day?'Dégagé':'Nuit dégagée';
}
function weatherIcon(code,day=true){
 // Constant SVG fragments only; no provider-supplied markup enters the DOM.
 const cloud='<path d="M5 18h14a4 4 0 0 0 0-8h-1a6 6 0 0 0-11.5 2A3 3 0 0 0 5 18Z"/>';
 const sun='<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>';
 const moon='<path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z"/>';
 const smallCloud='<path d="M4 14h12a3.5 3.5 0 0 0 0-7h-1a5 5 0 0 0-9.5 2A2.5 2.5 0 0 0 4 14Z"/>';
 let body=cloud;
 if(code>=95)body=smallCloud+'<path d="m13 15-4 5h4l-2 4"/>';
 else if([71,73,75,77,85,86].includes(code))body=smallCloud+'<path d="M6 18h2m-1-1v2m8-1h2m-1-1v2m-5 3h2m-1-1v2"/>';
 else if([45,48].includes(code))body=smallCloud+'<path d="M4 18h16M7 21h12"/>';
 else if(code>=51)body=smallCloud+'<path d="m7 17-2 4m7-4-2 4m7-4-2 4"/>';
 else if(code<=1)body=day?sun:moon;
 else if(code===2)body='<circle cx="8" cy="7" r="4"/><path d="M8 1v1M2 7H1m2-4L2 2m10 1 1-1"/>'+cloud;
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>';
}
const dateLabel=stamp=>new Intl.DateTimeFormat('fr-CH',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(stamp*1000));
const tempLabel=t=>Math.round(t/10)+' °C';
function renderHome(d){
 homeToggle.setAttribute('aria-pressed',String(!!d.enabled));
 homeToggle.textContent=d.enabled?'Éclairage : activé':'Éclairage : désactivé';
 if(offline()){renderOffline();return;}
 el('homeWeatherSettings').textContent=d.configured?'Réglages météo':'Choisir un lieu';
 const show=!!(d.configured&&d.show);el('homeWeatherSummary').hidden=!show;
 el('homeWeatherPrompt').hidden=show;
 el('homeWeatherPrompt').textContent=!d.configured?'Choisissez la localité de votre Wordclock.':'Les informations météo sont masquées. Vous pouvez les afficher dans les réglages.';
 const name=d.place||'Localité par coordonnées';el('homeWeatherCity').textContent=name;
 const icon=el('homeWeatherIcon'),temperature=el('homeWeatherTemp'),condition=el('homeWeatherCondition'),fresh=el('homeWeatherFreshness'),days=el('homeWeatherDays');
 days.replaceChildren();el('homeWeatherForecastNote').hidden=true;
 if(!show)return;
 if(!d.valid||!Number.isInteger(d.currentCode)||!Number.isInteger(d.temperature)){
  icon.innerHTML='';temperature.textContent='—';condition.textContent='';fresh.textContent=d.status==='waiting'?'Récupération de la météo…':'Données météo indisponibles. Nouvelle tentative automatique.';return;
 }
 icon.innerHTML=weatherIcon(d.currentCode,!!d.currentDay);temperature.textContent=tempLabel(d.temperature);condition.textContent=weatherLabel(d.currentCode,!!d.currentDay);
 fresh.textContent=(d.age<60?'Actualisé à l’instant':'Actualisé il y a '+Math.floor(d.age/60)+' min')+(d.status!=='ok'?' · dernière réception conservée':'');
 const forecast=Array.isArray(d.daily)?d.daily.slice(0,4).filter(x=>x&&Number.isInteger(x.date)&&x.date>0&&x.date<=4294967295&&Number.isInteger(x.code)&&Number.isInteger(x.min)&&Number.isInteger(x.max)&&x.min<=x.max):[];
 for(const day of forecast){
  const item=document.createElement('div');item.className='weather-day';
  const label=document.createElement('span');label.className='weather-date';label.textContent=dateLabel(day.date);
  const sym=document.createElement('span');sym.className='weather-day-icon';sym.innerHTML=weatherIcon(day.code);sym.setAttribute('role','img');sym.setAttribute('aria-label',weatherLabel(day.code));sym.title=weatherLabel(day.code);
  const t=document.createElement('span');t.className='weather-day-temp';const max=document.createElement('strong'),min=document.createElement('small');max.textContent=Math.round(day.max/10)+'°';max.title='Maximum';min.textContent=Math.round(day.min/10)+'°';min.title='Minimum';t.append(max,min);item.append(label,sym,t);days.append(item);
 }
 el('homeWeatherForecastNote').hidden=forecast.length===4;
}
function renderStatus(d){
 renderHome(d);
 if(offline())return;
 el('weatherRefresh').disabled=false;
 const state=d.valid?(weatherLabel(d.currentCode,!!d.currentDay)+' · '+(d.temperature/10).toFixed(1)+' °C'+(d.status!=='ok'?' · dernières données conservées':'')):!d.configured?'Choisissez une localité.':!(d.enabled||d.show)?'Météo désactivée.':d.status==='waiting'?'Récupération de la météo…':'Météo indisponible. Nouvelle tentative automatique.';
 el('weatherStatus').textContent=state;
}
function setLocationFields(){
 const label=location?.configured?(location.place||'Localité par coordonnées'):'Aucun lieu sélectionné';el('weatherSelectedCity').textContent=label;
 el('weatherLat').value=location?.configured?location.lat/100000:'';el('weatherLon').value=location?.configured?location.lon/100000:'';
}
function applyConfig(d){
 location={lat:d.lat,lon:d.lon,configured:d.configured,place:d.place};setLocationFields();
 el('weatherShow').checked=!!d.show;el('weatherEnabled').checked=!!d.enabled;
 for(const k of ['Forecast','Zone','Intensity'])el('weather'+k).value=d[k.toLowerCase()];
 preview();
}
function check(d){if(!d||!Number.isInteger(d.show)||!Number.isInteger(d.configured)||typeof d.place!=='string')throw Error('Le firmware 3.11.0 est requis pour ces réglages.');return d;}
const post=body=>request('/api/weather',{method:'POST',headers:{'X-Wordclock-Action':'weather'},body:new URLSearchParams(body)});
function snapshot(){return {...location,enabled:el('weatherEnabled').checked?1:0,show:el('weatherShow').checked?1:0,forecast:Number(el('weatherForecast').value),zone:Number(el('weatherZone').value),intensity:Number(el('weatherIntensity').value)};}
function markDirty(immediate=false){
 dirty=true;++editRev;el('weatherRetrySave').hidden=true;msg.textContent='Enregistrement automatique…';clearTimeout(saveTimer);saveTimer=setTimeout(flushSave,immediate?0:650);
}
async function flushSave(){
 if(saving||polling||!dirty||!saved)return;
 clearTimeout(saveTimer);if(window.WordclockLocal.busy){msg.textContent='Maintenance en cours. Réessayez ensuite.';el('weatherRetrySave').hidden=false;return;}
 const data=snapshot(),rev=editRev;saving=true;homeToggle.disabled=true;
 try{
  const d=check(await post(data));if(!configKeys.every(k=>d[k]===data[k]))throw Error('Sauvegarde non confirmée');
  saved=d;renderStatus(d);if(editRev===rev){dirty=false;msg.textContent='Réglages enregistrés.';el('weatherRetrySave').hidden=true;}
 }catch(e){msg.textContent='Enregistrement non confirmé. '+e.message;el('weatherRetrySave').hidden=false;}
 finally{saving=false;homeToggle.disabled=!saved;if(dirty&&editRev!==rev){clearTimeout(saveTimer);saveTimer=setTimeout(flushSave,0);}}
}
function openSettings(){el('settingsTab').click();document.querySelector('[data-settings="weather"]').click();city.focus();}
for(const k of keys)el('weather'+k).addEventListener('input',()=>{
 if((k==='Show'||k==='Enabled')&&!location?.configured&&el('weather'+k).checked){el('weather'+k).checked=false;searchStatus.textContent='Choisissez d’abord une localité.';city.focus();return;}
 preview();markDirty();
});
el('weatherDemo').addEventListener('change',preview);
el('weatherManualSave').addEventListener('click',()=>{
 const lat=el('weatherLat'),lon=el('weatherLon');if(!lat.value||!lon.value||!lat.checkValidity()||!lon.checkValidity()){msg.textContent='Coordonnées invalides.';return;}
 const a=Math.round(Number(lat.value)*100000),b=Math.round(Number(lon.value)*100000),first=!location?.configured;
 location={lat:a,lon:b,configured:1,place:location?.lat===a&&location?.lon===b?location.place:''};if(first)el('weatherShow').checked=true;setLocationFields();markDirty(true);
});
el('weatherRetrySave').addEventListener('click',flushSave);
el('weatherRefresh').addEventListener('click',async()=>{
 if(offline())return;
 if(saving||polling||dirty||!saved)return;
 if(!saved.configured||!(saved.enabled||saved.show)){msg.textContent='Choisissez un lieu et activez l’affichage ou l’éclairage météo.';return;}
 polling=true;try{renderStatus(check(await post({refresh:1})));msg.textContent='Actualisation demandée.';}catch(e){msg.textContent='Actualisation non confirmée : '+e.message;}finally{polling=false;if(dirty)flushSave();}
});
async function poll(){
 if(saving||polling||document.hidden||window.WordclockLocal.busy)return;
 polling=true;
 try{
  const d=check(await request('/api/weather'));saved=d;renderStatus(d);
  if(!dirty){
   // A poll must not reset a search or an in-progress manual coordinate edit.
   const changed=!location||configKeys.some(k=>k==='lat'||k==='lon'||k==='place'||k==='configured'?location[k]!==d[k]:false);
   if(changed)applyConfig(d);else{el('weatherShow').checked=!!d.show;el('weatherEnabled').checked=!!d.enabled;for(const k of ['Forecast','Zone','Intensity'])el('weather'+k).value=d[k.toLowerCase()];preview();}
   if(!migrationAttempted){
    migrationAttempted=true;
    try{const p=JSON.parse(localStorage.getItem('wordclock.weather.place')||'null');if(!d.place&&d.configured&&p&&p.lat===d.lat&&p.lon===d.lon&&typeof p.name==='string'&&p.name.trim()){location.place=boundedPlace(p.name);el('weatherSelectedCity').textContent=location.place;markDirty(true);}}catch(e){}
   }
  }
  fields.disabled=false;homeToggle.disabled=false;
 }catch(e){if(offline()){renderOffline();}else if(!saved){el('weatherStatus').textContent=e.message;el('homeWeatherPrompt').textContent='Informations météo indisponibles.';}else if(saved.show)el('homeWeatherFreshness').textContent='Connexion à l’horloge interrompue. Dernières données affichées.';}
 finally{polling=false;if(dirty&&!saving&&el('weatherRetrySave').hidden)flushSave();}
}
homeToggle.addEventListener('click',()=>{
 if(!saved||saving)return;if(!location?.configured){openSettings();return;}el('weatherEnabled').checked=!el('weatherEnabled').checked;markDirty(true);
});
document.addEventListener('wordclock:wifi-state',()=>{
 if(offline()){renderOffline();return;}
 el('weatherRefresh').disabled=false;
 if(saved)renderStatus(saved);
 poll();
});
el('homeWeatherSettings').addEventListener('click',openSettings);
el('homeTab').addEventListener('click',()=>setTimeout(poll,0));
document.addEventListener('wordclock:settings-section',e=>{if(e.detail==='weather')poll();});
setTimeout(poll,1500);
setInterval(()=>{if(!el('homeView').hidden||(!el('settingsView').hidden&&!el('settings-weather').hidden))poll();},15000);
})();
