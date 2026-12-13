// Trial chart fault: the upper chart slides while judgement coordinates stay fixed.
(function(root){
  let pane=null,art=null,upperNotes=null,crack=null,clip=null,savedClip='',lanes=[],copies=new Map(),particles=[],particleTick=-1,seamFx=[];
  function reset(){
    if(clip)clip.style.clipPath=savedClip;
    for(const item of lanes)item.node.style.clipPath=item.clip;
    pane?.remove();crack?.remove();pane=art=upperNotes=crack=clip=null;lanes=[];copies.clear();particles=[];particleTick=-1;seamFx=[];
  }
  function frame(enabled,judgeY,notes,currentMs=0){
    if(!enabled){if(pane)reset();return;}
    if(!pane){
      const field=root.document.getElementById('game');clip=root.document.getElementById('noteClipLayer');if(!field||!clip)return;
      const cut=Math.round(judgeY*.78);
      savedClip=clip.style.clipPath||'';clip.style.clipPath='inset('+cut+'px -300px 0)';
      pane=root.document.createElement('div');pane.className='trial-fault-upper';pane.style.height=cut+'px';pane.style.left='0px';
      art=root.document.createElement('div');art.className='trial-fault-art';art.style.backgroundColor=root.getComputedStyle(field).backgroundColor;
      for(let i=0;i<5;i++){
        const lane=root.document.getElementById('lane'+i);if(!lane)continue;
        lanes.push({node:lane,clip:lane.style.clipPath||''});lane.style.clipPath='inset('+cut+'px 0 0)';
        const skin=root.getComputedStyle(lane),copy=root.document.createElement('i');copy.style.background=skin.background;copy.style.borderLeft=skin.borderLeft;copy.style.borderRight=skin.borderRight;art.appendChild(copy);
      }
      upperNotes=root.document.createElement('div');upperNotes.className='trial-fault-notes';pane.appendChild(art);pane.appendChild(upperNotes);field.appendChild(pane);
      crack=root.document.createElement('div');crack.className='trial-fault-crack';crack.style.top=(cut-7)+'px';crack.innerHTML='<svg viewBox="0 0 600 14" preserveAspectRatio="none" aria-hidden="true"><path d="M0 7H60l8-3 11 7 13-5h70l9 4 12-6 14 3h105l10-4 15 8 10-4h95l12-3 10 6 14-3H600"/></svg>';const seam=crack.innerHTML.match(/<path d="([^"]+)"/)[1];
      crack.innerHTML='<svg viewBox="0 0 600 14" preserveAspectRatio="none" aria-hidden="true"><path class="fault-glow-outer" d="'+seam+'"/><path class="fault-glow-inner" d="'+seam+'"/><path class="fault-core" d="'+seam+'"/></svg>';
      for(let i=0;i<14;i++){const mote=root.document.createElement('i');mote.className='trial-fault-mote';mote.style.left=(5+(i*43)%590)+'px';mote.style.width=mote.style.height=(i%3===0?3:2)+'px';crack.appendChild(mote);particles.push(mote);}
      field.appendChild(crack);
    }
      if(seamFx.length===0){
        for(const [element,delay] of [[crack,0]]){
          const shards=[];for(let i=0;i<8;i++){const shard=root.document.createElement('i');shard.className='trial-fault-shard';shard.style.left=(45+i*70)+'px';element.appendChild(shard);shards.push(shard);}seamFx.push({element,delay,shards});
        }
      }
    // Chart time keeps the slide frozen while paused and repeatable after retry.
    const elapsed=Math.max(0,currentMs),cycle=Math.floor(elapsed/4000),phase=elapsed%4000;
    const target=cycle%2===0?48:-48,from=-target;
    const t=cycle===0?1:Math.min(1,phase/450),ease=t*t*(3-2*t);
    const entrance=Math.min(1,elapsed/300),entryEase=entrance*entrance*(3-2*entrance);
    const shift=cycle===0?48*entryEase:from+(target-from)*ease;
    pane.style.transform='translateX('+shift.toFixed(2)+'px)';
    for(const fx of seamFx){
      const reveal=Math.max(0,Math.min(1,(currentMs+350-fx.delay)/200));
      const rip=Math.max(0,Math.min(1,(currentMs+150-fx.delay)/150));
      const flare=Math.max(0,1-Math.abs(currentMs-fx.delay)/180);
      fx.element.style.setProperty?.('--fault-reveal',(reveal*100).toFixed(2)+'%');
      fx.element.style.setProperty?.('--fault-glow',(.12+.88*rip).toFixed(3));
      fx.element.style.setProperty?.('--fault-flare',(1+flare*.65).toFixed(3));
    }
    const tick=Math.floor(currentMs/33);
    if(tick!==particleTick){particleTick=tick;for(let i=0;i<particles.length;i++){
      const life=1500+(i%4)*170,p=((elapsed+i*193)%life)/life,side=i%3===0?1:-1;
      particles[i].style.transform='translate('+(Math.sin(p*Math.PI)*(i%2?7:-7)).toFixed(2)+'px,'+(side*p*(18+i%5*4)).toFixed(2)+'px)';
      particles[i].style.opacity=(Math.sin(p*Math.PI)*.24*Math.min(1,elapsed/200)).toFixed(3);
    }
      for(const fx of seamFx){const burst=(currentMs+100-fx.delay)/600;for(let i=0;i<fx.shards.length;i++){
        const p=Math.max(0,Math.min(1,burst)),side=i%2?1:-1;
        fx.shards[i].style.transform='translate('+(side*p*(10+i%3*7)).toFixed(2)+'px,'+(side*p*(12+i%4*8)+p*p*14).toFixed(2)+'px) rotate('+(side*p*(60+i*17)).toFixed(1)+'deg)';
        fx.shards[i].style.opacity=burst>0&&burst<1?((1-p)*.65).toFixed(3):'0';
      }}
    }
    const active=new Set(notes.filter(n=>n.active&&n.element).map(n=>n.element));
    for(const [element,copy] of copies)if(!active.has(element)){copy.remove();copies.delete(element);}
  }
  function note(data){
    if(!pane||!data.element)return;
    let copy=copies.get(data.element);
    if(!copy){copy=data.element.cloneNode(true);copy.removeAttribute('id');upperNotes.appendChild(copy);copies.set(data.element,copy);}
    copy.className=data.element.className;copy.style.cssText=data.element.style.cssText;
  }
  root.TrialLaneFault={frame,note,reset};
})(globalThis);
