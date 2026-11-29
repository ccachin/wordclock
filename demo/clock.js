/* Adapted from Wordclock's studio-visual.js / original software contributions.
 * Copyright (c) 2026 Christophe Cachin. MIT License; see ../LICENSE.
 * Matrix and word positions follow src/wordclock.cpp and include/config.h. */
(() => {
  'use strict';
  const matrix=['ILAESTBDEUX','QUATREDCINQ','SIXNEUFONZE','UNEHSEPTDIX','HUITFTROISZ','UMIDIHEURES','MINUITSETFA','MOINSOVINGT','DIXTLESDEMI','QUARTUCINQO','WGBSDLO****'];
  const hours=[[66,6],[33,3],[7,4],[49,5],[11,6],[18,4],[22,3],[37,4],[44,4],[25,4],[41,3],[29,4]];
  const minutes=[[],[[105,4]],[[88,3]],[[73,2],[99,5]],[[83,5]],[[83,5],[105,4]],[[73,2],[95,4]],[[77,5],[83,5],[105,4]],[[77,5],[83,5]],[[77,5],[92,2],[99,5]],[[77,5],[88,3]],[[77,5],[105,4]]];
  function timePixels(hour,minute){
    const lit=new Set();if(!Number.isInteger(hour)||hour<0||hour>23||!Number.isInteger(minute)||minute<0||minute>59)return lit;
    const add=(start,length)=>{for(let i=0;i<length;i++)lit.add(start+i);};
    const step=Math.floor(minute/5);if(step>=7)hour=(hour+1)%24;
    add(0,2);add(3,3);
    if(hour===12)add(56,4);else{add(...hours[hour%12]);if(hour!==0)add(60,hour%12===1?5:6);}
    minutes[step].forEach(word=>add(...word));add(117,minute%5);return lit;
  }
  function buildFace(svg){
    const ns='http://www.w3.org/2000/svg',letters=[];svg.replaceChildren();
    matrix.join('').split('').forEach((letter,i)=>{const x=String(5+i%11*10),y=String(5+Math.floor(i/11)*10);let t;if(letter==='*'){t=document.createElementNS(ns,'circle');t.setAttribute('cx',x);t.setAttribute('cy',y);t.setAttribute('r','2.15');}else{t=document.createElementNS(ns,'text');t.setAttribute('x',x);t.setAttribute('y',y);t.textContent=letter;}t.setAttribute('aria-hidden','true');svg.append(t);letters.push(t);});
    return (hour,minute)=>{const on=timePixels(hour,minute);letters.forEach((node,i)=>node.classList.toggle('lit',on.has(i)));svg.setAttribute('aria-label',`Wordclock, ${String(hour).padStart(2,'0')} heures ${String(minute).padStart(2,'0')}. ${minute%5} indicateur${minute%5===1?'':'s'} minute supplémentaire${minute%5===1?'':'s'}.`);};
  }
  window.WordclockClock=Object.freeze({matrix,timePixels,buildFace});
})();
