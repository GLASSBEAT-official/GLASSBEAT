(function(root){
  const view=document.getElementById('muralView'),hint=document.getElementById('muralHint');
  const sound=new Audio('sounds/piece.mp3');sound.preload='auto';sound.volume=.8;
  const lead=1200,interval=2000,windowMs=160;
  let active=false,visible=false,busy=false,frame=null,start=0,count=0,generation=0;
  function stop(){generation++;active=false;busy=false;if(frame!==null)cancelAnimationFrame(frame);frame=null;root.SanctuaryMural?.setGateWave?.(null);}
  function hide(){stop();sound.pause();sound.currentTime=0;visible=false;hint.textContent='';}
  async function fail(){
    stop();busy=true;const token=generation;hint.textContent='';
    await root.SanctuaryMural?.failGateSong?.();
    if(token!==generation)return;busy=false;play();
  }
  function tick(){
    if(!active)return;
    const time=performance.now()-start,target=1800+count*interval;
    if(time>target+windowMs){fail();return;}
    const progress=(time-target+lead)/lead;
    root.SanctuaryMural?.setGateWave?.(progress>=0?progress:null);
    frame=requestAnimationFrame(tick);
  }
  async function hit(){
    if(!active)return;
    const time=performance.now()-start,target=1800+count*interval;
    // 輪が現れる前の入力は無視。現れた後の早押し・遅押しは失敗。
    if(time<target-lead)return;
    if(Math.abs(time-target)>windowMs){fail();return;}
    count++;sound.currentTime=0;sound.play().catch(error=>console.warn(error));
    root.SanctuaryMural?.resonateGate?.(count);root.SanctuaryMural?.setGateWave?.(null);
    if(count===5){
      active=false;busy=true;if(frame!==null)cancelAnimationFrame(frame);frame=null;hint.textContent='';const token=generation;
      await root.SanctuaryMural?.openGate?.();if(token!==generation)return;
      // 最後の成功音は最後まで再生する。
      busy=false;visible=false;
    }
  }
  function play(){
    stop();count=0;root.SanctuaryMural?.resetGateSong?.();
    hint.textContent='光の輪が重なる瞬間にタップ · SPACE';
    start=performance.now();active=true;frame=requestAnimationFrame(tick);
  }
  view.addEventListener('pointerdown',event=>{
    if(!visible||event.isPrimary===false||(event.pointerType==='mouse'&&event.button!==0)||event.target.closest('button,a'))return;
    event.preventDefault();hit();
  });
  window.addEventListener('keydown',event=>{
    if(!visible||event.code!=='Space'||event.repeat||event.ctrlKey||event.altKey||event.metaKey)return;
    event.preventDefault();event.stopPropagation();hit();
  });
  window.addEventListener('pagehide',hide);
  document.addEventListener('visibilitychange',()=>{
    if(!visible)return;
    if(document.hidden){stop();sound.pause();hint.textContent='';}
    else if(!root.SanctuaryMural?.gateOpened)play();
  });
  root.SanctuaryGateRhythm={show(){if(visible)return;visible=true;root.SanctuaryMural?.faceGate?.();play();},hide,get active(){return active;},get visible(){return visible;}};
})(globalThis);
