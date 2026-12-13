(function(root){
  const data=root.SanctuaryMidbossData,key='glassbeatSanctuaryMidbossV1';
  const view=document.getElementById('midbossView'),stage=document.getElementById('midbossStage');
  const inscription=document.getElementById('midbossInscription'),music=document.getElementById('midbossMusic'),challenge=document.getElementById('midbossChallenge');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let saved='',phase='idle',active=false,token=0,player=root.SanctuaryMidbossLaunch?.launch||null,cameraDrag=null,suppressExitClick=false;
  const waits=new Map();
  try{saved=localStorage.getItem(key)||'';}catch(error){console.warn(error);}
  view.addEventListener('pointerdown',event=>{
    if(!active||!['waiting','complete'].includes(phase)||event.isPrimary===false||(event.pointerType==='mouse'&&event.button!==0)||event.target.closest('button'))return;
    cameraDrag={id:event.pointerId,x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY,moved:false};suppressExitClick=false;
  });
  view.addEventListener('pointermove',event=>{
    if(cameraDrag?.id!==event.pointerId)return;
    if(!cameraDrag.moved&&Math.hypot(event.clientX-cameraDrag.startX,event.clientY-cameraDrag.startY)<7)return;
    cameraDrag.moved=true;suppressExitClick=true;view.setPointerCapture(event.pointerId);
    root.SanctuaryMidbossRoom?.look(-(event.clientX-cameraDrag.x)*.12,(event.clientY-cameraDrag.y)*.08);
    cameraDrag.x=event.clientX;cameraDrag.y=event.clientY;
  });
  function endLook(event){if(cameraDrag?.id!==event.pointerId)return;if(view.hasPointerCapture(event.pointerId))view.releasePointerCapture(event.pointerId);cameraDrag=null;}
  view.addEventListener('pointerup',endLook);view.addEventListener('pointercancel',endLook);
  view.addEventListener('click',event=>{
    if(suppressExitClick){suppressExitClick=false;return;}
    if(active&&event.target.closest('.midboss-exit-target'))returnToJunction();
  });
  function updateReturnControl(){
    const locked=active&&['intro','playing','after'].includes(phase),back=document.getElementById('sanctuaryBack');
    back.setAttribute('aria-disabled','false');back.tabIndex=0;
    view.classList[locked?'add':'remove']('midboss-return-locked');
  }
  function readyAfterReplay(){
    if(saved!=='complete'){waiting();return;}
    phase='complete';music.hidden=true;challenge.disabled=true;view.classList.add('midboss-anomaly');updateReturnControl();
  }
  function save(value){saved=value;try{localStorage.setItem(key,value);}catch(error){console.warn(error);}}
  function wait(ms){return new Promise(resolve=>{const id=setTimeout(()=>{waits.delete(id);resolve(true);},ms);waits.set(id,resolve);});}
  function inscriptionText(lines){
    inscription.querySelectorAll('p').forEach((p,i)=>p.textContent=lines[i]||'');
    inscription.hidden=false;view.classList.add('midboss-inscribed');
  }
  async function effect(name){
    if(name==='puzzle-sound')root.SanctuaryAudio?.solvePuzzle();
    if(name==='approach'){view.classList.add('midboss-close');root.SanctuaryMidbossRoom?.approach(reduced?0:1500);await wait(reduced?100:1500);}
    if(name==='awaken'){view.classList.add('midboss-awakened');root.SanctuaryAudio?.playNoesisIntro();await wait(reduced?150:1000);}
    if(name==='trial'){view.classList.add('midboss-trial');await wait(reduced?150:2200);}
    if(name==='quiet'){
      music.hidden=true;view.classList.remove('midboss-trial','midboss-awakened','midboss-inscribed');view.classList.add('midboss-quiet');
      if(!await wait(reduced?100:900))return;inscription.hidden=true;
    }
    if(name==='take-score'){view.classList.add('midboss-score-taken');root.SanctuaryMidbossRoom?.takeScore(reduced?0:900);await wait(reduced?100:900);}
  }
  async function run(steps,current){
    for(const step of steps){
      if(!active||current!==token)return false;
      if(step.type==='say'){
        if(!await root.SanctuaryRoomDialogue.say(step.speaker,['「'+step.text+'」']))return false;
      }else if(step.type==='effect')await effect(step.name);
      else if(step.type==='inscription'){inscriptionText(step.lines);await wait(reduced?150:1900);}
      if(!active||current!==token)return false;
    }
    return true;
  }
  function waiting(){
    phase='waiting';root.SanctuaryMidbossRoom?.setApproach(1);view.classList.add('midboss-close','midboss-awakened');view.classList.remove('midboss-trial');
    inscriptionText(['この譜を求める者よ。','歌をもって、汝の力を示せ。']);
    music.hidden=false;challenge.disabled=typeof player!=='function';save('waiting');updateReturnControl();
  }
  function stop(){
    if(cameraDrag&&view.hasPointerCapture(cameraDrag.id))view.releasePointerCapture(cameraDrag.id);cameraDrag=null;
    root.SanctuaryMidbossRoom?.stop();
    root.SanctuaryAudio?.stopNoesisIntro();
    root.SanctuaryMidbossLaunch?.cancel();
    token++;for(const [id,resolve]of waits){clearTimeout(id);resolve(false);}waits.clear();
    if(active)root.SanctuaryRoomDialogue.close();active=false;phase='idle';updateReturnControl();
  }
  function returnToJunction(){
    if(root.SanctuaryEntryTransition.active||root.SanctuaryMidbossLaunch?.active||['intro','playing','after'].includes(phase))return;
    stop();
    root.SanctuaryMidbossRoom?.beginExit();
    root.SanctuaryEntryTransition.run({turn(t){root.SanctuaryMidbossRoom?.exitTurn(t);},move(t){root.SanctuaryMidbossRoom?.exitMove(t);},onArrive(){root.SanctuaryBeyond.show();}});
  }
  async function completePerformance(){
    if(!active||!['waiting','playing'].includes(phase))return false;
    const current=token;phase='after';challenge.disabled=true;updateReturnControl();
    await effect('quiet');
    if(!active||current!==token)return false;
    const result=await root.SanctuaryStory.play(data.afterStory||'chapter6_episode7');
    if(!active||current!==token)return false;
    if(!result.completed){readyAfterReplay();return false;}
    await effect('take-score');
    if(!active||current!==token)return false;
    view.classList.add('midboss-anomaly');music.hidden=true;challenge.disabled=true;
    await wait(reduced?100:1100);if(!active||current!==token)return false;
    save('complete');localStorage.removeItem('glassbeatSanctuaryNoesisPerformanceV1');phase='complete';updateReturnControl();return true;
  }
  async function startPerformance(){
    if(phase!=='waiting'||saved==='complete'||typeof player!=='function')return;
    phase='playing';challenge.disabled=true;music.hidden=true;updateReturnControl();const current=token;
    try{
      const result=await player({song:data.song,difficulty:localStorage.getItem('glassbeatSanctuaryDifficultyV1')||'basic'});
      if(current!==token||!active)return;
      if(result?.navigating)return;
      if(result===true||result?.completed)await completePerformance();else readyAfterReplay();
    }catch(error){if(current===token&&active)readyAfterReplay();console.warn('Noesis playback could not start:',error);}
  }
  challenge.addEventListener('click',startPerformance);
  window.addEventListener('keydown',event=>{
    // 楽曲実装前の演出確認専用。実際のプレイやスコアは生成しない。
    if((!root.Chapter6Access||root.Chapter6Access.debug)&&event.ctrlKey&&event.shiftKey&&event.code==='Enter'&&!event.repeat&&active&&phase==='waiting'){
      event.preventDefault();event.stopImmediatePropagation();completePerformance();
    }
  },true);
  root.SanctuaryMidboss={
    get completed(){return saved==='complete';},get phase(){return phase;},
    async open({resumeCompleted=false}={}){
      stop();active=true;const current=token;
      view.classList.remove('midboss-close','midboss-awakened','midboss-trial','midboss-inscribed','midboss-quiet','midboss-score-taken','midboss-anomaly');
      stage.style.transform='';root.SanctuaryMidbossRoom?.reset();inscription.hidden=true;music.hidden=true;
      showView('midboss');
      if(resumeCompleted||(saved!=='complete'&&localStorage.getItem('glassbeatSanctuaryNoesisPerformanceV1')==='complete')){
        root.SanctuaryMidbossRoom?.setApproach(1);view.classList.add('midboss-close');
        if(saved==='complete')view.classList.add('midboss-score-taken');
        phase='playing';await completePerformance();return;
      }
      if(saved==='complete'){
        phase='complete';root.SanctuaryMidbossRoom?.setApproach(1);view.classList.add('midboss-close','midboss-score-taken','midboss-quiet');readyAfterReplay();
        let revisit=false;try{revisit=JSON.parse(localStorage.getItem('rhythmGame')||'{}').storyRead?.chapter6_episode9===true;}catch(error){}
        if(revisit)await root.SanctuaryRevisit?.rightRoom();return;
      }
      if(saved==='waiting'){waiting();return;}
      phase='intro';updateReturnControl();if(await run(data.before,current)){waiting();if(typeof player==='function')await startPerformance();}
    },
    stop,returnToJunction,completePerformance,startPerformance,
    setPlayer(handler){player=handler;if(phase==='waiting')challenge.disabled=typeof player!=='function';else if(phase==='complete'){challenge.disabled=true;music.hidden=true;}},
    reset(){stop();saved='';try{localStorage.removeItem(key);localStorage.removeItem('glassbeatSanctuaryNoesisPerformanceV1');sessionStorage.removeItem('glassbeatSanctuaryMidbossReturnV1');}catch(error){console.warn(error);}}
  };
})(globalThis);
