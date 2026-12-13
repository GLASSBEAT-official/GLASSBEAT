(function(root){
  let active=null,closing=null,openingAnimation=null;
  const host=document.createElement('dialog');host.id='sanctuaryStoryPlayer';host.setAttribute('aria-label','ストーリー');document.body.appendChild(host);
  function close(completed=false,immediate=false){
    if(closing){if(immediate)closing.finish();return;}
    if(!active)return;
    const previous=active;active=null;
    const opacity=typeof getComputedStyle==='function'?getComputedStyle(host).opacity:'1';
    openingAnimation?.cancel();openingAnimation=null;
    let finished=false,animation=null;
    function finish(){
      if(finished)return;finished=true;animation?.cancel();
      host.close();host.replaceChildren();closing=null;
      previous.resolve({episode:previous.episode,completed});
    }
    closing={finish};
    if(immediate){finish();return;}
    animation=host.animate([{opacity},{opacity:0}],{duration:140,easing:'ease-in',fill:'forwards'});
    animation.finished.then(finish,finish);
  }
  host.addEventListener('cancel',event=>{event.preventDefault();close(false);});
  window.addEventListener('message',event=>{
    if(!active||event.source!==active.frame.contentWindow||event.origin!==location.origin)return;
    if(event.data?.type==='sanctuary-test-reset'){root.resetSanctuaryTestCheckpoint?.();return;}
    if(event.data?.type==='sanctuary-story-ended'&&event.data.episode===active.episode)close(event.data.completed===true);
  });
  root.SanctuaryStory={
    play(episode){
      if(!/^chapter\d+_episode\d+$/.test(episode))return Promise.reject(new Error('Invalid episode ID'));
      close(false,true);
      return new Promise(resolve=>{
        const frame=document.createElement('iframe');frame.title='ストーリー';frame.allow='autoplay';frame.setAttribute('allowtransparency','true');frame.style.visibility='hidden';
        frame.src='story.html?source=sanctuary&episode='+encodeURIComponent(episode);
        active={episode,frame,resolve};host.replaceChildren(frame);host.showModal();
        openingAnimation=host.animate([{opacity:0},{opacity:1}],{duration:550,easing:'ease-out'});
        frame.addEventListener('load',()=>{if(active?.frame!==frame)return;frame.style.visibility='visible';frame.focus();});
      });
    },close
  };
})(globalThis);
