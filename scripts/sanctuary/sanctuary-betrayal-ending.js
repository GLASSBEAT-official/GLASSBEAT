(function(root){
  const completeKey='glassbeatSanctuaryBetrayalCompleteV1';
  let generation=0,pending=null,overlay=null,picture=null,departing=false;
  const wallOpen=new Audio('sounds/wallopen.mp3');wallOpen.preload='auto';wallOpen.volume=1;
  function completed(){return root.localStorage?.getItem(completeKey)==='complete';}
  function cancel(){generation++;if(pending){cancelAnimationFrame(pending.frame);pending.resolve(false);pending=null;}wallOpen.pause();wallOpen.currentTime=0;if(!departing){overlay?.remove();overlay=picture=null;}}
  function animate(duration,update,current){return new Promise(resolve=>{
    const start=performance.now();const step=now=>{if(current!==generation){pending=null;resolve(false);return;}const t=Math.min(1,Math.max(0,(now-start)/duration));update(t);if(t===1){pending=null;resolve(true);}else pending={frame:requestAnimationFrame(step),resolve};};pending={frame:requestAnimationFrame(step),resolve};
  });}
  async function run({fadeMusic=()=>{}}={}){
    departing=false;cancel();const current=generation;
    overlay=document.createElement('div');overlay.className='betrayal-ending';overlay.style.opacity='0';
    picture=document.createElement('img');picture.src='images/events/betrayal.png';picture.alt='';picture.style.opacity='0';overlay.append(picture);document.body.append(overlay);
    const wait=ms=>animate(ms,()=>{},current);
    const say=async(speaker,text)=>{if(current!==generation)return false;const done=speaker===null?await root.SanctuaryRoomDialogue.saySystem('教団員',['「'+text+'」'],{voice:true}):await root.SanctuaryRoomDialogue.say(speaker,['「'+text+'」'],speaker===2?{icon:'images/partners/isabel_betrayal.png'}:{});return done&&current===generation;};
    if(!await animate(900,t=>{overlay.style.opacity=String(t);},current))return false;
    wallOpen.currentTime=0;wallOpen.play().catch(error=>console.warn('Shutter opening sound:',error));
    if(!await wait(3000))return false;
    for(const [speaker,text]of [
      [null,'抵抗せず、両手を前に出しなさい。'],[0,'やめてよ！'],[1,'ブレイカ、抵抗しないほうがいいよ。'],
      [null,'君たちは、明日の祝祭が終わるまで監禁する。'],[null,'こちらに来い。'],
      [0,'イザベルは？'],[0,'イザベルはどうするの？'],[2,'私は、明日の祝祭に出るわ。'],
      [0,'じゃあ、明日の祝祭が終わったら、また会えるの？'],[2,'……。'],
      [0,'私たち、これからも一緒に旅をするんじゃなかったの？'],
      [0,'カノンが戻ったら、四人でいろんなところに行こうって話したじゃん！'],
      [0,'……あれも、ぜんぶ……全部嘘だったの？'],[2,'……。'],
    ])if(!await say(speaker,text))return false;
    if(!await wait(3000))return false;
    for(const [speaker,text]of [[null,'さあ、行きますよ。'],[0,'待って！　まだ話が！'],[1,'ブレイカ。'],[0,'だって、イザベルが……。'],[1,'もういいよ。'],[0,'でも……。'],[1,'もう、いいから。']])if(!await say(speaker,text))return false;
    root.SanctuaryRoomDialogue.close();
    if(!await animate(1800,t=>{fadeMusic(1-t);picture.style.opacity=String(t);},current))return false;
    if(!await wait(2500)||!await say(0,'どうして……。')||!await wait(3000))return false;
    if(!await animate(1300,t=>{picture.style.opacity=String(1-t);},current))return false;
    root.localStorage?.setItem(completeKey,'complete');departing=true;root.location.href='select.html?song=song54';return true;
  }
  root.SanctuaryBetrayalEnding={run,cancel,narrate(text){return root.SanctuaryRoomDialogue.saySystem('',[text],{narration:true});},get complete(){return completed();},reset(){departing=false;root.localStorage?.removeItem(completeKey);cancel();}};
})(globalThis);
