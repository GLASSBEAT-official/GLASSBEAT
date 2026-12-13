const rooms = [
  { name: 'ブレイカ', person: 'ブレイカ', motif: 'ひび割れたガラス', detail: '砕けた模様の奥から、人々の声が聞こえる。', instruction: '散らばった声の断片を、ひとつの旋律へ。', dialogue: '「……誰かの声がする。もう少し、近くで聞いてみよう。」', icon: '<path d="M28 3L50 16V42L28 55L6 42V16ZM28 3L23 22L36 31L28 55M6 16L23 22L13 37L6 42M50 16L36 31L50 42M13 37L36 31"/>', puzzle: '<path class="dim" d="M170 22L300 95V245L170 318L40 245V95Z"/><path d="M170 40L153 128L207 169L170 299M55 104L153 128L99 215L55 236M285 104L207 169L285 236M99 215L207 169"/><path class="bright" d="M170 40L153 128L207 169"/><circle cx="153" cy="128" r="8"/><circle cx="207" cy="169" r="8"/><path class="dim" d="M75 82L136 116M224 186L266 220M125 225L166 281"/>' },
  { name: 'リラ', person: 'リラ', motif: '鏡写しの紋様', detail: '幾重にも返る音が、鏡の向こうへ続いている。', instruction: '反響の奥に隠れた、本当の音を見つける。', dialogue: '「同じ音に聞こえても、少しずつ違う。元の響きは、どこ？」', icon: '<path d="M28 2L49 28L28 55L7 28ZM28 2V55M15 18L28 28L41 18M15 38L28 28L41 38"/>', puzzle: '<path class="dim" d="M170 10V325M30 170H310"/><path d="M170 30L285 170L170 310L55 170ZM170 65L255 170L170 275L85 170ZM170 108L221 170L170 232L119 170Z"/><path class="bright" d="M45 240L119 170L170 108L221 170L295 100"/><circle cx="119" cy="170" r="9"/><circle cx="221" cy="170" r="9"/>' },
  { name: 'イザベル', person: 'イザベル', motif: '静かな格子', detail: '整然と刻まれた石の目に、低い音が脈打つ。', instruction: '石板に刻まれた規則を読み、音の道をつなぐ。', dialogue: '「この並び方には、何か意味があるはず。順番に確かめましょう。」', icon: '<path d="M7 7H49V49H7ZM7 21H49M7 35H49M21 7V49M35 7V49M7 49L49 7"/>', puzzle: '<path class="dim" d="M50 50H290V290H50ZM50 110H290M50 170H290M50 230H290M110 50V290M170 50V290M230 50V290"/><path class="bright" d="M50 260H80V140H200V80H290"/><path d="M68 128H92V152H68ZM188 128H212V152H188ZM188 68H212V92H188ZM128 188H152V212H128ZM248 248H272V272H248Z"/><circle cx="50" cy="260" r="8"/><circle cx="290" cy="80" r="8"/>' }
];
const roomSongs = {
  0: { id: 'song53', room: 'breaka', title: 'Rebirth of the MYTH', artist: 's-don' },
  1: { id: 'song50', room: 'lyra', title: 'CrymsoniA', artist: 'DJ KorDai' },
  2: { id: 'song47', room: 'isabel', title: 'bloomist maiden', artist: 'mya（feat.小麦六花）' }
};
const progress = [SanctuarySongPuzzle.solved ? 1 : 0, SanctuaryLyraPuzzle.solved ? 1 : 0, SanctuaryIsabelPuzzle.solved ? 1 : 0]; // パズル成功と楽曲完走は別状態。
const sanctuaryClearKey = 'glassbeatSanctuaryClearedRoomsV1';
try {
  const clears = JSON.parse(localStorage.getItem(sanctuaryClearKey) || '{}');
  if (SanctuarySongPuzzle.solved && clears.breaka === true) progress[0] = 2;
  if (SanctuaryIsabelPuzzle.solved && clears.isabel === true) progress[2] = 2;
  if (SanctuaryLyraPuzzle.solved && clears.lyra === true) progress[1] = 2;
} catch (error) { console.warn('Sanctuary clears could not load:', error); }
let pendingClearRoom = null;
try {
  const key = 'glassbeatSanctuaryClearPresentationV1';
  const pending = JSON.parse(sessionStorage.getItem(key) || 'null');
  sessionStorage.removeItem(key);
  const index = Object.keys(roomSongs).map(Number).find(i => roomSongs[i].room === pending?.room);
  if (index !== undefined && progress[index] === 2 && Date.now() - pending.at < 600000) pendingClearRoom = index;
} catch (error) { console.warn('Sanctuary clear presentation could not load:', error); }
let clearPresentationActive = false;
let clearPresentationTimers = [];
let isabelFogTimers = [];
let lyraRecessTimers = [];
let activeRoom = 0;
const $ = id => document.getElementById(id);
let currentView = 'hall';
let enteringRoom = false;
let entryTimers = [];
let launchingPlay = false;
let launchGeneration = 0;
let launchTimer = null;
const sanctuaryStartSound = new Audio('sounds/startsound.mp3');
sanctuaryStartSound.preload = 'auto';
sanctuaryStartSound.volume = .8;
const roomAngles = [-72, 0, 144];
function showView(view) {
  if(view!=='room'&&globalThis.SanctuaryIsabelAmbience?.active)globalThis.SanctuaryIsabelAmbience.stop();
  if(view!=='room')globalThis.SanctuaryF13Launch?.cancel(true);
  if(view!=='guardian')globalThis.SanctuaryGuardian?.stop();
  if(view!=='glassLab')globalThis.SanctuaryGlassLab?.stop();
  if(view!=='performanceLab')globalThis.SanctuaryPerformanceLab?.stop();
  if(view!=='security')globalThis.SanctuarySecurity?.stop();
  if(view!=='storage')globalThis.SanctuaryStorage?.stop();
  if (view !== 'hall') globalThis.SanctuaryRevisit?.stop();
  if (view !== 'midboss') globalThis.SanctuaryMidboss?.stop();
  if (view !== 'beyond') globalThis.SanctuaryBeyond?.stop();
  if (view !== 'passage') globalThis.SanctuaryDarkPassage?.stop();
  if (view !== 'record') globalThis.SanctuaryRecordRoom?.stop();
  if (view !== 'mural') globalThis.SanctuaryMural?.stop();
  if (view !== 'room') SanctuaryRoomDialogue.close();
  if (view !== 'room') cancelLyraRecess();
  if (view !== 'room') SanctuaryLyraPuzzle.stop();
  if (view !== 'room') cancelIsabelFog();
  if (view !== 'room') { $('songUnlockEffect').replaceChildren(); $('roomView').classList.remove('unlocking'); }
  if (view !== 'room') SanctuarySongPuzzle.stop();
  ['hall', 'room', 'beyond', 'midboss', 'mural', 'record', 'passage', 'storage', 'security', 'performanceLab', 'glassLab', 'guardian'].forEach(name => $(name + 'View').hidden = name !== view);
  currentView = view;
  if(view==='hall'){yaw=-72;rotateHall(0);}
  $('sanctuaryBack').textContent = view === 'room' ? '広間に戻る' : 'BACK';
  $('sanctuaryBack').setAttribute('aria-label', view === 'room' ? '広間に戻る' : '選曲画面に戻る');
  $('sanctuaryBack').setAttribute('href', view === 'room' ? '#hall' : 'select.html');
}
function renderHall() {
  $('roomList').replaceChildren();
  rooms.forEach((room, index) => {
    const button = document.createElement('button');
    button.className = 'spatial-door room-door' + (progress[index] === 2 ? ' cleared' : '');
    button.dataset.roomIndex = String(index);
    if (pendingClearRoom === index) button.classList.add('clear-pending');
    button.style.setProperty('--angle', roomAngles[index] + 'deg');
    button.innerHTML = `<span class="door-clear-lamp" aria-hidden="true"></span><svg class="door-architecture" viewBox="0 0 240 420" aria-hidden="true"><path class="door-stone" d="M20 408V162Q20 80 120 12Q220 80 220 162V408Z"/><path class="door-frame" d="M20 408V162Q20 80 120 12Q220 80 220 162V408ZM34 394V165Q34 90 120 30Q206 90 206 165V394ZM48 380V170Q48 106 120 48Q192 106 192 170V380ZM120 48V380M59 361H181M59 345H181"/><path class="door-inlay" d="M62 330V176Q62 128 106 93V330ZM134 93Q178 128 178 176V330Z"/><g transform="translate(64 175) scale(2)">${room.icon}</g><path class="door-lock" d="M120 278L133 291L120 304L107 291Z"/></svg><span class="door-person">${progress[index] === 2 ? '完了' : progress[index] === 1 ? '解禁済' : ''}</span>`;
    button.setAttribute('aria-label', room.motif + 'の扉' + (progress[index] === 2 ? '・クリア済み、ランプ点灯' : '・ランプ消灯'));
    button.addEventListener('click', () => { if (!suppressDoorClick && !enteringRoom) enterRoom(index); });
    $('roomList').appendChild(button);
    const svg = button.querySelector('.door-architecture');
    const strokes = Array.from(svg.querySelectorAll('.door-frame, .door-inlay, .door-lock'))
      .map(path => `<path d="${path.getAttribute('d')}"/>`).join('');
    svg.insertAdjacentHTML('beforeend', `<defs><clipPath id="doorClearSweep${index}" clipPathUnits="userSpaceOnUse"><rect class="door-clear-sweep" x="0" y="0" width="240" height="420"/></clipPath></defs><g class="door-completion-lines" clip-path="url(#doorClearSweep${index})">${strokes}<g transform="translate(64 175) scale(2)">${room.icon}</g></g>`);
    const particles = Array.from({length:40}, (_, i) => {
      const angle = i * Math.PI * 2 / 40;
      const x = 120 + Math.cos(angle) * 99, y = 218 + Math.sin(angle) * 193;
      const distance = 25 + (i % 5) * 11;
      return `<circle class="door-clear-particle" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${1.3 + (i % 3) * .6}" style="--particle-x:${(Math.cos(angle)*distance).toFixed(1)}px;--particle-y:${(Math.sin(angle)*distance-22).toFixed(1)}px;--particle-delay:${(i%9)*.1}s"/>`;
    }).join('');
    svg.insertAdjacentHTML('beforeend', '<g class="door-clear-particles" aria-hidden="true">' + particles + '</g>');
    document.querySelectorAll('.thread-' + index).forEach(thread => thread.classList.toggle('complete', progress[index] === 2 && pendingClearRoom !== index));
  });
  const count = progress.filter(value => value === 2).length;
  $('gateCount').textContent = count + ' / 3';
  updateGateReadiness();
  $('gateStatus').textContent = '大扉';
  $('hallHint').textContent = count === 3 ? 'ひし形をタップ' : 'ドラッグで見回す · 扉をタップ';
  $('hallHint').hidden = !!globalThis.SanctuaryGate?.opened || $('greatGate').classList.contains('gate-open');
}
function updateGateReadiness(presentationReachedLamp = false) {
  const ready = progress.every(value => value === 2) && (pendingClearRoom === null || presentationReachedLamp);
  $('greatGate').classList.toggle('all-rooms-cleared',ready);
}
function openRoom(index) {
  if(globalThis.SanctuaryIsabelAmbience?.active)globalThis.SanctuaryIsabelAmbience.stop();
  const postExploration=globalThis.SanctuaryBetrayalEnding?.complete===true;
  if(!postExploration)for(const puzzle of [SanctuarySongPuzzle,SanctuaryLyraPuzzle,SanctuaryIsabelPuzzle])puzzle.endPractice?.();
  let revisit=false;
  try{revisit=JSON.parse(localStorage.getItem('rhythmGame')||'{}').storyRead?.chapter6_episode9===true;}catch(error){console.warn(error);}
  $('roomView').classList.toggle('revisit-inactive',revisit&&!postExploration);
  $('roomView').classList.toggle('isabel-betrayal-atmosphere',postExploration&&index===2);
  for(const node of [$('puzzleArt'),$('lyraPieces')]){node.inert=revisit&&!postExploration;node.setAttribute('aria-disabled',String(revisit&&!postExploration));}
  SanctuaryRoomDialogue.close();
  cancelLyraRecess();
  $('roomView').classList.remove('lyra-song-ready');
  SanctuaryLyraPuzzle.stop();
  $('lyraPieces').hidden = index !== 1;
  cancelIsabelFog();
  $('songUnlockEffect').replaceChildren();
  $('roomView').classList.remove('unlocking');
  activeRoom = index;
  const room = rooms[index], state = progress[index];
  $('roomView').dataset.room = String(index);
  $('roomView').classList.toggle('puzzle-complete', state > 0);
  $('roomReward').hidden = state === 0;
  if (index !== 0) $('puzzleArt').innerHTML = `<svg class="puzzle-svg" viewBox="0 0 340 340" role="img" aria-label="${room.motif}のパズル外観">${room.puzzle}</svg>`;
  $('puzzleCaption').textContent = room.instruction;
  $('roomState').textContent = ['探索中', '', '完了'][state];
  $('rewardTitle').textContent = state === 0 ? '未解放の旋律' : '解禁楽曲 — ???';
  $('rewardStatus').textContent = ['仕掛けの先に、音が眠っている。', '楽曲を完走すると、この部屋の音が完成する。', '完走済み。広間の曲線に光が宿った。'][state];
  $('advancePreview').textContent = ['解決後を見る', '完走後を見る', '広間へ戻る'][state];
  $('singButton').hidden = index !== 0;
  $('advancePreview').hidden = index === 0 && state === 0;
  $('advancePreview').disabled = index === 0;
  $('roomView').classList.remove('song-revealed', 'song-restored');
  $('tabletSong').setAttribute('aria-hidden', 'true');
  $('puzzleArt').setAttribute('aria-hidden', 'false');
  if(postExploration){
    $('roomReward').hidden=true;$('advancePreview').hidden=true;$('singButton').hidden=index!==0;
    $('roomState').textContent='完了';$('puzzleCaption').textContent=index===0?'鏡を回し、歌の力を届けよ':'';
    if(index===2)$('puzzleCaption').innerHTML='<span class="betrayal-inversion"><span>反</span><span>転</span></span>せよ';
    if(index===0){SanctuarySongPuzzle.beginPractice();SanctuarySongPuzzle.mount($('puzzleArt'),()=>{});$('singButton').disabled=false;$('singButton').textContent='歌う';}
    else if(index===1){SanctuaryLyraPuzzle.beginPractice();SanctuaryLyraPuzzle.mount($('puzzleArt'),$('lyraPieces'),()=>{});}
    else{SanctuarySongPuzzle.stop();SanctuaryIsabelPuzzle.beginPractice();SanctuaryIsabelPuzzle.mount($('puzzleArt'),()=>{});}
    showView('room');if(index===2)globalThis.SanctuaryIsabelAmbience?.start();return;
  }
  if(revisit){
    $('roomReward').hidden=true;$('advancePreview').hidden=true;$('singButton').hidden=true;
    $('puzzleCaption').textContent='';
    if(index===0)SanctuarySongPuzzle.mount($('puzzleArt'),()=>{});
    else if(index===1)SanctuaryLyraPuzzle.mount($('puzzleArt'),$('lyraPieces'),()=>{});
    else{SanctuarySongPuzzle.stop();SanctuaryIsabelPuzzle.mount($('puzzleArt'),()=>{});}
    for(const node of [$('puzzleArt'),$('lyraPieces')]){
      node.querySelectorAll('button,input,select,textarea').forEach(control=>control.disabled=true);
      node.querySelectorAll('[tabindex]').forEach(control=>control.setAttribute('tabindex','-1'));
    }
    showView('room');return;
  }
  if (index === 0) {
    $('roomReward').hidden = true;
    $('advancePreview').hidden = true;
    $('puzzleCaption').textContent = state > 0 ? '' : '鏡を回し、歌の力を届けよ';
    $('roomState').textContent = state > 0 ? '' : '';
    $('singButton').hidden = state > 0;
    $('singButton').disabled = SanctuarySongPuzzle.solved;
    $('singButton').textContent = '歌う';
    SanctuarySongPuzzle.mount($('puzzleArt'), () => {
      progress[0] = 1;
      globalThis.SanctuaryAudio?.solvePuzzle();
      revealBreakaSong(false);
    });
    if (state > 0) revealBreakaSong(true);
  } else {
    SanctuarySongPuzzle.stop();
    if (index === 1) {
      $('roomReward').hidden = true;
      $('advancePreview').hidden = true;
      $('puzzleCaption').textContent = '';
      $('roomState').textContent = state > 0 ? (state === 2 ? '完了' : '') : '';
      showView('room');
      SanctuaryLyraPuzzle.mount($('puzzleArt'),$('lyraPieces'),() => {
        progress[1] = 1;
      globalThis.SanctuaryAudio?.solvePuzzle();
        playLyraRecessUnlock();
      });
      if (state > 0) revealLyraSong();
    } else if (index === 2) {
      $('roomReward').hidden = true;
      $('advancePreview').hidden = true;
      $('puzzleCaption').textContent = state > 0 ? '' : 'すべての石板を白にせよ';
      $('roomState').textContent = state > 0 ? (state === 2 ? '完了' : '') : '';
      SanctuaryIsabelPuzzle.mount($('puzzleArt'), () => {
        progress[2] = 1;
      globalThis.SanctuaryAudio?.solvePuzzle();
        playIsabelFogUnlock();
      });
      if (state > 0) revealIsabelSong();
    }
  }
  showView('room');
  SanctuaryRoomDialogue.showFirst(index);
}
function revealBreakaSong(restored) {
  configureTabletSong(0);
  $('roomView').classList.add('puzzle-complete', 'song-revealed');
  $('roomView').classList.toggle('song-restored', restored);
  $('tabletSong').setAttribute('aria-hidden', 'false');
  $('puzzleArt').setAttribute('aria-hidden', 'true');
  $('roomState').textContent = progress[0] === 2 ? '完了' : '';
  $('puzzleCaption').textContent = '';
  $('singButton').hidden = true;
  $('roomReward').hidden = true;
  $('advancePreview').hidden = true;
  if (!restored) playSongUnlockEffect();
}
function configureTabletSong(index) {
  const song = roomSongs[index];
  $('tabletSong').dataset.songId = song.id;
  $('tabletSongImage').src = `songs/${song.id}/jacket.png`;
  $('tabletSongImage').alt = song.title + ' のジャケット';
  document.querySelector('.jacket-touch').setAttribute('aria-label', song.title + ' をプレイ');
}
function revealLyraSong() {
  configureTabletSong(1);
  $('roomView').classList.add('puzzle-complete','song-revealed','song-restored','lyra-song-ready');
  $('tabletSong').setAttribute('aria-hidden','false');
  $('puzzleArt').setAttribute('aria-hidden','true');
  $('roomState').textContent = progress[1] === 2 ? '完了' : '';
  $('puzzleCaption').textContent = '';
  $('singButton').hidden = true;$('roomReward').hidden = true;$('advancePreview').hidden = true;
}
function cancelLyraRecess() {
  lyraRecessTimers.forEach(clearTimeout);lyraRecessTimers = [];
  $('roomView').classList.remove('lyra-recess-active','lyra-jacket-revealing');
  if ($('roomView').dataset.room === '1') $('roomView').classList.remove('unlocking');
}
function playLyraRecessUnlock() {
  cancelLyraRecess();configureTabletSong(1);
  $('roomView').classList.add('puzzle-complete','unlocking','lyra-recess-active');
  $('roomState').textContent = '';$('puzzleCaption').textContent = '';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  lyraRecessTimers.push(setTimeout(()=>{
    $('roomView').classList.add('song-revealed','lyra-jacket-revealing');
    $('tabletSong').setAttribute('aria-hidden','false');
    $('puzzleArt').setAttribute('aria-hidden','true');
    $('roomState').textContent = '';
  },reduced ? 150 : 1900));
  lyraRecessTimers.push(setTimeout(()=>{
    revealLyraSong();cancelLyraRecess();
  },reduced ? 500 : 4300));
}
function revealIsabelSong() {
  configureTabletSong(2);
  $('roomView').classList.add('puzzle-complete', 'song-revealed', 'song-restored');
  $('tabletSong').setAttribute('aria-hidden', 'false');
  $('puzzleArt').setAttribute('aria-hidden', 'true');
  $('roomState').textContent = progress[2] === 2 ? '完了' : '';
  $('puzzleCaption').textContent = '';
  $('singButton').hidden = true;
  $('roomReward').hidden = true;
  $('advancePreview').hidden = true;
}
function cancelIsabelFog() {
  isabelFogTimers.forEach(clearTimeout);
  isabelFogTimers = [];
  $('isabelFog').classList.remove('fog-active');
  $('roomView').classList.remove('isabel-fog-active');
  if ($('roomView').dataset.room === '2') $('roomView').classList.remove('unlocking');
}
function playIsabelFogUnlock() {
  cancelIsabelFog();
  configureTabletSong(2);
  $('puzzleCaption').textContent = '';
  $('roomView').classList.add('unlocking', 'isabel-fog-active');
  $('isabelFog').classList.add('fog-active');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  isabelFogTimers.push(setTimeout(revealIsabelSong, reduced ? 200 : 2300));
  isabelFogTimers.push(setTimeout(cancelIsabelFog, reduced ? 650 : 5800));
}
function playSongUnlockEffect() {
  const effect = $('songUnlockEffect');
  effect.replaceChildren();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $('roomView').classList.add('unlocking');
  const colors = ['#a5eeff', '#ead5a4', '#cdbbff'];
  const bursts = SanctuaryMirrors.goals.map((goal, index) => {
    const x = 48 + goal.c * 48, y = 48 + goal.r * 48;
    const particles = Array.from({ length: 54 }, (_, n) => {
      const angle = n * 2.39996 + index;
      const radius = (n / 54) * 85;
      const distance = 100 + Math.random() * 210;
      const startX = x + Math.cos(angle) * radius;
      const startY = y + Math.sin(angle) * radius;
      const endX = x + Math.cos(angle) * (radius + distance);
      const endY = y + Math.sin(angle) * (radius + distance);
      const style = `--sx:${startX}px;--sy:${startY}px;--ex:${endX}px;--ey:${endY}px;--spark-size:${.65 + Math.random() * 1.2};animation-delay:${n * 52}ms;--mote-color:${colors[index]}`;
      return `<circle class="unlock-spark" r="2.4" style="${style}"/>`;
    }).join('');
    return `<g transform="translate(${x} ${y})"><g class="unlock-core" style="--core-delay:${index * 100}ms"><circle class="unlock-corona" r="10" fill="url(#unlockGlow${index})"/><circle r="4" fill="url(#unlockHeart${index})"/><path class="unlock-core-cross" d="M-14 0H14M0 -14V14"/></g></g><g>${particles}</g>`;
  }).join('');
  const gradients = colors.map((color,index) => `<radialGradient id="unlockGlow${index}"><stop stop-color="#ffffff" stop-opacity=".95"/><stop offset=".22" stop-color="${color}" stop-opacity=".9"/><stop offset=".65" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient><radialGradient id="unlockHeart${index}"><stop stop-color="#ffffff"/><stop offset=".55" stop-color="#f5ffff"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`).join('');
  effect.innerHTML = `<svg viewBox="0 0 432 432" focusable="false"><defs>${gradients}</defs>${bursts}<rect class="unlock-light-sheet" x="0" y="0" width="432" height="432"/></svg>`;
  effect.querySelector('.unlock-light-sheet').addEventListener('animationend', () => {
    effect.replaceChildren();
    $('roomView').classList.remove('unlocking');
  }, { once: true });
}
function returnHall() {
  if (enteringRoom) return;
  globalThis.SanctuaryGate?.leave();
  pointer=null;suppressDoorClick=false;
  $('hallWorld').style.transition='none';
  renderHall(); showView('hall');
  rotateHall(0);
}
document.querySelectorAll('img').forEach(image => { image.draggable = false; });
document.addEventListener('dragstart', event => {
  if (event.target.tagName === 'IMG') event.preventDefault();
}, true);
$('roomPuzzleReset').addEventListener('click', () => {
  if (currentView !== 'room' || progress[activeRoom] > 0 || launchingPlay) return;
  if (activeRoom === 1) SanctuaryLyraPuzzle.reset();
  else if (activeRoom === 2) SanctuaryIsabelPuzzle.reset();
  else return;
  globalThis.SanctuaryAudio?.resetPuzzle();
  openRoom(activeRoom);
  if (activeRoom === 2) $('puzzleArt').querySelector('.isabel-grid').classList.add('isabel-reset-flash');
});
$('singButton').addEventListener('click', () => SanctuarySongPuzzle.sing());
window.addEventListener('pagehide', () => { SanctuarySongPuzzle.stop(); SanctuaryLyraPuzzle.stop(); cancelIsabelFog(); cancelLyraRecess(); });
$('sanctuaryBack').addEventListener('click', event => {
  if (enteringRoom || launchingPlay || clearPresentationActive || globalThis.SanctuaryGate?.active || globalThis.SanctuaryEntryTransition?.active) { event.preventDefault(); return; }
  if (currentView === 'room') { event.preventDefault(); returnHall(); }
});

$('greatGate').addEventListener('click', event => {
  if (suppressDoorClick || enteringRoom || clearPresentationActive || globalThis.SanctuaryGate?.active || globalThis.SanctuaryEntryTransition?.active) return;
  if (!progress.every(value => value === 2)) return;
  if (!globalThis.SanctuaryGate?.opened && event.detail !== 0 && !event.target.closest('.seal')) return;
  yaw = -72;rotateHall(0);
  closeDifficultyChoices();
  globalThis.SanctuaryGate.open();
});
// テスト用：大扉解禁直後へ戻し、6-6と右ルートの案内を再確認できる状態にする。
function resetSanctuaryTestCheckpoint() {
  globalThis.SanctuaryEntryTransition?.cancel();
  cancelSanctuaryLaunch();
  cancelClearPresentation();
  entryTimers.forEach(clearTimeout);
  entryTimers = [];
  clearTimeout(clickReset);
  enteringRoom = false;
  pointer = null;
  suppressDoorClick = false;
  document.body.classList.remove('entering-room');
  $('entryVeil').classList.remove('covered');
  $('hallWorld').style.transition = 'none';
  globalThis.SanctuaryStory?.close(false,true);
  globalThis.SanctuaryGate?.cancel();
  globalThis.SanctuaryMidboss?.reset();
  globalThis.SanctuaryBeyond?.resetIntro();
  SanctuarySongPuzzle.completeForTest();
  SanctuaryIsabelPuzzle.completeForTest();
  SanctuaryLyraPuzzle.completeForTest();
  SanctuaryRoomDialogue.reset();
  try {
    localStorage.removeItem('glassbeatSanctuaryNoesisRevisitedV1');
    localStorage.setItem(sanctuaryClearKey,JSON.stringify({breaka:true,lyra:true,isabel:true}));
    const data=JSON.parse(localStorage.getItem('rhythmGame')||'{}');
    if(data.storyRead)delete data.storyRead.chapter6_episode6;
    localStorage.setItem('rhythmGame',JSON.stringify(data));
    sessionStorage.removeItem('glassbeatSanctuaryClearPresentationV1');
  } catch(error){console.warn('Sanctuary test checkpoint could not save:',error);}
  progress.fill(2);pendingClearRoom=null;
  sanctuaryDifficulty=sanctuaryDifficulty||'basic';
  try{localStorage.setItem(sanctuaryDifficultyKey,sanctuaryDifficulty);}catch(error){console.warn(error);}
  closeDifficultyChoices();updateSanctuaryDifficulty();
  if(difficultyDialog.open)difficultyDialog.close();
  yaw=-72;returnHall();

}
document.addEventListener('keydown', event => {
  if (globalThis.Chapter6Access&&!globalThis.Chapter6Access.debug) return;
  if (!event.ctrlKey || !event.shiftKey || event.code !== 'KeyR') return;
  event.preventDefault();event.stopImmediatePropagation();
  if (!event.repeat) {
    globalThis.SanctuaryDarkPassage?.resetProgress();
    globalThis.SanctuaryMural?.resetGateEvent();
  }
}, true);
// 扉の正面から室内へ進む。
function enterRoom(index, button) {
  if (enteringRoom || clearPresentationActive || globalThis.SanctuaryEntryTransition?.active) return;
  globalThis.SanctuaryAudio?.enterDoor();
  closeDifficultyChoices();
  enteringRoom = true;
  pointer = null;
  const world = $('hallWorld');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const target = -roomAngles[index];
  const turn = ((target - yaw + 540) % 360) - 180;
  yaw += turn;
  document.body.classList.add('entering-room');
  world.style.transition = reduced ? 'none' : 'transform 380ms ease-in-out';
  world.style.transform = 'translateZ(420px) rotateX(-3deg) rotateY(' + yaw + 'deg)';
  entryTimers.push(setTimeout(() => {
    if (!reduced) {
      world.style.transition = 'transform 1000ms cubic-bezier(.5,0,.7,1)';
      world.style.transform = 'translateZ(1060px) rotateX(-3deg) rotateY(' + yaw + 'deg)';
    }
    $('entryVeil').classList.add('covered');
  }, reduced ? 0 : 400));
  entryTimers.push(setTimeout(() => {
    openRoom(index);
    world.style.transition = 'none';
    enteringRoom = false;
    rotateHall(0);
    document.body.classList.remove('entering-room');
    $('entryVeil').classList.remove('covered');
    $('sanctuaryBack').focus({ preventScroll: true });
    entryTimers = [];
  }, reduced ? 250 : 1500));
}
// 視点だけを回転させ、部屋の進行はメモリ上のプレビューに限定する。
let yaw = -72;
let suppressDoorClick = false;
let pointer = null;
let clickReset;
const panorama = $('panorama');
function rotateHall(delta) {
  if (enteringRoom || clearPresentationActive) return;
  yaw = ((yaw + delta) % 360 + 360) % 360;
  $('hallWorld').style.transition='none';
  $('hallWorld').style.transform = 'translateZ(420px) rotateX(-3deg) rotateY(' + yaw + 'deg)';
}
for (let index = 0; index < 16; index++) {
  const wall = document.createElement('div');
  wall.className = 'stone-wall';
  wall.style.setProperty('--angle', index * 22.5 + 'deg');
  wall.setAttribute('aria-hidden', 'true');
  $('wallRing').appendChild(wall);
}
panorama.addEventListener('pointerdown', event => {
  if (enteringRoom || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
  clearTimeout(clickReset);
  suppressDoorClick = false;
  pointer = { id: event.pointerId, x: event.clientX, start: event.clientX, moved: false };
});
panorama.addEventListener('pointermove', event => {
  if (enteringRoom || !pointer || pointer.id !== event.pointerId) return;
  if (!pointer.moved && Math.abs(event.clientX - pointer.start) < 7) return;
  pointer.moved = true;
  suppressDoorClick = true;
  if (!panorama.hasPointerCapture(event.pointerId)) panorama.setPointerCapture(event.pointerId);
  rotateHall((event.clientX - pointer.x) * .14);
  pointer.x = event.clientX;
});
function finishLook(event) {
  if (!pointer || pointer.id !== event.pointerId) return;
  if (panorama.hasPointerCapture(event.pointerId)) panorama.releasePointerCapture(event.pointerId);
  pointer = null;
  clickReset = setTimeout(() => { suppressDoorClick = false; }, 0);
}
panorama.addEventListener('pointerup', finishLook);
panorama.addEventListener('pointercancel', finishLook);
panorama.addEventListener('lostpointercapture', () => { pointer = null; });
panorama.addEventListener('keydown', event => {
  if (globalThis.SanctuaryGate?.active) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault(); rotateHall(event.key === 'ArrowLeft' ? -15 : 15);
  }
});
rotateHall(0);
returnHall();

const sanctuaryDifficultyKey = 'glassbeatSanctuaryDifficultyV1';
let sanctuaryDifficulty = null;
try {
  const saved = localStorage.getItem(sanctuaryDifficultyKey);
  if (['basic', 'expert', 'fracture'].includes(saved)) sanctuaryDifficulty = saved;
} catch (error) { console.warn('Sanctuary difficulty could not load:', error); }
const difficultyDialog = $('sanctuaryDifficultyDialog');
function updateSanctuaryDifficulty() {
  const labels = { basic: 'BA', expert: 'EX', fracture: 'FR' };
  $('sanctuaryDifficultyButton').textContent = labels[sanctuaryDifficulty] || '—';
  $('sanctuaryDifficultyButton').setAttribute('aria-label', sanctuaryDifficulty ? '難易度 ' + sanctuaryDifficulty.toUpperCase() + ' を変更' : '難易度を選択');
  $('sanctuaryDifficultyButton').dataset.difficulty = sanctuaryDifficulty || '';
  $('difficultyClose').hidden = !sanctuaryDifficulty;
  document.querySelectorAll('[data-sanctuary-difficulty]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.sanctuaryDifficulty === sanctuaryDifficulty));
    if ($('difficultyChoices').contains(button)) button.hidden = button.dataset.sanctuaryDifficulty === sanctuaryDifficulty;
  });
}
document.querySelectorAll('[data-sanctuary-difficulty]').forEach(button => {
  button.addEventListener('click', () => {
    if (launchingPlay) return;
    if(!['basic','expert','fracture'].includes(button.dataset.sanctuaryDifficulty))return;
    sanctuaryDifficulty = button.dataset.sanctuaryDifficulty;
    try { localStorage.setItem(sanctuaryDifficultyKey, sanctuaryDifficulty); }
    catch (error) { console.warn('Sanctuary difficulty could not save:', error); }
    updateSanctuaryDifficulty();
    if (difficultyDialog.open) difficultyDialog.close();
    closeDifficultyChoices();
    $('sanctuaryDifficultyButton').focus({ preventScroll: true });
  });
});
$('sanctuaryDifficultyButton').addEventListener('click', () => {
  if (enteringRoom || launchingPlay || clearPresentationActive || difficultyDialog.open) return;
  if (!sanctuaryDifficulty) { difficultyDialog.showModal(); return; }
  const open = $('sanctuaryDifficultyButton').getAttribute('aria-expanded') !== 'true';
  $('difficultyPicker').classList.toggle('choices-open', open);
  $('difficultyChoices').inert = !open;
  $('difficultyChoices').setAttribute('aria-hidden', String(!open));
  $('sanctuaryDifficultyButton').setAttribute('aria-expanded', String(open));
});
function closeDifficultyChoices() {
  $('difficultyPicker').classList.remove('choices-open');
  $('difficultyChoices').inert = true;
  $('difficultyChoices').setAttribute('aria-hidden', 'true');
  $('sanctuaryDifficultyButton').setAttribute('aria-expanded', 'false');
}
function resetSanctuaryDifficulty() {
  sanctuaryDifficulty = null;
  try { localStorage.removeItem(sanctuaryDifficultyKey); }
  catch (error) { console.warn('Sanctuary difficulty could not reset:', error); }
  closeDifficultyChoices();
  updateSanctuaryDifficulty();
  if (!difficultyDialog.open) difficultyDialog.showModal();
}
document.addEventListener('click', event => {
  if (!$('difficultyPicker').contains(event.target)) closeDifficultyChoices();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('sanctuaryDifficultyButton').getAttribute('aria-expanded') === 'true') {
    event.preventDefault(); closeDifficultyChoices();
    $('sanctuaryDifficultyButton').focus({ preventScroll: true });
  }
});
$('difficultyClose').addEventListener('click', () => difficultyDialog.close());
difficultyDialog.addEventListener('cancel', event => {
  if (!sanctuaryDifficulty) event.preventDefault();
});
updateSanctuaryDifficulty();
if (!sanctuaryDifficulty) difficultyDialog.showModal();
if (pendingClearRoom !== null) playClearPresentation(pendingClearRoom);

function cancelClearPresentation() {
  clearPresentationTimers.forEach(clearTimeout);
  clearPresentationTimers = [];
  clearPresentationActive = false;
  pendingClearRoom = null;
  document.body.classList.remove('clear-presentation', 'clear-shaking');
}
function playClearPresentation(index) {
  yaw = -roomAngles[index];
  rotateHall(0);
  if (difficultyDialog.open) { pendingClearRoom = null; renderHall(); return; }
  const door = document.querySelector(`.room-door[data-room-index="${index}"]`);
  if (!door) return;
  clearPresentationActive = true;
  document.body.classList.add('clear-presentation');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  clearPresentationTimers.push(setTimeout(() => {
    door.classList.add('clear-tracing');
    globalThis.SanctuaryAudio?.clearDoor();
    if (!reduced) document.body.classList.add('clear-shaking');
  }, reduced ? 300 : 1400));
  clearPresentationTimers.push(setTimeout(() => {
    door.classList.remove('clear-pending');
    door.classList.add('clear-lamp-ignition');
    document.querySelectorAll('.thread-' + index).forEach(thread => thread.classList.add('complete'));
    updateGateReadiness(true);
  }, reduced ? 500 : 3150));
  clearPresentationTimers.push(setTimeout(() => {
    cancelClearPresentation();
    renderHall();
  }, reduced ? 700 : 4550));
}

function getSanctuaryChartIndex(charts, difficulty) {
  const index = charts.findIndex(chart => String(chart.difficulty).toLowerCase() === difficulty);
  return index >= 0 ? index : difficulty === 'fracture'
    ? charts.findIndex(chart => String(chart.difficulty).toLowerCase() === 'expert') : -1;
}
function cancelSanctuaryLaunch() {
  launchGeneration++;
  clearTimeout(launchTimer);
  launchingPlay = false;
  sanctuaryStartSound.pause();
  sanctuaryStartSound.currentTime = 0;
  document.body.classList.remove('launching-play');
  $('sanctuaryPlayJacket').classList.remove('active', 'expand');
  $('sanctuaryPlayBlack').classList.remove('dark');
}
document.querySelector('.jacket-touch').addEventListener('click', async () => {
  const song = roomSongs[activeRoom];
  const solved = activeRoom === 0 ? SanctuarySongPuzzle.solved : activeRoom === 1 ? SanctuaryLyraPuzzle.solved : activeRoom === 2 && SanctuaryIsabelPuzzle.solved;
  if (launchingPlay || enteringRoom || currentView !== 'room' || !song
      || !solved || $('roomView').classList.contains('unlocking')) return;
  if (!sanctuaryDifficulty) { difficultyDialog.showModal(); return; }
  launchingPlay = true;
  document.body.classList.add('launching-play');
  closeDifficultyChoices();
  const generation = ++launchGeneration;
  const difficulty = sanctuaryDifficulty;
  try {
    const response = await fetch(`songs/${song.id}/info.json`);
    if (!response.ok) throw new Error('Song metadata could not load');
    const info = await response.json();
    if (generation !== launchGeneration) return;
    const chartIndex = getSanctuaryChartIndex(info.charts || [], difficulty);
    if (chartIndex < 0) throw new Error('Selected chart is unavailable');
    let offset = 0;
    try { offset = globalThis.UserOffset?globalThis.UserOffset.read(song.id):Number(JSON.parse(localStorage.getItem('rhythmGame') || '{}').userOffsets?.[song.id]) || 0; }
    catch (error) { console.warn('Song offset could not load:', error); }
    sanctuaryStartSound.currentTime = 0;
    sanctuaryStartSound.play().catch(error => console.warn('Start sound could not play:', error));
    const jacket = $('sanctuaryPlayJacket');
    const rect = document.querySelector('.jacket-touch img').getBoundingClientRect();
    jacket.style.left = rect.left + rect.width / 2 + 'px';
    jacket.style.top = rect.top + rect.height / 2 + 'px';
    jacket.style.width = rect.width + 'px';
    jacket.style.height = rect.height + 'px';
    jacket.style.backgroundImage = `url("songs/${song.id}/jacket.png")`;
    jacket.classList.add('active');
    $('sanctuaryPlayBlack').classList.add('dark');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (generation !== launchGeneration) return;
      jacket.style.left = '50%'; jacket.style.top = '50%';
      jacket.style.width = '200vw'; jacket.style.height = '200vh';
      jacket.classList.add('expand');
    }));
    launchTimer = setTimeout(() => {
      if (generation !== launchGeneration) return;
      location.href = (globalThis.ChartAccess?.authorize(`game.html?song=${song.id}&difficulty=${chartIndex}&userOffset=${offset}&mode=sanctuary&room=${song.room}`) || (`game.html?song=${song.id}&difficulty=${chartIndex}&userOffset=${offset}&mode=sanctuary&room=${song.room}`));
    }, 700);
  } catch (error) {
    if (generation !== launchGeneration) return;
    cancelSanctuaryLaunch();
    $('puzzleCaption').textContent = '楽曲を読み込めませんでした。もう一度タップしてください。';
    console.warn('Sanctuary play could not start:', error);
  }
});

