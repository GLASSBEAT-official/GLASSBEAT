(function(root){
  const heartbeat=typeof root.Audio==='function'?new root.Audio('sounds/heart.mp3'):null;
  if(heartbeat){heartbeat.preload='auto';heartbeat.loop=true;heartbeat.volume=0;}
  let ambienceActive=false,ambienceFrame=null;
  function stopAmbience(restore=true,duration=0){
    ambienceActive=false;if(ambienceFrame!==null)root.cancelAnimationFrame(ambienceFrame);ambienceFrame=null;
    const finish=()=>{if(heartbeat){heartbeat.pause();heartbeat.currentTime=0;heartbeat.volume=0;}};
    if(duration>0&&heartbeat){const start=root.performance.now(),volume=heartbeat.volume;const fade=now=>{const t=Math.min(1,(now-start)/duration);heartbeat.volume=volume*(1-t);if(t<1)ambienceFrame=root.requestAnimationFrame(fade);else{ambienceFrame=null;finish();}};ambienceFrame=root.requestAnimationFrame(fade);}else finish();
    if(restore){root.SanctuaryAudio?.setBgmDucked?.(false);root.SanctuaryAudio?.resume?.();}
  }
  function startAmbience({silent=false}={}){
    stopAmbience(false);ambienceActive=true;const start=root.performance.now();
    if(heartbeat){heartbeat.currentTime=0;heartbeat.play().catch(()=>{});}
    if(silent){root.SanctuaryAudio?.setBgmDucked?.(true,0);root.SanctuaryAudio?.suspend?.();}
    const fade=now=>{if(!ambienceActive)return;const t=Math.min(1,(now-start)/1400);if(!silent)root.SanctuaryAudio?.setBgmDucked?.(true,1-t);if(heartbeat)heartbeat.volume=.7*t;if(t<1)ambienceFrame=root.requestAnimationFrame(fade);else{ambienceFrame=null;root.SanctuaryAudio?.suspend?.();}};ambienceFrame=root.requestAnimationFrame(fade);
  }
  root.SanctuaryIsabelAmbience={start:startAmbience,stop:stopAmbience,get active(){return ambienceActive;}};
  let active=false,generation=0,pending=null,overlay=null,departing=false,riser=null;
  function cancel(force=false){if(!active&&!overlay&&!pending)return;if(riser){riser.pause();riser.currentTime=0;}generation++;active=false;if(pending){root.cancelAnimationFrame(pending.frame);pending.resolve(false);pending=null;}if(!departing||force){overlay?.remove();overlay=null;departing=false;root.document?.getElementById('roomView')?.classList.remove('f13-seams-lit');const room=root.document?.getElementById('roomView');if(room&&!room.hidden&&room.classList.contains?.('isabel-betrayal-atmosphere'))startAmbience({silent:true});else{root.SanctuaryAudio?.setBgmDucked?.(false);root.SanctuaryAudio?.resume?.();}}}
  function animate(duration,update,current){return new Promise(resolve=>{const start=root.performance.now();const step=now=>{if(current!==generation){resolve(false);return;}const t=Math.min(1,Math.max(0,(now-start)/duration));update(t);if(t===1){pending=null;resolve(true);}else pending={frame:root.requestAnimationFrame(step),resolve};};pending={frame:root.requestAnimationFrame(step),resolve};});}
  async function launch({flower,origin}={}){
    if(active)return;stopAmbience(false,700);root.SanctuaryAudio?.setBgmDucked?.(true,0);root.SanctuaryAudio?.suspend?.();active=true;departing=false;const current=++generation;
    overlay=root.document.createElement('div');overlay.className='f13-transition';overlay.setAttribute('aria-label','F13 — judah');root.document.body.appendChild(overlay);
    const wait=ms=>animate(ms,()=>{},current);
    try{
      const response=await root.fetch('songs/song54/info.json');if(!response.ok)throw Error('F13 metadata unavailable');const info=await response.json();if(current!==generation)return;
      const selected=String(root.localStorage?.getItem('glassbeatSanctuaryDifficultyV1')||'basic').toLowerCase();
      const difficulty=selected==='basic'?'basic':'expert',charts=info.charts||[];
      const index=charts.findIndex(c=>String(c.difficulty).toLowerCase()===difficulty);if(index<0)throw Error('F13 chart unavailable');
      if(!await wait(1300))return;
      const room=root.document.getElementById('roomView');room.classList.add('f13-seams-lit');
      if(!await animate(700,t=>root.SanctuaryAudio?.setBgmDucked?.(true,1-t),current))return;root.SanctuaryAudio?.suspend?.();
      const w=root.innerWidth,h=root.innerHeight,x=origin?.x??w/2,y=origin?.y??h/2;
      const cover=root.document.createElementNS('http://www.w3.org/2000/svg','svg');cover.setAttribute('viewBox','0 0 '+w+' '+h);cover.setAttribute('preserveAspectRatio','none');cover.innerHTML='<g transform="translate('+x+' '+y+')"><path fill="#000" d="'+flower+'"/></g>';overlay.appendChild(cover);const path=cover.querySelector('path');
      const radius=Math.max(Math.hypot(x,y),Math.hypot(w-x,y),Math.hypot(x,h-y),Math.hypot(w-x,h-y)),scale=radius/40;
      if(!await animate(900,t=>path.setAttribute('transform','scale('+(.01+scale*t)+')'),current))return;
      overlay.style.background='#000';cover.remove();
      if(typeof root.Audio==='function'){if(!riser)riser=new root.Audio('sounds/song35riser.mp3');riser.volume=.9;riser.currentTime=0;riser.play().catch(()=>{});}
      const title=root.document.createElement('div');title.className='f13-title';title.innerHTML='<span class="f13-title-name">F13</span><span class="f13-title-artist">judah</span>';overlay.appendChild(title);
      if(!await animate(800,t=>{title.style.opacity=String(t);},current)||!await wait(1600)||!await animate(600,t=>{title.style.opacity=String(1-t);},current))return;
      const save=JSON.parse(root.localStorage?.getItem('rhythmGame')||'{}');save.song54Unlocked=true;root.localStorage?.setItem('rhythmGame',JSON.stringify(save));
      const offset=root.UserOffset?root.UserOffset.get(save,'song54'):Number(save.userOffsets?.song54)||0;departing=true;root.location.href=(globalThis.ChartAccess?.authorize('game.html?song=song54&difficulty='+index+'&userOffset='+offset+'&f13Intro=1') || ('game.html?song=song54&difficulty='+index+'&userOffset='+offset+'&f13Intro=1'));
    }catch(error){if(current===generation){console.warn('F13 launch:',error);cancel(true);root.SanctuaryIsabelPuzzle?.resetPractice();const caption=root.document.getElementById('puzzleCaption');if(caption)caption.textContent='楽曲を読み込めませんでした。もう一度お試しください。';}}
  }
  root.SanctuaryF13Launch={launch,cancel,get active(){return active;}};
  root.addEventListener('pagehide',()=>{stopAmbience(false);cancel();});
})(globalThis);
