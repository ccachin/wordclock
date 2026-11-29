(() => {
  'use strict';
  const svg=document.getElementById('readingFace');if(svg)window.WordclockClock.buildFace(svg)(3,17);
  document.getElementById('printGuide')?.addEventListener('click',()=>window.print());
})();
