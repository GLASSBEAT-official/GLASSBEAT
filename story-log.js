/* Reusable story script format (square brackets keep their usual page boundaries):
 * {image:images/story/6-9.png}
 * {log:start}
 * [{speaker:narration}Scene description.
 *  {speaker:breaka}Dialogue.
 *  {speaker:lyra}Reply.]
 * {bgm:stop:1500}{wait:500}{bgm:play:sounds/4-11.mp3:0.45}
 * {log:end}
 * [Normal story page.]
 * Speakers: breaka / lyra / isabel (or 0 / 1 / 2), narration for prose.
 * Other speaker names are shown without a portrait. All log pages retain the last image.
 */
(function(root){
  let generation=0,active=false;
  const characters={breaka:0,lyra:1,isabel:2,'ブレイカ':0,'リラ':1,'イザベル':2,'0':0,'1':1,'2':2};
  function compile(tokens){
    let enabled=false,image='';const result=[];
    for(const token of tokens){
      if(token.type==='command'){
        if(token.command==='log:start'){enabled=true;continue;}
        if(token.command==='log:end'){enabled=false;continue;}
        if(token.command.startsWith('image:'))image=token.command.slice(6).trim();
      }
      if(!enabled||token.type!=='text'){result.push(token);continue;}
      let entries=[],speaker='narration',last=0;
      const append=text=>{if(text.trim())entries.push({speaker,text:text.trim()});};
      const flush=()=>{if(entries.length)result.push({type:'log',entries,image});entries=[];};
      for(const match of token.text.matchAll(/\{(speaker|image|bgm|wait):([^}]+)\}/g)){
        append(token.text.slice(last,match.index));
        if(match[1]==='speaker')speaker=match[2].trim();
        else{flush();if(match[1]==='image')image=match[2].trim();result.push({type:'command',command:match[1]+':'+match[2].trim()});}
        last=match.index+match[0].length;
      }
      append(token.text.slice(last));flush();
    }
    return result;
  }
  function cancel(){
    generation++;
    active=false;root.SanctuaryRoomDialogue.close();
    document.body.classList.remove('story-log-active');
    document.getElementById('storyLogBackdrop').classList.remove('visible');
  }
  async function play(step,{keepBackdrop=false}={}){
    if(active)cancel();const current=++generation;active=true;
    const skip=document.getElementById('storyLogSkipButton');if(skip)skip.disabled=document.getElementById('readingSkipButton')?.disabled===true;
    const backdrop=document.getElementById('storyLogBackdrop');
    backdrop.style.backgroundImage=step.image?'url('+JSON.stringify(step.image)+')':'none';
    document.body.classList.add('story-log-active');
    backdrop.classList.add('visible');
    for(const entry of step.entries){
      const index=characters[entry.speaker];
      const narration=['narration','ナレーション','地の文'].includes(entry.speaker);
      if(index!==undefined)await root.SanctuaryRoomDialogue.say(index,[entry.text]);
      else await root.SanctuaryRoomDialogue.saySystem(narration?'':entry.speaker,[entry.text],narration?{narration:true}:{voice:true});
      if(current!==generation)return false;
    }
    const illustration=document.getElementById('storyIntroImage');
    illustration?.classList.remove('visible');
    illustration?.classList.add('hidden');
    if(!keepBackdrop)backdrop.classList.remove('visible');
    await new Promise(resolve=>setTimeout(resolve,window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:300));
    if(current!==generation)return false;
    active=false;document.body.classList.remove('story-log-active');return true;
  }
  root.StoryLog={compile,play,cancel,get active(){return active;}};
})(globalThis);
