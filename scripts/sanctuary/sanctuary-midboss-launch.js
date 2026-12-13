(function(root){
  const view=document.getElementById('midbossView'),errorText=document.getElementById('midbossLaunchError');
  const returnKey='glassbeatSanctuaryMidbossReturnV1';
  let active=false,generation=0,frame=null,timers=[];
  function cleanup(restore){
    timers.forEach(clearTimeout);timers=[];if(frame!==null)cancelAnimationFrame(frame);frame=null;
    view.classList.remove('midboss-launching','midboss-launch-preparing');
    if(restore){root.SanctuaryMidbossRoom?.cancelLaunch();root.SanctuaryAudio?.cancelSongTransition();}
  }
  function cancel(){generation++;active=false;cleanup(true);}
  async function launch({difficulty='basic'}={}){
    if(active)return{busy:true};active=true;const current=++generation;
    errorText.hidden=true;errorText.textContent='';view.classList.add('midboss-launch-preparing');
    try{
      const response=await fetch('songs/song52/info.json');if(!response.ok)throw new Error('Noesis metadata could not load');
      const info=await response.json();if(current!==generation)return{cancelled:true};
      const charts=info.charts||[],find=name=>charts.findIndex(chart=>String(chart.difficulty).toLowerCase()===name);
      let index=find(difficulty);if(index<0&&difficulty==='fracture')index=find('expert');
      if(index<0)throw new Error('Noesis chart is unavailable');
      let offset=0;try{offset=globalThis.UserOffset?globalThis.UserOffset.read('song52'):Number(JSON.parse(localStorage.getItem('rhythmGame')||'{}').userOffsets?.song52)||0;}catch(error){console.warn(error);}
      const url='game.html?song=song52&difficulty='+index+'&userOffset='+offset+'&mode=sanctuary&room=noesis';
      await root.SanctuaryAudio?.playNoesisUp?.();
      if(current!==generation)return{cancelled:true};
      root.SanctuaryMidbossRoom?.setApproach(1);root.SanctuaryMidbossRoom?.beginLaunch();
      view.classList.remove('midboss-launch-preparing','midboss-trial');view.classList.add('midboss-launching');
      const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches,duration=reduced?1000:3000,handoff=duration*.77,start=performance.now();
      function tick(now){if(current!==generation)return;const progress=Math.min(1,(now-start)/duration);root.SanctuaryMidbossRoom?.launchProgress(reduced?0:progress);frame=progress<1?requestAnimationFrame(tick):null;}
      frame=requestAnimationFrame(tick);
      timers.push(setTimeout(()=>{if(current===generation)root.SanctuaryAudio?.beginSongTransition(handoff-duration*.35);},duration*.35));
      return await new Promise((resolve,reject)=>{
        timers.push(setTimeout(()=>{
          if(current!==generation){resolve({cancelled:true});return;}
          try{
            sessionStorage.setItem(returnKey,JSON.stringify({song:'song52',completed:false,at:Date.now()}));
            root.SanctuaryMidbossRoom?.launchProgress(reduced?0:handoff/duration);pendingResolve=null;
            globalThis.ChartAccess?.issue(url);location.href=url;resolve({navigating:true});
          }catch(error){reject(error);}
        },handoff));
        // cancel() may run before navigation; resolve the pending launch as well.
        pendingResolve=resolve;
      });
    }catch(error){
      if(current===generation){active=false;cleanup(true);errorText.textContent='楽曲を読み込めませんでした。もう一度お試しください。';errorText.hidden=false;}
      throw error;
    }
  }
  let pendingResolve=null;
  root.SanctuaryMidbossLaunch={
    get active(){return active;},
    launch,
    cancel(){const resolve=pendingResolve;pendingResolve=null;cancel();resolve?.({cancelled:true});}
  };
  window.addEventListener('pagehide',()=>{generation++;timers.forEach(clearTimeout);if(frame!==null)cancelAnimationFrame(frame);});
})(globalThis);
