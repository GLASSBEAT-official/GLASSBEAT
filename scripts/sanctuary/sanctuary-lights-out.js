(function (root) {
  const initial = () => [false,true,false,true,true,true,false,true,false];
  const isSolved = cells => cells.length === 9 && cells.every(value => value === true);
  function press(cells, index) {
    const next = cells.slice();
    if (!Number.isInteger(index) || index < 0 || index > 8 || index === 4) return next;
    const r = Math.floor(index / 3), c = index % 3;
    for (const [dy,dx] of [[0,0],[-1,0],[1,0],[0,-1],[0,1]]) {
      const y = r + dy, x = c + dx, target = y * 3 + x;
      if (y >= 0 && y < 3 && x >= 0 && x < 3 && target !== 4) next[target] = !next[target];
    }
    return next;
  }
  const rules = { initial, press, isSolved };
  if (typeof module !== 'undefined' && module.exports) { module.exports = rules; return; }
  const darkSound=typeof root.Audio==='function'?new root.Audio('sounds/dark.mp3'):null;
  if(darkSound){darkSound.preload='auto';darkSound.volume=.9;}
  root.addEventListener?.('pagehide',()=>{darkSound?.pause();});
  const key = 'glassbeatSanctuaryIsabelPuzzleV1';
  let practiceBackup=null,inversionAwake=false,inkOverlay=null,inkTimer=null;
  let cells = initial(), host = null, onSolved = null;
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (Array.isArray(saved) && saved.length === 9 && saved.every(v => typeof v === 'boolean') && saved[4] === true) cells = saved;
  } catch (error) { console.warn('Isabel puzzle could not load:', error); }
  function save() {
    if(practiceBackup)return;
    try { localStorage.setItem(key, JSON.stringify(cells)); }
    catch (error) { console.warn('Isabel puzzle could not save:', error); }
  }
  function clearInkBloom(){if(inkTimer!==null)root.clearTimeout?.(inkTimer);inkTimer=null;inkOverlay?.remove();inkOverlay=null;}
  function inkFlower(){
    const points=Array.from({length:160},(_,i)=>{const a=i*Math.PI*2/160,r=74*(1+.13*Math.sin(7*a+.4)+.075*Math.sin(13*a-1)+.035*Math.sin(23*a)+.1*Math.pow(Math.max(0,Math.cos(17*a+.7)),6));return[Math.cos(a)*r,Math.sin(a)*r];});
    const at=i=>points[(i+points.length)%points.length],pair=p=>p.map(v=>v.toFixed(3)).join(' ');let d='M'+pair(points[0]);
    for(let i=0;i<points.length;i++){const a=at(i-1),b=at(i),c=at(i+1),e=at(i+2);d+='C'+pair(b.map((v,j)=>v+(c[j]-a[j])/6))+' '+pair(c.map((v,j)=>v-(e[j]-b[j])/6))+' '+pair(c);}return d+'Z';
  }
  function startInkBloom(){
    clearInkBloom();const grid=host?.querySelector('.isabel-grid');if(!root.document?.createElementNS||!grid?.getBoundingClientRect)return;
    const rect=grid.getBoundingClientRect();if(!rect.width||!rect.height)return;
    const flower=inkFlower(),tiles=[...host.querySelectorAll('[data-light-cell]')].filter(b=>cells[Number(b.dataset.lightCell)]).map(b=>{const r=b.getBoundingClientRect();return '<rect x="'+((r.left-rect.left)*300/rect.width)+'" y="'+((r.top-rect.top)*300/rect.height)+'" width="'+(r.width*300/rect.width)+'" height="'+(r.height*300/rect.height)+'" fill="url(#isabelInkStone)" stroke="#eff0d9" stroke-width=".7"/>';}).join('');
    inkOverlay=root.document.createElementNS('http://www.w3.org/2000/svg','svg');inkOverlay.setAttribute('class','isabel-ink-bloom');inkOverlay.setAttribute('viewBox','0 0 300 300');inkOverlay.setAttribute('preserveAspectRatio','none');inkOverlay.setAttribute('aria-hidden','true');
    inkOverlay.innerHTML='<defs><linearGradient id="isabelInkStone" x2="1" y2="1"><stop stop-color="#f2f2e6"/><stop offset="1" stop-color="#d1d6c6"/></linearGradient><filter id="isabelInkFeather" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation=".65"/></filter><mask id="isabelInkMask" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="300"><rect width="300" height="300" fill="white"/><g transform="translate(150 150)"><path class="ink-flower-front" d="'+flower+'" fill="black" filter="url(#isabelInkFeather)"/></g></mask></defs><g mask="url(#isabelInkMask)">'+tiles+'</g>';
    grid.appendChild(inkOverlay);inkTimer=root.setTimeout(()=>{clearInkBloom();},1000);
  }
  function setInversionAwake(value){inversionAwake=value;if(!value){if(darkSound){darkSound.pause();darkSound.currentTime=0;}clearInkBloom();root.SanctuaryF13Launch?.cancel(true);}root.document?.getElementById('roomView')?.classList.toggle('isabel-betrayal-awakened',value);}
  const inversionEntry=()=>!!practiceBackup&&root.SanctuaryBetrayalEnding?.complete===true;
  function update() {
    if (!host) return;
    const solved = isSolved(cells);
    host.querySelector('.isabel-grid').classList.toggle('isabel-complete', solved);
    host.querySelectorAll('[data-light-cell]').forEach(button => {
      const i = Number(button.dataset.lightCell);
      button.classList.toggle('is-white', cells[i]);
      button.disabled = inversionEntry()?(i!==4||inversionAwake):i === 4 || solved;
      button.setAttribute('aria-pressed', String(cells[i]));
      button.setAttribute('aria-label', `${Math.floor(i/3)+1}行${i%3+1}列、${cells[i] ? '白' : '黒'}${i === 4 && !inversionEntry() ? '、ロック中' : ''}`);
    });
  }
  root.SanctuaryIsabelPuzzle = {
    get solved() { return isSolved(practiceBackup||cells); },
    completeForTest() { cells=Array(9).fill(true);save();host=null;onSolved=null; },
    beginPractice(){setInversionAwake(false);if(!practiceBackup)practiceBackup=cells.slice();cells=initial();},
    resetPractice(){if(!inversionEntry())return false;setInversionAwake(false);cells=initial();update();return true;},
    endPractice(){setInversionAwake(false);if(practiceBackup){cells=practiceBackup;practiceBackup=null;}},
    reset() { setInversionAwake(false);practiceBackup=null;cells = initial(); save(); host = null; onSolved = null; },
    mount(container, callback) {
      host = container; onSolved = callback;
      const lock = '<svg class="isabel-lock" viewBox="0 0 32 36" aria-hidden="true"><path d="M8 16V10a8 8 0 0 1 16 0v6M5 16H27V33H5ZM16 22V27"/></svg>';
      const entry=inversionEntry();
      const invitation='<svg class="isabel-red-invitation beyond-passage" aria-disabled="false" viewBox="0 0 100 100" aria-hidden="true"><g class="passage-invitation" style="--invitation-x:50px;--invitation-y:50px"><path d="M50 17L83 50L50 83L17 50Z"/><path d="M50 17L83 50L50 83L17 50Z"/></g></svg>';
      host.innerHTML = `<div class="isabel-grid" role="group" aria-label="${entry?'石板の仕掛け':'全て白にする石板。中央は白で固定'}">${cells.map((_,i) => `<button class="light-cell${i === 4 && !entry ? ' locked-cell' : ''}" type="button" data-light-cell="${i}">${i === 4 ? (entry?invitation:lock) : '<span class="cell-engraving" aria-hidden="true"></span>'}</button>`).join('')}</div>`;
      host.querySelectorAll('[data-light-cell]').forEach(button => {
        button.addEventListener('click', () => {
          const i = Number(button.dataset.lightCell);
          if(inversionEntry()){if(i===4&&!inversionAwake){if(darkSound){darkSound.currentTime=0;darkSound.play().catch(()=>{});}startInkBloom();for(const index of [4,1,3,5,7])cells[index]=!cells[index];setInversionAwake(cells.every(value=>!value));update();if(inversionAwake){const rect=button.getBoundingClientRect?.();root.SanctuaryF13Launch?.launch({flower:inkFlower(),origin:rect?{x:rect.left+rect.width/2,y:rect.top+rect.height/2}:null});}}return;}
          if (i === 4 || isSolved(cells)) return;
          cells = press(cells,i); save(); update();
          if (isSolved(cells)) onSolved();
        });
      });
      update();
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
