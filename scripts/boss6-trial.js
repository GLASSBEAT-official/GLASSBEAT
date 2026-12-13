(function(root){
  const storageKey='glassbeatBoss6TrialV1';
  const songs=['song52','song5','song54','boss6'];
  const background='assets/bg/boss6unlock.png';
  let presenting=false,transitioning=false,failed=false,whoosh=null;
  function chartIndex(charts,choice,stage){
    const wanted=choice===0?'basic':choice===1?'expert':stage===0?'fracture':'eclipse';
    return charts.findIndex(chart=>String(chart.displayDifficulty||chart.difficulty).toLowerCase()===wanted);
  }
  function read(){
    try{
      const state=JSON.parse(root.sessionStorage.getItem(storageKey)||'null')||JSON.parse(root.localStorage.getItem('rhythmGame')||'{}').boss6TrialCheckpoint;
      if(!state||![0,1,2].includes(state.choice)||!Number.isInteger(state.stage)||state.stage<0||state.stage>3||!Number.isFinite(state.life)||state.life<=0||state.life>2500)return null;
      return state;
    }catch{return null;}
  }
  function save(state){
    root.sessionStorage.setItem(storageKey,JSON.stringify(state));
    if(!state.debugReplay&&!state.storyReplay){const settings=JSON.parse(root.localStorage.getItem('rhythmGame')||'{}');if(maxUnlocked(settings)<state.choice){settings.boss6TrialCheckpoint=state;root.localStorage.setItem('rhythmGame',JSON.stringify(settings));}}
  }
  function current(params,song,difficulty){
    if(params.get('boss6Trial')!=='1')return null;
    const state=read();
    return state&&state.stage===Number(params.get('trialStage'))&&songs[state.stage]===song&&state.choice===difficulty?state:null;
  }
  function slots(stage){
    return [0,1,2,3].map(index=>({index,current:index===stage,
      image:index===3?'songs/boss6/locked.png':index<=stage&&songs[index]?'songs/'+songs[index]+'/jacket.png':null,
      hidden:index>stage&&index!==3}));
  }
  async function url(state){
    const song=songs[state.stage];if(!song)return null;
    const response=await root.fetch('songs/'+song+'/info.json',{cache:'no-store'});
    if(!response.ok)throw Error('Trial chart metadata unavailable');
    const index=chartIndex((await response.json()).charts||[],state.choice,state.stage);
    if(index<0)throw Error('Trial chart unavailable');
    const settings=JSON.parse(root.localStorage.getItem('rhythmGame')||'{}');
    const offset=root.UserOffset?root.UserOffset.get(settings,song):Number(settings.userOffsets?.[song])||0;
    const destination='game.html?song='+song+'&difficulty='+index+'&userOffset='+offset+'&boss6Trial=1&trialStage='+state.stage+(state.stage===2?'&f13Intro=1':'');
    root.ChartAccess?.issue(destination);return destination;
  }
  function chooseRetry(state){
    return new Promise(resolve=>{
      const overlay=root.document.createElement('div');overlay.className='boss6-trial-retry-choice';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','試練の再挑戦方法');
      const panel=root.document.createElement('div'),life=root.document.createElement('span');panel.className='trial-retry-options';life.className='trial-retry-life';
      const lifeLabel=root.document.createElement('span'),bar=root.document.createElement('span'),fill=root.document.createElement('span');lifeLabel.textContent='LIFE';lifeLabel.className='trial-retry-life-label';bar.className='trial-retry-life-bar';fill.className='trial-retry-life-fill';bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','再開時のライフ');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','2500');bar.setAttribute('aria-valuenow',String(state.life));fill.style.width=(Math.max(0,Math.min(2500,state.life))/2500*100)+'%';bar.appendChild(fill);life.appendChild(lifeLabel);life.appendChild(bar);overlay.appendChild(life);
      let settled=false;const buttons=[];
      const finish=value=>{if(settled)return;settled=true;root.document.removeEventListener('keydown',keyboard);overlay.remove();resolve(value);};
      const keyboard=event=>{
        if(event.key==='Escape')event.preventDefault();
        if(event.key==='Tab'){event.preventDefault();const index=buttons.indexOf(root.document.activeElement);buttons[(index+(event.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus?.();}
      };
      for(const [value,label,description] of [
        ['resume','CONTINUE','中断した楽曲から、開始時のライフを引き継いで再開'],
        ['restart','RESTART','ライフを全回復し、第一の楽曲から開始']
      ]){
        const button=root.document.createElement('button');button.type='button';button.setAttribute('data-retry-choice',value);
        const name=root.document.createElement('strong'),hint=root.document.createElement('span');name.className='trial-retry-name';hint.className='trial-retry-description';name.textContent=label;hint.textContent=description;hint.id='trialRetryDescription-'+value;button.setAttribute('aria-describedby',hint.id);button.appendChild(name);button.addEventListener('click',()=>finish(value));const option=root.document.createElement('div');option.className='trial-retry-option';option.appendChild(button);option.appendChild(hint);panel.appendChild(option);buttons.push(button);
      }
      overlay.appendChild(panel);root.document.body.appendChild(overlay);root.document.addEventListener('keydown',keyboard);
      root.requestAnimationFrame(()=>root.requestAnimationFrame(()=>{if(!settled){overlay.classList.add('visible');buttons[0]?.focus?.();}}));
    });
  }
  async function launch(choice){
    if(transitioning)return;
    transitioning=true;
    try{
      const selected=Math.max(0,Math.min(2,Number(choice)||0));
      const settings=JSON.parse(root.localStorage.getItem('rhythmGame')||'{}');
      const retry=settings.boss6TrialRetry?.[selected]||settings.boss6TrialF13Retry?.[selected];
      const checkpoint=settings.boss6TrialCheckpoint||read();
      const valid=state=>state&&!state.debugReplay&&state.choice===selected&&Number.isInteger(state.stage)&&state.stage>=1&&state.stage<=3&&Number.isFinite(state.life)&&state.life>0&&state.life<=2500;
      const candidate=valid(retry)?retry:valid(checkpoint)&&maxUnlocked(settings)<selected?checkpoint:null;
      const choiceMode=candidate?await chooseRetry(candidate):'restart';
      if(choiceMode===null){transitioning=false;return;}
      const state=choiceMode==='resume'?{...candidate}:{choice:selected,stage:0,life:2500};
      if(choiceMode==='restart'){
        if(settings.boss6TrialRetry)delete settings.boss6TrialRetry[selected];
        if(settings.boss6TrialF13Retry)delete settings.boss6TrialF13Retry[selected];
        delete settings.boss6TrialCheckpoint;root.sessionStorage.removeItem(storageKey);
        root.localStorage.setItem('rhythmGame',JSON.stringify(settings));
      }
      const destination=state.stage===2&&state.afterF13&&!state.story12Read?'story.html?episode=chapter6_episode12&source=boss6Trial':await url(state)+(state.stage===2&&state.story12Read?"&boss6PreviewResume=1":"");
      save(state);
      await startTransition();
      root.location.href=destination;
    }catch(error){transitioning=false;throw error;}
  }
  const wait=ms=>new Promise(resolve=>root.setTimeout(resolve,ms));
  async function startTransition(jacketSrc='songs/boss6/locked.png'){
    const se=new root.Audio('sounds/startsound.mp3');se.volume=.8;se.play().catch(()=>{});
    if(typeof root.Image==='function'){
      const image=new root.Image();image.src=jacketSrc;
      try{await image.decode();}catch(error){console.warn('Trial transition jacket:',error);}
    }
    let jacket=root.document.getElementById('jacketOverlay');
    const temporary=!jacket;
    if(!jacket){jacket=root.document.createElement('div');jacket.className='boss6-trial-jacket';root.document.body.appendChild(jacket);}
    const black=root.document.getElementById('blackOverlay');
    jacket.style.backgroundImage="url('"+jacketSrc+"')";
    jacket.classList.add('active');black?.classList.add('dark');
    await new Promise(resolve=>root.requestAnimationFrame(()=>root.requestAnimationFrame(()=>{jacket.classList.add('expand');resolve();})));
    await wait(700);
    if(temporary)jacket.remove();
  }
  function playEclipseRevealSound(){const sound=new root.Audio('sounds/noesisintro.mp3');sound.volume=.8;sound.play().catch(()=>{});}
  async function revealLiveEclipse(state,options){
    const label=options.target,parent=label.parentNode,body=root.document.body;
    const origin=label.getBoundingClientRect(),font=root.getComputedStyle(label);
    const placeholder=root.document.createElement('span');
    placeholder.className='boss6-eclipse-placeholder';
    placeholder.textContent='ECLIPSE Lv.'+(options.level||'?');
    placeholder.style.font=font.font;placeholder.style.letterSpacing=font.letterSpacing;
    parent.insertBefore(placeholder,label);
    const savedStyle=label.getAttribute('style'),savedClass=label.className;
    body.classList.add('boss6TrialRevealing');
    label.classList.remove('trial-eclipse-noise');
    label.classList.add('boss6-eclipse-live');
    label.innerHTML='<span class="boss6-eclipse-unknown">??? Lv.?</span><span class="boss6-eclipse-name">ECLIPSE</span> <span class="boss6-eclipse-level"></span><span class="boss6-secret-noise" aria-hidden="true"><i></i><i></i><i></i></span><span class="boss6-eclipse-sweep" aria-hidden="true"></span>';
    label.querySelector('.boss6-eclipse-level').textContent='Lv.'+(options.level||'?');
    Object.assign(label.style,{position:'fixed',left:(origin.left+origin.width/2)+'px',top:(origin.top+origin.height/2)+'px',right:'auto',bottom:'auto',margin:'0',width:'max-content',height:'auto',fontFamily:font.fontFamily,fontSize:font.fontSize,fontWeight:font.fontWeight,fontStyle:font.fontStyle,letterSpacing:font.letterSpacing,lineHeight:font.lineHeight,textAlign:'center',transform:'translate(-50%,-50%) scale(1)',transition:'none',zIndex:'20002',background:'none',webkitTextFillColor:'initial',color:'#eedbff'});
    body.appendChild(label);
    try{
      await new Promise(resolve=>root.requestAnimationFrame(()=>root.requestAnimationFrame(resolve)));
      await wait(180);
      label.style.transition='left 1.1s cubic-bezier(.22,.61,.36,1),top 1.1s cubic-bezier(.22,.61,.36,1),transform 1.1s cubic-bezier(.22,.61,.36,1)';
      label.classList.add('travelling');
      label.style.left='50%';label.style.top='50%';
      const centralSize=Math.min(64,Math.max(30,(root.innerWidth||1280)*.045));
      label.style.transform='translate(-50%,-50%) scale('+(centralSize/(parseFloat(font.fontSize)||18))+')';
      await wait(1100);label.classList.remove('travelling');await wait(450);
      playEclipseRevealSound();label.classList.add('opened');await wait(1200);
      label.classList.add('level-visible');await wait(750);
      label.classList.add('illuminated');await wait(1200);
      state.eclipseRevealed=true;save(state);
      const destination=placeholder.getBoundingClientRect();
      label.style.transition='left .85s cubic-bezier(.22,.61,.36,1),top .85s cubic-bezier(.22,.61,.36,1),transform .85s cubic-bezier(.22,.61,.36,1)';
      label.style.left=(destination.left+destination.width/2)+'px';label.style.top=(destination.top+destination.height/2)+'px';
      label.style.transform='translate(-50%,-50%) scale(1)';
      await wait(850);
    }finally{
      // Keep the same label and revealed text nodes when restoring HUD layout.
      parent.insertBefore(label,placeholder);placeholder.remove();
      label.className=savedClass;label.classList.remove('trial-eclipse-noise');label.classList.add('boss6-eclipse-disclosed');
      if(savedStyle===null)label.removeAttribute('style');else label.setAttribute('style',savedStyle);
      body.classList.remove('boss6TrialRevealing');
      options.onReveal?.(true);
    }
  }
  async function revealEclipse(overlay,state,options){
    if(options.target?.parentNode?.insertBefore&&root.getComputedStyle){
      return revealLiveEclipse(state,options);
    }
    const body=root.document.body;
    body.classList.add('boss6TrialRevealing');
    const heading=root.document.createElement('div');heading.className='boss6-eclipse-reveal';
    heading.setAttribute('aria-label','ECLIPSE');
    const typography=options.target&&root.getComputedStyle?.(options.target);
    if(typography){
      heading.style.fontFamily=typography.fontFamily;
      heading.style.fontWeight=typography.fontWeight;
      heading.style.fontStyle=typography.fontStyle;
      heading.style.letterSpacing=typography.letterSpacing;
    }
    heading.innerHTML='<span class="boss6-eclipse-unknown">??? Lv.?</span><span class="boss6-eclipse-name">ECLIPSE</span> <span class="boss6-eclipse-level">Lv.?</span><span class="boss6-secret-noise" aria-hidden="true"><i></i><i></i><i></i></span><span class="boss6-eclipse-sweep" aria-hidden="true"></span>';
    const level=heading.querySelector?.(".boss6-eclipse-level");
    if(level)level.textContent="Lv."+(options.level || "?");
    overlay.appendChild(heading);
    const origin=options.target?.getBoundingClientRect?.();
    if(origin&&origin.width&&origin.height){
      const x=origin.left+origin.width/2-(root.innerWidth||1280)/2;
      const y=origin.top+origin.height/2-(root.innerHeight||720)/2;
      const centralSize=parseFloat(root.getComputedStyle?.(heading)?.fontSize)||64;
      const scale=Math.min(1,Math.max(.1,(parseFloat(typography?.fontSize)||18)/centralSize));
      heading.style.transition='none';
      heading.style.transform='translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px)) scale('+scale+')';
    }
    heading.classList.add('visible');
    await new Promise(resolve=>root.requestAnimationFrame(()=>root.requestAnimationFrame(resolve)));
    await wait(180);
    heading.style.transition='';heading.classList.add('travelling');
    heading.style.transform='translate(-50%,-50%) scale(1)';
    await wait(1100);heading.classList.remove('travelling');
    await wait(450);playEclipseRevealSound();heading.classList.add('opened');await wait(1200);
    heading.classList.add('level-visible');await wait(750);
    heading.classList.add('illuminated');await wait(1200);
    state.eclipseRevealed=true;save(state);options.onReveal?.();
    const target=options.target?.getBoundingClientRect?.();
    if(target&&target.width&&target.height){
      const x=target.left+target.width/2-(root.innerWidth||1280)/2;
      const y=target.top+target.height/2-(root.innerHeight||720)/2;
      const scale=Math.min(1,Math.max(.2,target.height/(heading.offsetHeight||64)));
      heading.style.transform='translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px)) scale('+scale+')';
    }
    heading.classList.add('returning');await wait(850);
    body.classList.remove('boss6TrialRevealing');
  }
  async function showBoundaryDetected(overlay,volume,beyond=false){
    overlay.classList.add('boundary-detected');
    const screen=root.document.createElement('div');screen.className='boss6-boundary-detected';
    const symbol=root.document.createElementNS('http://www.w3.org/2000/svg','svg');
    symbol.setAttribute('viewBox','0 0 1200 180');symbol.setAttribute('aria-hidden','true');
    symbol.innerHTML='<g class="boundary-detected-symbol" fill="currentColor"><path d="M544 100C544 26 656 26 656 100C645 40 555 40 544 100Z"/><circle cx="600" cy="91" r="8"/></g>'+
      '<path class="boundary-detected-line left" fill="currentColor" d="M535 81C529 89 513 90 470 90H20L470 92C513 92 529 93 535 102C531 94 531 89 535 81Z"/>'+
      '<path class="boundary-detected-line right" fill="currentColor" d="M665 81C671 89 687 90 730 90H1180L730 92C687 92 671 93 665 102C669 94 669 89 665 81Z"/>';
    if(beyond){
      screen.classList.add('beyond-boundary');
      symbol.innerHTML=symbol.innerHTML.replace('M544 100C544 26 656 26 656 100C645 40 555 40 544 100Z','M544 91Q600 27 656 91Q600 45 544 91Z');
      symbol.innerHTML+='<path class="boundary-eye-lower" fill="currentColor" d="M544 91Q600 155 656 91Q600 137 544 91Z"/><ellipse class="boundary-eye-pupil" cx="600" cy="91" rx="3.5" ry="11" fill="#000"/>';
    }
    const text=root.document.createElement('div');text.className='boundary-detected-title';text.textContent=beyond?'BEYOND THE BOUNDARY':'BOUNDARY DETECTED';
    screen.appendChild(symbol);screen.appendChild(text);overlay.appendChild(screen);
    await new Promise(resolve=>root.requestAnimationFrame(()=>root.requestAnimationFrame(resolve)));
    screen.classList.add('present');
    const boon=new root.Audio('sounds/boon.mp3');boon.volume=Math.max(0,Math.min(1,volume));boon.play().catch(()=>{});
    await wait(beyond?3900:2900);
    screen.classList.add('leaving');await wait(500);screen.remove();
  }

  async function entry(state,volume=.7){
    if(![0,3].includes(state.stage)||presenting)return false;
    presenting=true;
    const overlay=root.document.createElement('div');overlay.className='boss6-trial-intro';
    overlay.setAttribute('role','status');overlay.setAttribute('aria-label',state.stage===3?'BEYOND THE BOUNDARY':'BOUNDARY DETECTED');
    root.document.body.appendChild(overlay);
    const eat=event=>{event.preventDefault();event.stopImmediatePropagation();};
    const inputs=['keydown','keyup','pointerdown','pointerup','click'];
    for(const type of inputs)root.document.addEventListener(type,eat,true);
    try{
      await showBoundaryDetected(overlay,volume,state.stage===3);
      overlay.classList.remove('boundary-detected');await wait(650);
      return true;
    }finally{
      overlay.remove();presenting=false;
      for(const type of inputs)root.document.removeEventListener(type,eat,true);
    }
  }

  async function intro(state,volume,options={}){
    if(state.stage===3)return true;
    if(presenting)return false;
    presenting=true;
    const overlay=root.document.createElement('div');overlay.className='boss6-trial-intro';
    overlay.setAttribute('role','status');overlay.setAttribute('aria-label','TRIAL '+(state.stage+1));
    const strip=root.document.createElement('div');strip.className='boss6-trial-strip';
    const frame=root.document.createElementNS('http://www.w3.org/2000/svg','svg');
    frame.classList.add('boss6-trial-frame');frame.setAttribute('viewBox','0 0 1000 240');frame.setAttribute('preserveAspectRatio','none');frame.setAttribute('aria-hidden','true');
    frame.innerHTML='<polygon points="45,1 955,1 999,120 955,239 45,239 1,120" fill="none" stroke="#b698cb" stroke-width="1.2" vector-effect="non-scaling-stroke"/>';
    strip.appendChild(frame);
    for(const slot of slots(state.stage)){
      const entry=root.document.createElement('div');entry.className='boss6-trial-entry';
      const threshold=slot.current&&state.stage===2&&state.choice===2&&!state.eclipseRevealed;
      const node=root.document.createElement('div');node.className='boss6-trial-slot'+(slot.current?' current':'')+(slot.hidden?' unreached':'')+(threshold?' eclipse-threshold':'');
      if(slot.image){const image=root.document.createElement('img');image.src=slot.image;image.alt='';node.appendChild(image);}
      entry.appendChild(node);
      const numeral=root.document.createElement('span');numeral.className='boss6-trial-numeral';numeral.textContent=['Ⅰ','Ⅱ','Ⅲ','X'][slot.index];entry.appendChild(numeral);
      strip.appendChild(entry);
      if(slot.index<3){const arrow=root.document.createElement('span');arrow.className='boss6-trial-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='▷';strip.appendChild(arrow);}
    }
    overlay.appendChild(strip);root.document.body.appendChild(overlay);
    const eat=event=>{event.preventDefault();event.stopImmediatePropagation();};
    for(const type of ['keydown','keyup','pointerdown','pointerup','click'])root.document.addEventListener(type,eat,true);
    try{
      // Decode visible jackets before starting the strip fade. Never load unreached jackets.
      await Promise.all(Array.from(overlay.querySelectorAll('img'),image=>image.decode?.().catch(()=>{})));
      await new Promise(resolve=>root.requestAnimationFrame(()=>root.requestAnimationFrame(resolve)));
      whoosh=new root.Audio('sounds/whoosh.mp3');whoosh.volume=Math.max(0,Math.min(1,volume));whoosh.play().catch(()=>{});
      overlay.classList.add('visible');overlay.classList.remove('boundary-detected');strip.style.opacity='';await wait(650);await wait(1700);
      if(state.stage===2&&state.choice===2&&!state.eclipseRevealed){
        strip.classList.add('leaving');await wait(350);strip.remove();
        await revealEclipse(overlay,state,options);
      }
      overlay.classList.remove('visible');await wait(650);return true;
    }finally{
      overlay.remove();presenting=false;
      root.document.body.classList.remove('boss6TrialRevealing');
      for(const type of ['keydown','keyup','pointerdown','pointerup','click'])root.document.removeEventListener(type,eat,true);
    }
  }
  function failure(){
    if(failed)return;failed=true;
    const retry=read();
    if(retry?.stage>=1&&retry.stage<=2&&!retry.debugReplay){
      const settings=JSON.parse(root.localStorage.getItem('rhythmGame')||'{}');
      settings.boss6TrialRetry={...settings.boss6TrialRetry,[retry.choice]:retry};
      if(retry.stage===2)settings.boss6TrialF13Retry={...settings.boss6TrialF13Retry,[retry.choice]:retry};
      root.localStorage.setItem('rhythmGame',JSON.stringify(settings));
    }
    const settings=JSON.parse(root.localStorage.getItem('rhythmGame')||'{}');delete settings.boss6TrialCheckpoint;root.localStorage.setItem('rhythmGame',JSON.stringify(settings));
    root.sessionStorage.removeItem(storageKey);
    root.document.getElementById('unlockFailShutter')?.classList.add('close');
    const text=root.document.getElementById('unlockFailedText');
    if(text){text.textContent='UNLOCK FAILED';text.style.opacity='1';}
    root.setTimeout(()=>{root.location.href='select.html?song=boss6';},2200);
  }
  function intermission(stage){
    const overlay=root.document.createElement('div');overlay.className='boss6-trial-intermission';
    const text=root.document.createElement('h2');text.textContent='TRIAL 0'+stage+' COMPLETE';overlay.appendChild(text);
    const back=root.document.createElement('button');back.type='button';back.className='boss6-trial-start';back.textContent='SELECT';
    back.addEventListener('click',()=>{root.location.href='select.html?song=boss6';});overlay.appendChild(back);
    root.document.body.appendChild(overlay);
  }
  function isEclipse(chart){return String(chart?.displayDifficulty||chart?.difficulty||'').trim().toLowerCase()==='eclipse';}
  function replayStory(choice){
    save({choice:Math.max(0,Math.min(2,Number(choice)||0)),stage:2,life:2500,debugReplay:true,story12Read:false});
    return story(2500);
  }
  function maxUnlocked(settings){
    if(root.DeveloperUnlock?.enabled(settings))return 2;
    let maximum=Number.isInteger(settings.boss6MaxUnlockedDifficulty)?Math.max(-1,Math.min(2,settings.boss6MaxUnlockedDifficulty)):-1;
    for(let i=0;i<3;i++)if(settings.boss6TrialCompletedChoices?.[i]===true||settings.boss6?.[i]?.cleared===true)maximum=Math.max(maximum,i);
    if(!Number.isInteger(settings.boss6MaxUnlockedDifficulty)&&settings.boss6EventCompleted)maximum=Math.max(maximum,settings.boss6EclipseUnlocked?2:0);
    return maximum;
  }
  function eclipseNameKnown(settings){return maxUnlocked(settings)>=2;}
  function difficultyName(chart,settings,short=false){
    if(isEclipse(chart))return eclipseNameKnown(settings)?(short?'EC':'ECLIPSE'):(short?'??':'???');
    const name=String(chart?.displayDifficulty||chart?.difficulty||'BASIC').toUpperCase();return short?({BASIC:'BA',EXPERT:'EX',FRACTURE:'FR'}[name]||'--'):name;
  }
  function conditionMet(condition,settings){
    if(!condition)return true;
    if(Array.isArray(condition))return condition.every(c=>conditionMet(c,settings));
    if(condition.type==='storyRead')return settings.storyRead?.[condition.storyId]===true;
    if(condition.type==='flag')return settings.storyFlags?.[condition.key]===true||settings[condition.key]===true;
    if(condition.type==='songCleared')return Object.entries(settings[condition.song]||{}).some(([index,record])=>(condition.difficulty===undefined||String(condition.difficulty)===index)&&record?.cleared===true);
    if(condition.type==='mapPieceCleared')return settings.mapProgress?.[condition.mapId]?.clearedPieces?.includes(condition.pieceId)===true;
    return false;
  }
  function chartLocked(song,chart,index,settings,songInfo=null){
    if(root.DeveloperUnlock?.enabled(settings))return false;
    if(song==='boss6')return Number(index)>maxUnlocked(settings);
    if(!isEclipse(chart))return false;
    if(song==='song54')return maxUnlocked(settings)<2;
    return settings.boss6EventCompleted!==true||!conditionMet(chart.unlock,settings)||!conditionMet(songInfo?.unlock,settings);
  }
  function complete(){
    const state=read();if(!state||state.stage!==3)return false;
    if(state.storyReplay)return true;
    const settings=JSON.parse(root.localStorage.getItem('rhythmGame')||'{}');
    const firstCompletion=settings.boss6EventCompleted!==true,knownBefore=eclipseNameKnown(settings);
    settings.boss6TrialCompletedChoices={...settings.boss6TrialCompletedChoices,[state.choice]:true};
    settings.boss6MaxUnlockedDifficulty=Math.max(maxUnlocked(settings),state.choice);
    settings.boss6EventCompleted=true;
    if(firstCompletion||(!knownBefore&&eclipseNameKnown(settings)))settings.boss6EclipseNoticePending=eclipseNameKnown(settings)?'ECLIPSE UNLOCKED':'??? LEVEL UNLOCKED';
    for(const key of ['boss6Unlocked','song54Unlocked','boss6EclipseUnlocked','song54EclipseUnlocked','song5EclipseUnlocked'])settings[key]=true;
    settings.boss6EclipseUnlocked=settings.boss6MaxUnlockedDifficulty>=2;
    settings.song54EclipseUnlocked=settings.boss6MaxUnlockedDifficulty>=2;
    delete settings.boss6TrialF13Retry;delete settings.boss6TrialRetry;delete settings.boss6TrialCheckpoint;
    root.localStorage.setItem('rhythmGame',JSON.stringify(settings));
    return true;
  }
  function story(life){
    const state=read();if(!state||state.stage!==2||life<=0)return false;
    const settings=JSON.parse(root.localStorage.getItem('rhythmGame')||'{}');
    if(settings.boss6TrialRetry)delete settings.boss6TrialRetry[state.choice];
    if(settings.boss6TrialF13Retry)delete settings.boss6TrialF13Retry[state.choice];
    root.localStorage.setItem('rhythmGame',JSON.stringify(settings));
    save({...state,life:Math.min(2500,life),afterF13:true,story12Read:false});
    root.location.href='story.html?episode=chapter6_episode12&source=boss6Trial';return true;
  }
  async function replayPreview(){
    if(transitioning)return false;transitioning=true;
    try{
      const settings=JSON.parse(root.localStorage.getItem('rhythmGame')||'{}'),choice=maxUnlocked(settings);
      if(choice<0){transitioning=false;root.location.href='select.html?song=boss6';return false;}
      const state={choice,stage:2,life:2500,afterF13:true,story12Read:true,storyReplay:true};
      const destination=await url(state);save(state);
      root.location.href=destination+'&boss6PreviewResume=1';return true;
    }catch(error){transitioning=false;throw error;}
  }
  async function resumePreview(){
    const state=read();if(!state||![2,3].includes(state.stage)){root.location.href='select.html?song=boss6';return false;}
    if(state.stage===3){root.location.href=await url(state);return true;}
    const next={...state,story12Read:true};const destination=await url(next);save(next);
    root.location.href=destination+'&boss6PreviewResume=1';return true;
  }
  async function enterFinal(life){
    if(transitioning)return;transitioning=true;
    const state=read();
    if(!state||state.stage!==2||life<=0){transitioning=false;return false;}
    const next={...state,stage:3,life:Math.max(1,Math.min(2500,life))};
    try{const destination=await url(next);save(next);root.location.href=destination;return true;}
    catch(error){transitioning=false;throw error;}
  }
  async function advance(life){
    if(transitioning)return;transitioning=true;
    const state=read();if(!state||(life<=0&&state.stage!==3)){failure();return;}
    if(state.stage===1||state.stage===2){
      const settings=JSON.parse(root.localStorage.getItem('rhythmGame')||'{}');
      if(settings.boss6TrialF13Retry)delete settings.boss6TrialF13Retry[state.choice];
      if(settings.boss6TrialRetry)delete settings.boss6TrialRetry[state.choice];
      root.localStorage.setItem('rhythmGame',JSON.stringify(settings));
    }
    state.life=Math.max(state.stage===3?0:1,Math.min(2500,life));state.stage++;save(state);
    await startTransition(songs[state.stage]?'songs/'+songs[state.stage]+'/jacket.png':'songs/boss6/locked.png');
    if(!songs[state.stage]){intermission(state.stage);return;}
    try{root.location.href=await url(state);}
    catch(error){console.warn(error);intermission(state.stage);}
  }
  const api={chartIndex,slots,current,launch,entry,intro,failure,isEclipse,maxUnlocked,eclipseNameKnown,difficultyName,conditionMet,chartLocked,complete,replayStory,story,resumePreview,replayPreview,enterFinal,advance,background,get presenting(){return presenting;}};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Boss6Trial=api;
})(globalThis);
