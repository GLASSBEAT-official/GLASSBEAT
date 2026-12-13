(function(root){
  const bgm = new Audio('sounds/sanctuary.mp3');
  const door = new Audio('sounds/boon.mp3');
  const doorClear = new Audio('sounds/doorclear.wav');
  const puzzle = new Audio('sounds/puzzle.mp3');
  const piece = new Audio('sounds/piece.mp3');
  const authCorrect = new Audio('sounds/correct.mp3');
  authCorrect.preload='auto';authCorrect.volume=.65;
  const securityMiss = new Audio('sounds/be.mp3');
  securityMiss.preload='auto';securityMiss.volume=.65;
  const arrow = new Audio('sounds/arrow.mp3');
  arrow.preload='auto';
  const bigDoor = new Audio('sounds/bigdoor.mp3');
  const songStart = new Audio('sounds/startsound.mp3');
  const noesisIntro = new Audio('sounds/noesisintro.mp3');
  const noesisUp = new Audio('sounds/noesisup.mp3');
  let finishNoesisUp=null;
  function stopNoesisUp(){noesisUp.pause();noesisUp.currentTime=0;finishNoesisUp?.();}
  function puzzleRumble(active){root.SanctuaryMural?.setPuzzleRumble?.(active);}
  puzzle.addEventListener('playing',()=>puzzleRumble(true));
  for(const event of ['ended','pause','error'])puzzle.addEventListener(event,()=>puzzleRumble(false));
  let songFade=null;
  bgm.loop = true;
  bgm.preload = door.preload = doorClear.preload = puzzle.preload = piece.preload = bigDoor.preload = songStart.preload = noesisIntro.preload = noesisUp.preload = 'auto';
  let volume = .7;
  try {
    const value = JSON.parse(localStorage.getItem('rhythmGame') || '{}').settings?.musicVolume;
    if (value !== undefined && Number.isFinite(Number(value))) volume = Math.max(0,Math.min(100,Number(value))) / 100;
  } catch (error) { console.warn('Sanctuary audio settings could not load:',error); }
  bgm.volume = volume;
  door.volume = puzzle.volume = .8;
  doorClear.volume = 1;
  piece.volume = .35;
  bigDoor.volume = .85;
  songStart.volume=.8;
  noesisIntro.volume=.8;
  noesisUp.volume=.8;
  let leaving = false, suspended = false;
  const nightKey='glassbeatSanctuaryNightV1';
  function setNight(active){
    const src=active?'sounds/night.mp3':'sounds/sanctuary.mp3';
    if(!bgm.src.endsWith(src)){bgm.pause();bgm.src=src;bgm.currentTime=0;}
    document.body?.classList?.toggle('sanctuary-night',active);
    try{localStorage.setItem(nightKey,active?'night':'day');}catch(error){console.warn(error);}
    startBgm();
  }
  try{if(localStorage.getItem(nightKey)==='night'){bgm.src='sounds/night.mp3';document.body?.classList?.add('sanctuary-night');}}catch(error){console.warn(error);}
  function startBgm(){
    if (!leaving && !suspended && !document.hidden && bgm.paused) bgm.play().catch(()=>{});
  }
  // 自動再生が制限された場合は、最初の操作で再開する。
  document.addEventListener('pointerdown',startBgm,true);
  document.addEventListener('keydown',startBgm,true);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) bgm.pause(); else startBgm();
  });
  window.addEventListener('pagehide',()=>{leaving=true;stopNoesisUp();securityMiss.pause();authCorrect.pause();bgm.pause();door.pause();doorClear.pause();puzzle.pause();piece.pause();bigDoor.pause();songStart.pause();noesisIntro.pause();if(songFade!==null)clearInterval(songFade);});
  window.addEventListener('pageshow',()=>{leaving=false;startBgm();});
  root.SanctuaryAudio = {
    setNight,
    setBgmDucked(active,gain=.65){bgm.volume=volume*(active?Math.max(0,Math.min(1,gain)):1);},
    beginSongTransition(duration){
      if(songFade!==null)clearInterval(songFade);
      songStart.currentTime=0;songStart.play().catch(error=>console.warn(error));
      const start=performance.now(),initial=bgm.volume;
      songFade=setInterval(()=>{const t=Math.min(1,(performance.now()-start)/duration);bgm.volume=initial*(1-t);if(t>=1){clearInterval(songFade);songFade=null;}},40);
    },
    cancelSongTransition(){stopNoesisUp();if(songFade!==null)clearInterval(songFade);songFade=null;bgm.volume=volume;songStart.pause();songStart.currentTime=0;noesisIntro.pause();noesisIntro.currentTime=0;},
    playNoesisUp(){
      stopNoesisUp();
      return new Promise(resolve=>{
        const finish=()=>{noesisUp.removeEventListener('ended',finish);noesisUp.removeEventListener('error',finish);finishNoesisUp=null;resolve();};
        finishNoesisUp=finish;
        noesisUp.addEventListener('ended',finish);noesisUp.addEventListener('error',finish);
        noesisUp.play().catch(error=>{console.warn(error);finish();});
      });
    },
    playNoesisIntro(){noesisIntro.currentTime=0;noesisIntro.play().catch(error=>console.warn(error));},
    stopNoesisIntro(){noesisIntro.pause();noesisIntro.currentTime=0;},
    fireArrow(){arrow.currentTime=0;arrow.play().catch(error=>console.warn('Arrow sound could not play:',error));},
    openBigDoor(){bigDoor.currentTime=0;bigDoor.play().catch(error=>console.warn('Big door sound could not play:',error));},
    suspend(){suspended=true;bgm.pause();},
    resume(){suspended=false;startBgm();},
    authCorrect(){authCorrect.currentTime=0;authCorrect.play().catch(error=>console.warn('Authentication sound:',error));},
    securityMiss(){securityMiss.currentTime=0;securityMiss.play().catch(error=>console.warn('Security miss sound:',error));},
    resetPuzzle(){piece.currentTime=0;piece.play().catch(error=>console.warn('Reset sound could not play:',error));},
    solvePuzzle(){puzzle.currentTime=0;puzzle.play().catch(error=>{puzzleRumble(false);console.warn('Puzzle sound could not play:',error);});},
    stopPuzzle(){puzzle.pause();puzzle.currentTime=0;puzzleRumble(false);},
    clearDoor(){doorClear.currentTime=0;doorClear.play().catch(error=>console.warn('Door clear sound could not play:',error));},
    enterDoor(){door.currentTime=0;door.play().catch(error=>console.warn('Door sound could not play:',error));}
  };
  startBgm();
})(globalThis);
