(function(root){
  let active=false,timers=[],frames=new Set();
  const veil=document.getElementById('entryVeil');
  function cancel(){
    timers.forEach(clearTimeout);timers=[];
    frames.forEach(cancelAnimationFrame);frames.clear();active=false;
    document.body.classList.remove('door-entry-active');veil.classList.remove('covered');
  }
  function animate(duration,update,ease){
    if(!update)return;
    const start=performance.now();update(0);
    function step(now){
      if(!active)return;
      const t=Math.min(1,Math.max(0,(now-start)/duration));update(ease(t));
      if(t<1){const id=requestAnimationFrame(time=>{frames.delete(id);step(time);});frames.add(id);}
    }
    const id=requestAnimationFrame(time=>{frames.delete(id);step(time);});frames.add(id);
  }
  root.SanctuaryEntryTransition={
    get active(){return active;},cancel,
    run({turn,move,onArrive,sound=true}){
      if(active)return false;
      active=true;document.body.classList.add('door-entry-active');
      const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(sound)root.SanctuaryAudio?.enterDoor();
      if(reduced){turn?.(1);move?.(1);veil.classList.add('covered');}
      else{
        animate(380,turn,t=>t*t*(3-2*t));
        timers.push(setTimeout(()=>{turn?.(1);animate(1000,move,t=>t*t);veil.classList.add('covered');},400));
      }
      timers.push(setTimeout(()=>{turn?.(1);move?.(1);cancel();onArrive?.();},reduced?250:1500));
      return true;
    }
  };
  window.addEventListener('pagehide',cancel);
})(globalThis);
