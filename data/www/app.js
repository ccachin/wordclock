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
        statusElement.textContent =
            "Connectée";

        statusElement.style.color =
            "var(--success)";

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
    const weatherNotes=['La météo est désactivée.','La météo adapte les couleurs.','La météo est activée. En attente des données.','La météo est activée, mais son intensité est à 0 %.','La météo est activée, mais ne modifie pas l’affichage pour le moment.'];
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
        weatherStatus.textContent=(d.weather===1?'La météo adapte les couleurs '+zones[d.zone]+'.':d.weather===4&&d.mode===2?'Activée, en pause pendant le mode nuit.':d.weather===4&&d.mode===3?'Activée, en pause pendant la programmation.':weatherNotes[d.weather])+(d.weather!==0&&Number.isInteger(d.temperature)?' · '+(d.temperature/10).toLocaleString('fr-CH',{minimumFractionDigits:1,maximumFractionDigits:1})+' °C':'');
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
            if(++failures>=2){stopFlash();lastFlash=0;currentRear=Array.from({length:20},()=>[0,0,0]);paintRear(currentRear);mode.textContent='Aperçu indisponible';mode.dataset.active='false';note.textContent='Impossible de lire l’affichage actuel. Nouvelle tentative automatique.';weatherStatus.textContent='État de l’affichage momentanément indisponible.';document.getElementById('homeWeatherPanel').dataset.liveWeather='false';cells.forEach(c=>{c.classList.remove('lit');c.style.fill='';c.style.filter='';});el.classList.add('rear-off');}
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
let darkAppearance=false;try{darkAppearance=localStorage.getItem('wordclock-appearance')==='dark';}catch(e){}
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
        let busy = false;
        function enable(value) { change.disabled = forget.disabled = !value; }
        async function refresh() {
            if (busy) return;
            try {
                const data = await request("/api/wifi");
                el("wifiSsid").textContent = data.ssid || "—";
                el("wifiIp").textContent = data.ip;
                el("wifiHost").textContent = data.connected ? data.hostname : "—";
                el("wifiState").textContent = data.connected ? "Connectée" : data.offlineAP ? "Accès direct (sans routeur)" : "Déconnectée";
                enable(data.connected || data.offlineAP);
            } catch (_) { el("wifiState").textContent = "Indisponible"; enable(false); }
        }
        async function act(action) {
            if (busy || !confirm(action === "forget" ? "Effacer les identifiants Wi-Fi et redémarrer ? Les thèmes sont conservés." : "Ouvrir le portail Wi-Fi ? Cette interface sera temporairement inaccessible.")) return;
            busy = true; enable(false);
            message.textContent = "Authentification administrateur requise…";
            try {
                await request("/api/wifi", {method:"POST", headers:{"X-Wordclock-Action":"wifi"}, body:new URLSearchParams({action})});
                message.textContent = "Commande acceptée. Connecte-toi à Wordclock-Setup (mot de passe : Wordclock123), puis ouvre http://192.168.4.1. Après configuration, recharge cette page.";
            } catch (err) {
                message.textContent = "Commande non confirmée : " + err.message + ". Vérifie si le portail est apparu avant de réessayer.";
                busy = false; refresh();
            }
        }
        change.addEventListener("click", () => act("change"));
        forget.addEventListener("click", () => act("forget"));
        el("settingsTab").addEventListener("click", refresh);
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

// Weather settings, loaded only when the weather section is selected.
(()=>{const el=id=>document.getElementById(id),fields=el('weatherFields'),msg=el('weatherMessage');let saved=null,dirty=false,busy=false,weatherAutoTimer=null;const homeToggle=el('homeWeatherToggle'),homeStatus=el('homeWeatherStatus');let homeError='';const keys=['Lat','Lon','Enabled','Forecast','Zone','Intensity'];let places=[],chosen=null,searchId=0;const city=el('weatherCity'),results=el('weatherResults'),searchStatus=el('weatherSearchStatus');const labelPlace=p=>[p.name,p.admin1,p.country].filter(Boolean).join(' — ');async function searchCity(){const q=city.value.trim(),id=++searchId;results.hidden=true;places=[];if(q.length<2){searchStatus.textContent='Saisissez au moins deux caractères.';return;}searchStatus.textContent='Recherche…';try{const u=new URL('https://geocoding-api.open-meteo.com/v1/search');u.search=new URLSearchParams({name:q,count:10,language:'fr',format:'json'});const r=await fetch(u,{signal:AbortSignal.timeout(10000),credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw Error('HTTP '+r.status);const d=await r.json();if(id!==searchId)return;places=(d.results||[]).filter(p=>typeof p.name==='string'&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude)&&Math.abs(p.latitude)<=90&&Math.abs(p.longitude)<=180);results.replaceChildren(new Option('Choisir une localité…',''));places.forEach((p,i)=>results.add(new Option(labelPlace(p),String(i))));results.hidden=!places.length;searchStatus.textContent=places.length?'Sélectionnez votre localité.':'Aucun résultat. Essayez une ville proche.';}catch(e){if(id===searchId)searchStatus.textContent='Recherche indisponible. Vous pouvez saisir les coordonnées manuellement.';}}el('weatherSearch').addEventListener('click',searchCity);city.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();searchCity();}});city.addEventListener('input',()=>{++searchId;results.hidden=true;searchStatus.textContent='';});results.addEventListener('change',()=>{if(results.value==='')return;const p=places[Number(results.value)];if(!p)return;el('weatherLat').value=p.latitude.toFixed(5);el('weatherLon').value=p.longitude.toFixed(5);chosen={name:labelPlace(p),lat:Math.round(p.latitude*100000),lon:Math.round(p.longitude*100000)};city.value=chosen.name;results.hidden=true;searchStatus.textContent='Coordonnées remplies. Enregistrez pour appliquer.';dirty=true;msg.textContent='Modifications non enregistrées.';});const front=['#ffe8ae','#e2e8f0','#a5dcff','#ded1ff','#ffffff','#dddeda','#d5dfff'],rear=['#ed9b29','#64748b','#2266df','#7036ba','#8dddf7','#909b9e','#293d86'];let demoStart=0,demoFrame=0,demoMode=-1,bolt=null,nextBolt=0,demoLast=-100;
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
function homeState(d){
    homeToggle.setAttribute('aria-pressed',String(!!d.enabled));
    homeToggle.textContent=d.enabled?'Activé':'Désactivé';
    if(homeError)homeStatus.textContent=homeError; // Live display state owns ordinary home messages.
}function status(d){homeState(d);const labels={disabled:'Mode désactivé',waiting:'En attente de données',ok:'Données reçues',memory:'Mémoire insuffisante',network:'Connexion indisponible',response:'Réponse invalide',connect:'Connexion impossible',send:'Envoi incomplet',header:'En-tête incomplet', 'header-limit':'En-tête trop long','http-code':'Code HTTP inattendu','body-limit':'Réponse trop volumineuse',encoding:'Encodage inattendu','body-timeout':'Réception interrompue','body-empty':'Réponse vide',json:'JSON invalide','json-empty':'Réponse JSON vide','json-incomplete':'Réponse JSON incomplète','json-memory':'Mémoire de décodage insuffisante','json-depth':'JSON trop imbriqué',fields:'Champs manquants',timestamp:'Date météo incohérente',forecast:'Prévision indisponible',range:'Valeurs invalides',expired:'Données expirées'};el('weatherStatus').textContent=(d.valid&&d.status!=='ok'?'Dernières données valides conservées — '+(labels[d.status]||'État inconnu'):(labels[d.status]||'État inconnu'))+(d.valid?' · '+(d.code>=95?'Orage':[71,73,75,77,85,86].includes(d.code)?'Neige':[45,48].includes(d.code)?'Brouillard':d.code>=51?'Pluie':d.code>=2?'Nuageux':d.day?'Dégagé':'Nuit dégagée')+' · '+(d.temperature/10).toFixed(1)+' °C (actuel) · il y a '+Math.floor(d.age/60)+' min':' · thème habituel');}function show(d){saved=d;status(d);++searchId;results.hidden=true;searchStatus.textContent='';chosen=null;city.value='';try{const p=JSON.parse(localStorage.getItem('wordclock.weather.place')||'null');if(p&&p.lat===d.lat&&p.lon===d.lon&&typeof p.name==='string'){chosen=p;city.value=p.name;}}catch(e){}el('weatherLat').value=d.lat/100000;el('weatherLon').value=d.lon/100000;el('weatherEnabled').checked=!!d.enabled;for(const k of ['Forecast','Zone','Intensity'])el('weather'+k).value=d[k.toLowerCase()];dirty=false;preview();}async function run(fn){if(busy)return;busy=true;fields.disabled=true;homeToggle.disabled=true;try{await fn();}catch(e){msg.textContent='Action non confirmée : '+e.message;}finally{busy=false;fields.disabled=!saved;homeToggle.disabled=!saved;}}const post=body=>request('/api/weather',{method:'POST',headers:{'X-Wordclock-Action':'weather'},body:new URLSearchParams(body)});function load(){run(async()=>{show(await request('/api/weather'));msg.textContent='';});}document.addEventListener('wordclock:settings-section',e=>{if(e.detail==='weather'&&!dirty)load();});for(const k of keys)el('weather'+k).addEventListener('input',()=>{dirty=true;preview();msg.textContent='Modifications non enregistrées.';clearTimeout(weatherAutoTimer);if(saved&&Math.round(Number(el('weatherLat').value)*100000)===saved.lat&&Math.round(Number(el('weatherLon').value)*100000)===saved.lon){msg.textContent='Enregistrement automatique…';weatherAutoTimer=setTimeout(()=>{if(dirty&&!busy)el('weatherSave').click();},650);}});el('weatherDemo').addEventListener('change',preview);el('weatherCancel').addEventListener('click',()=>{clearTimeout(weatherAutoTimer);if(saved)show(saved);msg.textContent='Modifications annulées.';});el('weatherSave').addEventListener('click',()=>run(async()=>{clearTimeout(weatherAutoTimer);const lat=el('weatherLat'),lon=el('weatherLon');if(!lat.value||!lon.value||!lat.checkValidity()||!lon.checkValidity())throw Error('Coordonnées invalides');const data={lat:Math.round(Number(lat.value)*100000),lon:Math.round(Number(lon.value)*100000),enabled:el('weatherEnabled').checked?1:0,forecast:Number(el('weatherForecast').value),zone:Number(el('weatherZone').value),intensity:Number(el('weatherIntensity').value)};const d=await post(data);if(!Object.keys(data).every(k=>d[k]===data[k]))throw Error('Sauvegarde non confirmée');try{if(chosen&&chosen.lat===data.lat&&chosen.lon===data.lon)localStorage.setItem('wordclock.weather.place',JSON.stringify(chosen));else localStorage.removeItem('wordclock.weather.place');}catch(e){}show(d);msg.textContent='Réglages enregistrés.';}));el('weatherRefresh').addEventListener('click',()=>run(async()=>{if(dirty)throw Error('Enregistrez ou annulez les modifications');if(!saved.enabled)throw Error('Activez le mode météo');status(await post({refresh:1}));msg.textContent='Actualisation demandée. Le résultat sera affiché automatiquement.';}));function pollHome(){if(busy||document.hidden||window.WordclockLocal.busy||el('homeView').hidden)return;run(async()=>{try{const d=await request('/api/weather');homeError='';if(!dirty)show(d);else{saved=d;status(d);}}catch(e){homeError='Impossible de vérifier la météo. Réessayez dans un instant.';homeStatus.textContent=homeError;throw e;}});}
    homeToggle.addEventListener('click',()=>run(async()=>{try{
        homeError='';const before=await request('/api/weather');
        const data={lat:before.lat,lon:before.lon,enabled:before.enabled?0:1,forecast:before.forecast,zone:before.zone,intensity:before.intensity};
        const d=await post(data);if(!Object.keys(data).every(k=>d[k]===data[k]))throw Error('Modification non confirmée');
        if(dirty){saved=d;el('weatherEnabled').checked=!!d.enabled;status(d);}else show(d);
    }catch(e){homeError='Impossible de confirmer le changement. Réessayez.';homeStatus.textContent=homeError;throw e;}}));
    el('homeWeatherSettings').addEventListener('click',()=>{el('settingsTab').click();document.querySelector('[data-settings="weather"]').click();});
    el('homeTab').addEventListener('click',()=>setTimeout(pollHome,0));
    setTimeout(pollHome,1500);
    setInterval(()=>{if(!busy&&!document.hidden&&!window.WordclockLocal.busy&&!el('settingsView').hidden&&!el('settings-weather').hidden)run(async()=>{const d=await request('/api/weather');homeError='';status(d);if(!dirty)saved=d;});else pollHome();},15000);})();
