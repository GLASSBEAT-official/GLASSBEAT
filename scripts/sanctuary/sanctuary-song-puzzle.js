(function () {
  const board = SanctuaryMirrors;
  const storageKey = 'glassbeatSanctuarySongPuzzleV1';
  let orientations = board.mirrors.map(() => Math.random() < .5 ? 0 : 1), solved = false;
  let practiceBackup=null;
  let restored = false;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (saved && Array.isArray(saved.orientations) && saved.orientations.length === orientations.length && saved.orientations.every(v => v === 0 || v === 1)) {
      orientations = saved.orientations;
      solved = saved.solved === true && [0,1,2].every(i => board.trace(orientations,i).success);
      restored = true;
    }
  } catch (error) { console.warn('Sanctuary puzzle could not load:', error); }
  if (!restored) save();
  let host, onSolved, timers = [], firing = false;
  const colors = ['#a5eeff','#ead5a4','#cdbbff'];
  const numerals = ['Ⅰ', 'Ⅱ', 'Ⅲ'];
  const position = p => ({ x: 48 + p.c * 48, y: 48 + p.r * 48 });
  function save() {
    if(practiceBackup)return;
    try { localStorage.setItem(storageKey, JSON.stringify({ orientations, solved })); }
    catch (error) { console.warn('Sanctuary puzzle could not save:', error); }
  }
  function stop() {
    timers.forEach(clearTimeout); timers = []; firing = false;
    if (host) host.querySelectorAll('.song-beam, .song-wave').forEach(node => node.remove());
    if (host) host.querySelectorAll('.glass-target').forEach(node => node.classList.remove('receiving'));
    const button = document.getElementById('singButton');
    if (button) { button.disabled = solved; button.textContent = solved ? '届いた歌' : '歌う'; }
  }
  function render() {
    const grid = Array.from({length:9},(_,i) => `<path d="M24 ${24+i*48}H408M${24+i*48} 24V408"/>`).join('');
    const sources = board.starts.map((p,i) => {
      const {x,y} = position(p), angle = p.dy === 1 ? 90 : -90;
      return `<g class="song-source" style="--song-color:${colors[i]}" transform="translate(${x} ${y})"><circle r="16"/><text y="5">${numerals[i]}</text><path transform="rotate(${angle})" d="M18 -4L23 0L18 4"/></g>`;
    }).join('');
    const goals = board.goals.map((p,i) => {
      const {x,y} = position(p);
      return `<g class="glass-target${solved ? ' receiving' : ''}" data-goal="${i}" style="--song-color:${colors[i]}" transform="translate(${x} ${y})"><path class="glass-shape" d="M0 -21L17 -8L13 13L0 22L-13 13L-17 -8Z"/><path class="glass-crack" d="M0 -21L-5 -8L5 0L-3 13L0 22M5 0L15 -5"/><text y="5">${numerals[i]}</text></g>`;
    }).join('');
    const mirrors = board.mirrors.map((p,i) => {
      const {x,y} = position(p), slash = orientations[i] === 0;
      return `<g class="song-mirror" role="button" tabindex="${solved ? '-1' : '0'}" aria-label="鏡 ${p.r+1}行${p.c+1}列、${slash ? '右上がり' : '右下がり'}。回転" aria-disabled="${solved}" data-mirror="${i}" transform="translate(${x} ${y})"><rect x="-23" y="-23" width="46" height="46" rx="4"/><circle r="3"/><path d="${slash ? 'M-13 13L13 -13' : 'M-13 -13L13 13'}"/></g>`;
    }).join('');
    host.innerHTML = `<svg class="song-board" viewBox="0 0 432 432" aria-label="鏡で歌の光を同じ番号のガラスへ導く"><g class="song-grid">${grid}</g><g class="beam-layer"></g>${sources}${goals}${mirrors}</svg>`;
    host.querySelectorAll('[data-mirror]').forEach(node => {
      function turn() {
        if (solved) return;
        stop(); orientations[Number(node.dataset.mirror)] ^= 1;
        save(); render();
        host.querySelector(`[data-mirror="${node.dataset.mirror}"]`).focus({preventScroll:true});
        document.getElementById('puzzleCaption').textContent = '鏡を回し、歌の力を届けよ';
      }
      node.addEventListener('click', turn);
      node.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); turn(); } });
    });
  }
  function sing() {
    if (solved || firing) return;
    stop(); firing = true;
    const button = document.getElementById('singButton');
    button.disabled = true;
    document.getElementById('puzzleCaption').textContent = '鏡を回し、歌の力を届けよ';
    const results = [0,1,2].map(i => board.trace(orientations,i));
    let longest = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    results.forEach((result,i) => {
      const points = result.points.map(position);
      const length = points.slice(1).reduce((sum,p,n) => sum + Math.hypot(p.x-points[n].x,p.y-points[n].y),0);
      const duration = reduced ? 180 : Math.min(5500, length * 2.4);
      longest = Math.max(longest,duration);
      const path = document.createElementNS('http://www.w3.org/2000/svg','path');
      path.classList.add('song-beam');
      path.setAttribute('d', points.map((p,n) => `${n ? 'L' : 'M'}${p.x} ${p.y}`).join(''));
      path.style.setProperty('--song-color', colors[i]);
      path.style.setProperty('--beam-length', length);
      path.style.setProperty('--beam-duration', duration + 'ms');
      host.querySelector('.beam-layer').appendChild(path);
      timers.push(setTimeout(() => {
        if (result.success) host.querySelector(`[data-goal="${i}"]`).classList.add('receiving');
      }, duration));
    });
    timers.push(setTimeout(() => {
      firing = false;
      if (results.every(result => result.success)) {
        solved = true; save();
        host.querySelectorAll('[data-mirror]').forEach(node => {node.setAttribute('aria-disabled','true');node.setAttribute('tabindex','-1');});
        onSolved();
        button.textContent = '届いた歌';
      } else {
        document.getElementById('puzzleCaption').textContent = '鏡を回し、歌の力を届けよ';
        button.disabled = false; button.textContent = '歌う';
      }
    }, longest + 200));
  }
  window.SanctuarySongPuzzle = {
    get solved() { return practiceBackup?practiceBackup.solved:solved; },
    completeForTest() { stop(); orientations=[1,0,1,1,1,1,0,0,1,1,1,0,0,0,0,1,1,1,0,1]; solved=true; save(); },
    beginPractice(){stop();if(!practiceBackup)practiceBackup={orientations:orientations.slice(),solved};solved=false;orientations=board.mirrors.map(()=>0);},
    endPractice(){if(practiceBackup){stop();({orientations,solved}=practiceBackup);practiceBackup=null;}},
    reset() { practiceBackup=null;
      stop();
      solved = false;
      orientations = board.mirrors.map(() => Math.random() < .5 ? 0 : 1);
      save();
    },
    mount(container, callback) { stop(); host = container; onSolved = callback; render(); },
    stop, sing
  };
})();
