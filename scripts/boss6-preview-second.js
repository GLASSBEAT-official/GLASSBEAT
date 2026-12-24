(function(root){
  let presentation=null,screen=null,exiting=false;
  function play({parent,previous,choice,onEnded,onVideo,formatLevel=String}){
    screen=parent;exiting=false;
    const video=root.document.createElement('video');video.id='boss6UnlockVideoB';video.src='assets/bg/boss6B.mp4';video.preload='auto';video.playsInline=true;video.muted=true;video.controls=false;video.loop=false;video.setAttribute('playsinline','');parent.appendChild(video);onVideo(video);
    const atmosphere=root.document.createElement('div');atmosphere.id='boss6PreviewAtmosphere';atmosphere.setAttribute('aria-hidden','true');
    const sweep=root.document.createElement('i');sweep.className='boss6-preview-sweep';atmosphere.appendChild(sweep);
    const secondSweep=root.document.createElement('i');secondSweep.className='boss6-preview-sweep boss6-preview-sweep-second';atmosphere.appendChild(secondSweep);
    for(let i=0;i<18;i++){const mote=root.document.createElement('i');mote.className='boss6-preview-mote';mote.style.left=(10+(i*17)%55)+'%';mote.style.animationDelay=(-i*.83)+'s';mote.style.animationDuration=(9+i%4)+'s';atmosphere.appendChild(mote);}parent.appendChild(atmosphere);
    presentation=root.document.createElement('div');presentation.id='boss6PreviewPresentation';
    const jacket=root.document.createElement('img');jacket.className='boss6-preview-jacket';jacket.src='songs/boss6/jacket.png';jacket.alt='boss6';presentation.appendChild(jacket);
    const info=root.document.createElement('div');info.className='boss6-preview-info';
    const title=root.document.createElement('h2');title.className='boss6-preview-title';title.textContent='';info.appendChild(title);
    const artist=root.document.createElement('p');artist.className='boss6-preview-artist';artist.textContent='';info.appendChild(artist);
    const difficulty=root.document.createElement('button');difficulty.type='button';difficulty.tabIndex=-1;difficulty.className='diffBtn selected boss6-preview-difficulty diff-'+['basic','expert','eclipse'][choice];difficulty.setAttribute('aria-disabled','true');
    const name=root.document.createElement('span');name.className='diffName';name.textContent=['BASIC','EXPERT','ECLIPSE'][choice];
    const frame=root.document.createElement('div');frame.className='diffFrame';const bar=root.document.createElement('div');bar.className='diffBar';frame.appendChild(bar);frame.appendChild(name);
    const ns='http://www.w3.org/2000/svg',outline=root.document.createElementNS(ns,'svg');outline.classList.add('boss6-difficulty-trace');outline.setAttribute('viewBox','0 0 114 34');outline.setAttribute('aria-hidden','true');
    const trace=root.document.createElementNS(ns,'path');trace.setAttribute('d','M1 1H113L99 33H1Z');trace.setAttribute('pathLength','1');outline.appendChild(trace);frame.appendChild(outline);
    const echo=root.document.createElement('i');echo.className='boss6-difficulty-echo';
    let levelReady=false;
    const level=root.document.createElement('span');level.className='diffLevel boss6-preview-level';level.textContent='';
    let plus=null,impact=null,impactCore=null;const arms=[];
    if(choice===2){plus=root.document.createElement('span');plus.className='diffLevel boss6-preview-plus';plus.setAttribute('aria-label','プラス');plus.style.opacity='0';for(let i=0;i<4;i++){const arm=root.document.createElement('i');arm.className='boss6-plus-arm';plus.appendChild(arm);arms.push(arm);}impact=root.document.createElement('i');impact.className='boss6-plus-impact';impactCore=root.document.createElement('i');impactCore.className='boss6-plus-impact-core';plus.appendChild(impact);plus.appendChild(impactCore);}
    const scan=root.document.createElement('i');scan.className='boss6-level-scan';difficulty.appendChild(frame);difficulty.appendChild(level);if(plus)difficulty.appendChild(plus);difficulty.appendChild(echo);info.appendChild(difficulty);presentation.appendChild(info);parent.appendChild(presentation);
    root.fetch('songs/boss6/info.json').then(r=>r.json()).then(info=>{title.textContent=info.title||'';artist.textContent=info.artist||'';const wanted=['basic','expert','eclipse'][choice],chart=info.charts.find(c=>String(c.displayDifficulty||c.difficulty).toLowerCase()===wanted);if(chart){const value=formatLevel(chart.level,true);level.textContent=choice===2?String(value).replace(/\+$/,''):value;level.appendChild(scan);levelReady=true;update();}}).catch(error=>console.warn('boss6 reveal metadata:',error));
    function update(time=video.currentTime){
      jacket.style.rotate=(-5+Math.max(0,time-1.2)*.12).toFixed(3)+'deg';
      if(time>=1.2)jacket.classList.add('visible');if(time>=1.5){title.classList.add('visible');artist.classList.add('visible');difficulty.classList.add('visible');atmosphere.classList.add('visible');}
      const confirmAt=choice===2?3.51:3.05,confirm=levelReady?time-confirmAt:-1;
      const travel=Math.max(0,Math.min(1,confirm/.85));
      trace.style.strokeDashoffset=String(1-travel);outline.style.opacity=String(confirm>=0&&confirm<.85?Math.sin(travel*Math.PI):0);
      const tail=confirm-.65;echo.style.opacity=String(tail>=0&&tail<1?Math.sin(tail*Math.PI)*.65:0);echo.style.transform='scaleX('+Math.min(1,Math.max(0,tail/.25)).toFixed(3)+')';
      const progress=levelReady?Math.max(0,Math.min(1,(time-2.25)/.8)):0;
      level.style.opacity=progress>0?'1':'0';level.style.clipPath='inset(0 0 '+((1-progress)*100).toFixed(2)+'% 0)';
      if(plus){const p=levelReady?Math.max(0,Math.min(1,(time-3.25)/.26)):0;plus.style.opacity=String(p);const distance=34*Math.pow(1-p,3);const hit=levelReady?time-3.51:-1;const flash=hit>=0&&hit<.28?Math.pow(1-hit/.28,3):0;const rebound=hit>=0&&hit<.28?Math.sin(hit/.28*Math.PI)*.17:0;plus.style.transform='scale('+(1+rebound).toFixed(3)+')';impact.style.opacity=String(flash);impact.style.transform='scale('+(1+(Math.max(0,hit)/.28)*.7).toFixed(3)+') rotate(18deg)';impactCore.style.opacity=String(flash);plus.style.filter=flash>0?'brightness('+(1+flash*2).toFixed(2)+')':'none';arms.forEach((arm,i)=>{const a=i*Math.PI/2;arm.style.opacity=String(.15+.85*p);arm.style.transform='translate3d('+(Math.cos(a)*distance).toFixed(2)+'px,'+(Math.sin(a)*distance).toFixed(2)+'px,0) rotate('+(i*90)+'deg)';});}
      scan.style.top='calc('+(progress*100).toFixed(2)+'% - 2px)';scan.style.opacity=progress>0&&progress<1?'1':'0';
    }
    video.addEventListener('timeupdate',()=>update());
    video.addEventListener('playing',()=>{video.classList.add('visible');previous.classList.remove('visible');
      if(video.requestVideoFrameCallback){const frame=(now,meta)=>{update(meta.mediaTime);if(!exiting&&!video.ended)video.requestVideoFrameCallback(frame);};video.requestVideoFrameCallback(frame);}
    },{once:true});
    video.addEventListener('ended',()=>{update();onEnded();},{once:true});
    video.play().catch(error=>console.warn('boss6B playback:',error));return video;
  }
  function fadeOut(){exiting=true;screen?.classList.add('boss6-preview-exiting');}
  root.Boss6PreviewSecond={play,fadeOut};
})(globalThis);
