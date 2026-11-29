(() => {
  'use strict';
  const $=id=>document.getElementById(id),draw=window.WordclockClock.buildFace($('clockFace'));
  const front=$('frontColor'),rear=$('rearColor'),brightness=$('brightness'),manual=$('manualMode'),input=$('timeInput');let simulated=false;
  function render(){
    const now=new Date(),parts=simulated?input.value.split(':').map(Number):[now.getHours(),now.getMinutes()];
    const [hour,minute]=parts;draw(hour,minute);
    const d=new Date();$('digitalTime').dateTime=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}T${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}`;$('digitalTime').textContent=`${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}`;
    $('clockMode').textContent=simulated?'Heure simulée':'Heure locale';document.documentElement.style.setProperty('--front',front.value);document.documentElement.style.setProperty('--rear',rear.value);document.documentElement.style.setProperty('--brightness',String(Number(brightness.value)/100));$('brightnessValue').value=`${brightness.value} %`;$('brightnessValue').textContent=`${brightness.value} %`;
  }
  function shiftTime(delta){let [h,m]=input.value.split(':').map(Number);m=(h*60+m+delta+1440)%1440;input.value=`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;simulated=true;manual.checked=true;$('timeControls').hidden=false;render();}
  manual.addEventListener('change',()=>{simulated=manual.checked;$('timeControls').hidden=!simulated;if(simulated&&!input.value){const n=new Date();input.value=`${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`;}render();});
  input.addEventListener('input',()=>{simulated=true;render();});$('plusFive').addEventListener('click',()=>shiftTime(5));$('minusFive').addEventListener('click',()=>shiftTime(-5));
  for(const node of [front,rear,brightness])node.addEventListener('input',render);
  fetch('../data/themes.json').then(r=>{if(!r.ok)throw Error(`HTTP ${r.status}`);return r.json();}).then(data=>{
    const select=$('themeSelect');for(const theme of data.themes){const option=document.createElement('option');option.value=theme.id;option.textContent=theme.name;option.dataset.front=theme.front;option.dataset.rear=theme.rear;select.append(option);}
    select.addEventListener('change',()=>{const option=select.selectedOptions[0];front.value=option.dataset.front;rear.value=option.dataset.rear;render();});render();
  }).catch(error=>{console.error('Catalogue Wordclock indisponible',error);$('themeSelect').innerHTML='<option>Catalogue indisponible</option>';render();});
  let currentMinute=-1;setInterval(()=>{if(!simulated){const now=new Date();if(now.getMinutes()!==currentMinute){currentMinute=now.getMinutes();render();}}},1000);render();
})();
