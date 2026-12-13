(function(root){
  const view=document.getElementById('securityView'),canvas=document.getElementById('securityScene'),guide=document.getElementById('securityGuide'),ctx=canvas.getContext('2d');
  const lanes=document.getElementById('securityTimingLanes'),status=document.getElementById('securityTimingStatus');
  const panel=document.getElementById('securityControl'),modeButton=document.getElementById('securityInspection'),hint=document.getElementById('securityHint');
  const camera={x:-760,z:0,y:170,veil:0,pitch:0,yaw:Math.PI/2},faces=[],keys=new Set();
  const keyButton=document.getElementById('securityKeys'),authBack=document.getElementById('securityAuthBack');
  let lockActive=false,lockPose=null,lockInput='',lockMessage='',lockFailure=null;
  const lockButtons=Array.from({length:12},(_,i)=>({label:['1','2','3','4','5','6','7','8','9','消去','0','認証'][i],z:-203+i%3*24,y:197-Math.floor(i/3)*21}));
  const saveKey='glassbeatSanctuarySecurityV1';
  let state={intro:false,inspection:false},active=false,talking=false,travelling=false,token=0,geometry=null,frame=null,last=0,pointer=null,cameraTween=null,gameState=null,gamePose=null,dirty=false,orderCache=null,orderPosition='',projectionCache=null;
  let consoleEffect=null;
  const betrayalKey='glassbeatSanctuaryBetrayalV1';
  const wallSound=typeof Audio==='function'?new Audio('sounds/wall.mp3'):null;
  if(wallSound){wallSound.preload='auto';wallSound.volume=1;wallSound.preservesPitch=false;wallSound.webkitPreservesPitch=false;}
  const siren=typeof Audio==='function'?new Audio('sounds/siren.mp3'):null;
  if(siren){siren.preload='auto';siren.loop=true;siren.volume=.65;}
  const approachingSteps=typeof Audio==='function'?new Audio('sounds/walk.mp3'):null;
  if(approachingSteps){approachingSteps.preload='auto';approachingSteps.volume=1;}
  let stepsAudioContext=null,stepsGain=null;
  function prepareStepsAudio(){const AudioContext=root.AudioContext||root.webkitAudioContext;if(!approachingSteps||!AudioContext)return;try{if(!stepsAudioContext){stepsAudioContext=new AudioContext();const source=stepsAudioContext.createMediaElementSource(approachingSteps);stepsGain=stepsAudioContext.createGain();stepsGain.gain.value=3;source.connect(stepsGain);stepsGain.connect(stepsAudioContext.destination);}stepsAudioContext.resume().catch(()=>{});}catch(error){console.warn('Footstep amplification unavailable:',error);}}
  const betrayalMusic=typeof Audio==='function'?new Audio('sounds/betrayal.mp3'):null;
  if(betrayalMusic){betrayalMusic.preload='auto';betrayalMusic.loop=true;betrayalMusic.volume=.7;}
  let sirenFadeStart=null,sirenFadeInStart=null,sirenDialogueWait=null,stepsArrivalWait=null;
  function startSiren(fadeIn=false){sirenFadeStart=null;sirenFadeInStart=fadeIn?performance.now():null;consoleEmergency=true;dirty=true;if(siren){siren.volume=fadeIn?0:.65;siren.currentTime=0;siren.play().catch(()=>{});}}
  let betrayal={intro:false,closed:false},betrayalActive=false,sealStart=null,rearSealStart=null,rearSealLook=null,sealExploreUntil=null,isabelReplyAt=null,sirenDue=null,consoleEmergency=false,consoleInvestigationReady=false,consoleLockStart=null,consoleLocked=false,alarmActive=false,sealApproach=null,shutters=[0,0],shutterGeometry=null,shutterPose='',shakeX=0,shakeY=0,betrayalBgmHeld=false;
  function eligibleBetrayal(){try{if(root.SanctuaryBetrayalEnding?.complete)return false;const value=JSON.parse(root.localStorage?.getItem('glassbeatSanctuarySecretRecordsV1')||'{}');return value.read>=5&&value.returnDialogue===true;}catch{return false;}}
  function saveBetrayal(){root.localStorage?.setItem(betrayalKey,JSON.stringify(betrayal));}
  function restoreBetrayalBgm(){if(betrayalBgmHeld){betrayalBgmHeld=false;root.SanctuaryAudio?.setBgmDucked?.(false);root.SanctuaryAudio?.resume?.();}}
  async function betrayalIntro(current){
    if(!betrayalActive||betrayal.intro||betrayal.closed)return;
    talking=true;keys.clear();pointer=null;draw();
    try{for(const [speaker,text]of [[1,'警備装置も止まったままみたいだね。'],[2,'……先に行っているわね。'],[0,'ほんと？　わかった。']]){if(!active||current!==token||!await say(speaker,text)||!active||current!==token)return;}betrayal.intro=true;saveBetrayal();}
    finally{if(active&&current===token){talking=false;draw();}}
  }
  function beginSeal(){
    if(!betrayalActive||!betrayal.intro||betrayal.closed||sealStart!==null||sealApproach)return false;
    keys.clear();pointer=null;travelling=true;hint.textContent='';
    betrayal.checkpoint={x:camera.x,y:camera.y,z:camera.z,yaw:camera.yaw,pitch:camera.pitch};saveBetrayal();
    sealApproach={start:performance.now(),from:{...camera}};dirty=true;return true;
  }
  function dropShutters(now){
    betrayal.closed=true;betrayal.sealedPose={x:camera.x,y:camera.y,z:camera.z,yaw:camera.yaw,pitch:camera.pitch};saveBetrayal();
    sealStart=now;sirenDue=now+1460;betrayalBgmHeld=true;root.SanctuaryAudio?.setBgmDucked?.(true,1);
    if(wallSound){wallSound.playbackRate=1;wallSound.currentTime=0;wallSound.play().catch(()=>{});}
  }
  async function sealConversation(lines,current){
    for(const [speaker,text,options]of lines){if(!active||current!==token||!await say(speaker,text,options)||!active||current!==token)return false;}return true;
  }
  async function frontSealReaction(current){
    talking=true;draw();
    if(!await sealConversation([[0,'わっ！？'],[1,'ブレイカ、下がって！']],current))return;
    talking=false;rearSealStart=performance.now();const target=Math.atan2(500-camera.x,camera.z);rearSealLook={yaw:camera.yaw,pitch:camera.pitch,turn:Math.atan2(Math.sin(target-camera.yaw),Math.cos(target-camera.yaw))};
    if(wallSound){wallSound.playbackRate=.82;wallSound.currentTime=0;wallSound.play().catch(()=>{});}dirty=true;
  }
  async function rearSealReaction(current){
    talking=true;draw();
    if(!await sealConversation([[0,'えっ！？　後ろも！？'],[1,'まずい。閉じ込められたみたい。'],[0,'イザベル！？'],[0,'そっちは大丈夫！？']],current))return;
    talking=false;travelling=false;sealExploreUntil=performance.now()+5000;hint.textContent='ドラッグで見まわす';dirty=true;
  }
  async function callIsabel(current){
    talking=true;keys.clear();pointer=null;hint.textContent='';draw();
    try{if(await sealConversation([[1,'イザベル！　そっちに操作盤があるでしょう？',{minDisplayMs:1000}],[0,'お願い！　開けて！']],current))isabelReplyAt=performance.now()+1000;}
    finally{if(active&&current===token){if(isabelReplyAt===null)talking=false;dirty=true;}}
  }
  async function isabelApology(current){
    sirenFadeInStart=null;sirenFadeStart=performance.now();
    const portrait={icon:'images/partners/isabel_betrayal.png'};
    try{if(!await sealConversation([
      [2,'ごめんなさい。',{...portrait,minDisplayMs:500}],
      [0,'えっ？'],
      [2,'二人には、明日の祝祭が終わるまで、ここにいてもらうわ。',portrait],
      [0,'どういうこと？'],
      [1,'イザベル。あんたが隔壁を閉めたの？'],
      [2,'ええ。',portrait],
      [0,'えっ……なんで？'],
      [2,'明日の祝祭を、止めさせるわけにはいかないの。',portrait],
      [0,'何言ってるの？さっきの資料、一緒に読んだよね？'],
      [0,'明日、世界が止まっちゃうんだよ！？'],
      [2,'わかっているわ。',portrait],
      [0,'だったら、早くここを開けてよ！'],
      [2,'それはできないわ。',portrait],
    ],current))return;
      if(betrayalMusic){betrayalMusic.currentTime=0;betrayalMusic.play().catch(()=>{});}
      if(!await sealConversation([
        [1,'教団の計画に賛成してるってこと？'],
        [2,'いいえ。',portrait],
        [1,'じゃあ、どうして祝祭を止めちゃいけないの？'],
        [2,'あなたたちに話すことはできないわ。',portrait],
        [1,'……ねえ、イザベル。'],
        [1,'昨日、壁画を映していた装置が壊れたでしょう？　昨日は言い訳してたけどさ。'],
        [1,'あれも、あんたがやったの？'],
        [0,'ちょっと、リラ！'],
        [2,'……。',portrait],
        [1,'そういうことだったんだ。'],
        [0,'待ってよ！　まだイザベルは何も言ってないじゃん！'],
        [0,'違うよね？　イザベル。'],
        [2,'……。',portrait],
        [0,'ねえ、何か言ってよ。'],
      ],current))return;
      if(!await aimCamera({yaw:Math.atan2(-500-camera.x,camera.z),pitch:0})||!active||current!==token)return;
      if(!await sealConversation([
        [0,'……ねえ、イザベル。何かあったの？私たちに言えないことがあるの？'],
        [0,'何か困ってるんだったら、話してよ。'],
        [0,'三人で考えたら、何とかなるかもしれないじゃん。'],
        [2,'そういうことではないのよ。',portrait],
        [0,'じゃあ、どういうことなの？'],
        [2,'あなたたちには、どうすることもできないことなの。',portrait],
        [0,'そんなの、話してくれなきゃわかんないよ！'],
        [0,'だって、私たち、友達でしょ？'],
        [2,'……。',portrait],
        [0,'今までだって、いっぱい大変なことがあったけど、みんなで何とかしてきたじゃん。'],
        [0,'今回だって、きっと……。'],
        [2,'お願い。',portrait],
        [2,'もう、何も聞かないで。',portrait],
      ],current))return;
      startSiren(true);
      if(!await new Promise(resolve=>{sirenDialogueWait={until:performance.now()+1000,resolve};})||!active||current!==token)return;
      if(await sealConversation([
        [1,'待って。さっきから鳴ってるこの音……。'],[1,'警報装置が動いてるんじゃない？'],[0,'えっ！？'],[1,'まずい。このままだと、教団の人間が来るよ。'],[1,'ブレイカ、操作盤をもう一度調べよう。'],
      ],current)&&active&&current===token){consoleInvestigationReady=true;betrayal.consoleInvestigationReady=true;saveBetrayal();dirty=true;}
    }
    finally{if(active&&current===token){talking=false;dirty=true;}}
  }
  async function consoleLockedReaction(current){
    talking=true;keys.clear();pointer=null;dirty=true;
    const portrait={icon:'images/partners/isabel_betrayal.png'};
    try{
      if(!await sealConversation([
        [0,'なんで……！'],[1,'隔壁が閉まったせいで、警備設備までロックされたのね。'],[0,'イザベル！そっちから警報を止められないの！？'],[2,'こちらの操作盤も、受け付けなくなっているわ。',portrait],[1,'あんたが呼んだんじゃないの？'],[2,'ごめんなさい……彼らを呼ぶつもりは、なかったのだけれど。',portrait],[0,'だったら、何とかしてよ！'],[0,'このままじゃ、イザベルだって捕まっちゃうじゃん！'],[2,'……。',portrait],
      ],current))return;
      sirenFadeInStart=null;sirenFadeStart=performance.now();
      if(approachingSteps){approachingSteps.currentTime=0;approachingSteps.volume=1;if(stepsGain)stepsGain.gain.value=3;approachingSteps.play().catch(()=>{});}
      if(!await sealConversation([[1,'来たね。'],[0,'どうしよう……。'],[1,'ブレイカ、資料を隠して。'],[1,'教団に見つかったら、全部取り上げられる。']],current))return;
      if(!await new Promise(resolve=>{stepsArrivalWait={start:performance.now(),resolve};})||!active||current!==token)return;
      if(!await root.SanctuaryRoomDialogue.saySystem('教団員',['「そこで何をしている！」'],{voice:true})||!active||current!==token)return;
      if(!await new Promise(resolve=>{sirenDialogueWait={until:performance.now()+1000,resolve};})||!active||current!==token)return;
      if(!await sealConversation([[2,'……。',portrait],[2,'中に二人、閉じ込めてあります。',portrait],[0,'えっ……？']],current))return;
      if(!await root.SanctuaryRoomDialogue.saySystem('教団員',['「二人？」'],{voice:true})||!active||current!==token)return;
      if(!await sealConversation([[2,'機密資料室に侵入し、明日の祝祭について調べていた者たちです。',portrait],[2,'祝祭を妨害しようとしていましたので、こちらに誘導し、隔壁を閉鎖しました。',portrait],[1,'イザベル……あんた……！'],[2,'明日の祝祭が終わるまで、拘束しておいていただけますか？',portrait],[2,'二人に危害を加える必要はありません。',portrait]],current))return;
      if(!await root.SanctuaryRoomDialogue.saySystem('教団員',['「分かりました。ご協力に感謝します。」'],{voice:true})||!active||current!==token)return;
      await root.SanctuaryBetrayalEnding?.run({fadeMusic(gain){if(betrayalMusic)betrayalMusic.volume=.7*gain;root.SanctuaryAudio?.setBgmDucked?.(true,gain);}});
    }finally{if(active&&current===token){talking=false;dirty=true;}}
  }
  function updateSeal(now){
    if(stepsArrivalWait){const t=Math.min(1,Math.max(0,(now-stepsArrivalWait.start)/3000));if(stepsGain)stepsGain.gain.value=3+3*t;else if(approachingSteps)approachingSteps.volume=1;if(t===1){const wait=stepsArrivalWait;stepsArrivalWait=null;if(approachingSteps){approachingSteps.pause();approachingSteps.currentTime=0;}wait.resolve(true);}}
    if(consoleLockStart!==null){dirty=true;if(now-consoleLockStart>=550){consoleLockStart=null;consoleLocked=true;consoleInvestigationReady=false;consoleLockedReaction(token);}}
    if(sirenDialogueWait&&now>=sirenDialogueWait.until){const wait=sirenDialogueWait;sirenDialogueWait=null;wait.resolve(true);}
    if(sirenFadeInStart!==null){const t=Math.min(1,Math.max(0,(now-sirenFadeInStart)/1200));if(siren)siren.volume=.65*t;if(t===1)sirenFadeInStart=null;}
    if(sirenDue!==null&&now>=sirenDue){sirenDue=null;startSiren();}
    if(sirenFadeStart!==null){const t=Math.min(1,Math.max(0,(now-sirenFadeStart)/1000));if(siren)siren.volume=.65*(1-t);if(t===1){sirenFadeStart=null;sirenFadeInStart=null;if(siren){siren.pause();siren.currentTime=0;}}}
    if(isabelReplyAt!==null&&now>=isabelReplyAt){isabelReplyAt=null;isabelApology(token);}
    if(sealExploreUntil!==null&&now>=sealExploreUntil&&!root.SanctuaryAuth?.visible){sealExploreUntil=null;callIsabel(token);}
    if(rearSealStart!==null){
      const elapsed=Math.max(0,now-rearSealStart),turn=Math.max(0,Math.min(1,(elapsed-65)/360)),ease=turn*turn*(3-2*turn);
      if(rearSealLook){camera.yaw=rearSealLook.yaw+rearSealLook.turn*ease;camera.pitch=rearSealLook.pitch+(-.07-rearSealLook.pitch)*ease;}
      shutters=[1,Math.min(1,Math.pow(elapsed/460,2.6))];
      const strength=elapsed<460?1:10*Math.exp(-Math.max(0,elapsed-460)/230);shakeX=Math.sin(elapsed*.103)*strength;shakeY=Math.cos(elapsed*.137)*strength*.7;dirty=true;
      if(elapsed>=1400){rearSealStart=null;rearSealLook=null;shutters=[1,1];shakeX=shakeY=0;betrayal.sealedPose={x:camera.x,y:camera.y,z:camera.z,yaw:camera.yaw,pitch:camera.pitch};saveBetrayal();rearSealReaction(token);}return;
    }
    if(sealApproach){
      const {start,from}=sealApproach,elapsed=Math.max(0,now-start),turn=Math.min(1,elapsed/380),ease=turn*turn*(3-2*turn),walk=Math.pow(Math.max(0,Math.min(1,(Math.min(elapsed,1000)-400)/1000)),2);
      const delta=Math.atan2(Math.sin(-Math.PI/2-from.yaw),Math.cos(-Math.PI/2-from.yaw));
      camera.yaw=from.yaw+delta*ease;camera.pitch=from.pitch*(1-ease);camera.x=from.x+(-980-from.x)*walk;camera.z=from.z*(1-walk);dirty=true;
      if(elapsed<1000)return;
      sealApproach=null;dropShutters(now);
    }
    if(sealStart===null)return;
    const elapsed=Math.max(0,now-sealStart);root.SanctuaryAudio?.setBgmDucked?.(true,Math.max(0,1-elapsed/220));
    if(elapsed>=220)root.SanctuaryAudio?.suspend?.();
    shutters=[Math.min(1,Math.pow(elapsed/460,2.6)),0];
    if(elapsed>=460){
      if(!alarmActive)alarmActive=true;
      const from=betrayal.sealedPose,t=Math.min(1,(elapsed-460)/500),ease=1-Math.pow(1-t,3),step=115*ease;
      camera.x=from.x-Math.sin(from.yaw)*step;camera.z=from.z+Math.cos(from.yaw)*step;
      camera.y=from.y-Math.sin(t*Math.PI)*9;camera.pitch=from.pitch-Math.sin(t*Math.PI)*.045;
    }
    const impact=Math.max(0,elapsed-460),strength=elapsed<460?1.4:13*Math.exp(-impact/260);
    shakeX=Math.sin(elapsed*.103)*strength;shakeY=Math.cos(elapsed*.137)*strength*.7;dirty=true;
    if(elapsed>=1100){sealStart=null;shutters=[1,0];shakeX=shakeY=0;betrayal.sealedPose={x:camera.x,y:camera.y,z:camera.z,yaw:camera.yaw,pitch:camera.pitch};saveBetrayal();frontSealReaction(token);}
  }
  function shutterFaces(){
    const result=[];
    const solid=(x,y,z,w,h,d,color)=>{
      const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
      result.push({points:[[a,y,c],[a,y+h,c],[a,y+h,e],[a,y,e]],color:shade(color,.7)},{points:[[b,y,e],[b,y+h,e],[b,y+h,c],[b,y,c]],color},
        {points:[[a,y,c],[b,y,c],[b,y+h,c],[a,y+h,c]],color:shade(color,.6)},{points:[[b,y,e],[a,y,e],[a,y+h,e],[b,y+h,e]],color:shade(color,.8)},
        {points:[[a,y,c],[a,y,e],[b,y,e],[b,y,c]],color:shade(color,1.35)},{points:[[a,y+h,e],[a,y+h,c],[b,y+h,c],[b,y+h,e]],color:shade(color,1.1)});
    };
    for(let i=0;i<2;i++){
      if(shutters[i]<=0)continue;const x=i?500:-500,y=422*(1-shutters[i]);
      solid(x,y+12,0,32,410,1136,'#465c60');
      solid(x,y,0,44,24,1132,'#73877f');
      for(const side of [-1,1]){
        for(const level of [58,210,362])solid(x+side*20,y+level,0,7,12,1080,'#637b77');
        for(const z of [-350,0,350])solid(x+side*20,y+38,z,7,345,14,'#536c6b');
        for(const z of [-525,525])solid(x+side*19,y+24,z,5,380,26,'#7f9389');
        for(const z of [-175,175]){
          const a=x+side*16.4;result.push({points:[[a,y+86,z-143],[a,y+193,z-143],[a,y+193,z+143],[a,y+86,z+143]],color:side>0?'#344c52':'#2a4148'});
          for(const zz of [z-127,z+127])solid(x+side*19,y+94,zz,5,7,7,'#a0ad98');
        }
      }
    }
    return result;
  }
  function resetBeforeBetrayal(){
    let eligible=false;try{const records=JSON.parse(root.localStorage?.getItem('glassbeatSanctuarySecretRecordsV1')||'{}');eligible=records.read>=5&&records.returnDialogue===true;}catch{}if(!eligible)return false;
    let saved=betrayal;try{saved=JSON.parse(root.localStorage?.getItem(betrayalKey)||'null')||betrayal;}catch{}
    root.SanctuaryBetrayalEnding?.reset();root.showView('hall');
    const pose=saved.checkpoint||{x:250,z:0,y:170,yaw:-Math.PI/2,pitch:0};
    stop();betrayal={intro:true,closed:false,checkpoint:pose};saveBetrayal();root.SanctuarySecurity.open({from:'research'});Object.assign(camera,pose);dirty=true;draw();return true;
  }
  const nightColors=new Map();
  let basisYaw=null,basisPitch=null,cy=1,sy=0,cp=1,sp=0;
  const targets=[
    {id:'control',name:'警備管理盤',center:[0,187,-489],axis:'z'},
    {id:'lockdown',name:'区画封鎖操作盤',center:[-780,195,-555],axis:'z'},
    {id:'map',name:'施設案内図',center:[755,240,-582],axis:'z'},
    {id:'desk',name:'作業机',center:[-16,125,335],axis:'z'},
    {id:'auth',name:'認証機',center:[967,185,-167],axis:'x'}
  ];
  function save(){try{root.localStorage?.setItem(saveKey,JSON.stringify(state));}catch(error){console.warn(error);}}
  function face(points,color){faces.push({points,color});}
  function shade(color,factor){return '#'+color.slice(1).match(/../g).map(v=>Math.round(parseInt(v,16)*factor).toString(16).padStart(2,'0')).join('');}
  function box(x,y,z,w,h,d,color){
    face([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],color);
    face([[x+w,y,z+d],[x,y,z+d],[x,y+h,z+d],[x+w,y+h,z+d]],color);
    face([[x,y,z+d],[x,y,z],[x,y+h,z],[x,y+h,z+d]],shade(color,.62));
    face([[x+w,y,z],[x+w,y,z+d],[x+w,y+h,z+d],[x+w,y+h,z]],shade(color,.82));
    face([[x,y+h,z],[x+w,y+h,z],[x+w,y+h,z+d],[x,y+h,z+d]],shade(color,1.12));
  }
  const consolePoint=([x,y,z])=>[x,y,z];
  function build(){
    faces.length=0;
    face([[-1000,-1,-600],[1000,-1,-600],[1000,-1,600],[-1000,-1,600]],'#15262d');
    for(let x=-1000;x<1000;x+=125)for(let z=-600;z<600;z+=150)face([[x,0,z],[x+124,0,z],[x+124,0,z+149],[x,0,z+149]],'#26383d');
    face([[-1000,450,-600],[1000,450,-600],[1000,450,600],[-1000,450,600]],'#101e28');
    for(const wallZ of [-600,600]){
      face([[-1000,0,wallZ],[1000,0,wallZ],[1000,450,wallZ],[-1000,450,wallZ]],'#162831');
      for(let row=0;row<6;row++)for(let x=-1200;x<1000;x+=180){
        const l=Math.max(-1000,x+(row%2)*70),r=Math.min(1000,x+178+(row%2)*70);if(r<=l)continue;
        face([[l,row*75,wallZ*.999],[r,row*75,wallZ*.999],[r,row*75+73,wallZ*.999],[l,row*75+73,wallZ*.999]],wallZ<0?'#304247':'#263b42');
      }
      for(const y of [40,380])face([[-1000,y,wallZ*.997],[1000,y,wallZ*.997],[1000,y+3,wallZ*.997],[-1000,y+3,wallZ*.997]],'#61796e');
    }
    for(const x of [-1000,1000]){
      for(const [a,b]of [[-600,-115],[115,600]])face([[x,0,a],[x,450,a],[x,450,b],[x,0,b]],'#2b4148');
      face([[x,300,-115],[x,450,-115],[x,450,115],[x,300,115]],'#2b4148');
      const end=x+Math.sign(x)*350;
      for(const z of [-115,115])face([[x,0,z],[end,0,z],[end,300,z],[x,300,z]],'#1b3039');
      face([[x,0,-115],[end,0,-115],[end,0,115],[x,0,115]],'#25393d');
      face([[end,0,-115],[end,300,-115],[end,300,115],[end,0,115]],'#030b12');
      for(const z of [-127,115])box(x-9,0,z,18,305,12,'#718176');
    }
    if(!root.SanctuaryAuth?.unlocked){
      face([[998,0,-115],[998,300,-115],[998,300,115],[998,0,115]],'#253b42');
      for(const z of [-105,105])box(989,0,z,9,300,4,'#71877c');
      face([[997,0,-2],[997,300,-2],[997,300,2],[997,0,2]],'#111f28');
    }
    // Small numbered mechanism beside the laboratory door.
    box(976,110,-211,20,150,83,'#3b5555');
    face([[975,244,-206],[975,244,-128],[975,213,-128],[975,213,-206]],'#10282e');
    for(const button of lockButtons){
      const {z,y,label}=button;
      face([[975,y+1,z-1],[975,y+1,z+21],[975,y-18,z+21],[975,y-18,z-1]],'#15292f');
      box(968,y-17,z,8,17,20,label==='認証'?'#527e6d':'#637d7c');
      face([[967.8,y-2,z+2],[967.8,y-2,z+18],[967.8,y-3,z+18],[967.8,y-3,z+2]],'#adbfaa');
    }
    // Recessed full-width shutter tracks enclose the central sealing zone.
    for(const x of [-500,500]){
      for(const z of [-598,570]){box(x-22,0,z,44,450,28,'#4c5e5d');box(x-5,0,z<0?z+27:z-1,10,450,2,'#0b1a22');}
      box(x-25,425,-600,50,25,1200,'#172a32');
      box(x-18,423,-580,36,20,1160,'#53656a');
      for(let z=-570;z<580;z+=80)face([[x-17,422,z],[x+17,422,z],[x+17,422,z+3],[x-17,422,z+3]],'#9aa79c');
      for(const z of [-595,585])box(x-32,0,z,64,12,12,'#8b8864');
    }
    const consoleStart=faces.length;
    // A compact desktop terminal sits among larger retrofitted instruments.
    const terminalPoint=([x,y,z])=>[x*.3,128+y*.3,-492+(z+492)*.3];
    const terminalFace=(points,color)=>face(points.map(terminalPoint),color);
    const terminalBox=(x,y,z,w,h,d,color)=>{const p=terminalPoint([x,y,z]);box(p[0],p[1],p[2],w*.3,h*.3,d*.3,color);};
    // Workbench, screen stand and physical keyboard at human scale.
    for(const x of [-410,395])for(const z of [-560,-400])box(x,0,z,18,120,18,'#405452');
    box(-425,115,-585,850,12,220,'#465956');
    box(-12,127,-522,24,20,12,'#263e45');box(-55,127,-540,110,5,55,'#334c51');
    terminalBox(-365,0,-590,730,350,95,'#263f48');
    box(-109,233,-518,218,20,25,'#203b43');
    for(let i=0;i<3;i++){
      const y=290-i*90;
      terminalFace([[-320,y-28,-494],[320,y-28,-494],[320,y+28,-494],[-320,y+28,-494]],'#07151e');
      for(const edge of [-1,1])terminalBox(-325,y+edge*29,-500,650,4,9,'#598f93');
    }
    box(-78,128,-455,156,5,55,'#203841');
    for(let row=0;row<3;row++)for(let col=0;col<12;col++)box(-69+col*12,133,-447+row*14,8,2,8,'#618588');
    for(const x of [-365,195]){
      box(x,127,-575,165,130,65,'#3a5052');
      for(let i=0;i<3;i++){const cx=x+30+i*49;face(Array.from({length:33},(_,j)=>{const a=j*Math.PI/16;return[cx+Math.cos(a)*20,220+Math.sin(a)*20,-509];}),'#899b8d');face(Array.from({length:33},(_,j)=>{const a=j*Math.PI/16;return[cx+Math.cos(a)*16,220+Math.sin(a)*16,-508];}),'#142b32');face([[cx-1,218,-507],[cx+1,218,-507],[cx+7,231,-507]],'#a4c3ac');}
      for(let y=160;y<185;y+=7)box(x+15,y,-509,135,2,3,'#142b32');for(let i=0;i<3;i++)box(x+15+i*46,136,-510,32,12,4,'#71877c');
    }
    box(390,0,-582,70,210,90,'#354c50');
    for(let y=25;y<195;y+=25)box(398,y,-491,54,3,3,'#617970');
    for(let i=consoleStart;i<faces.length;i++)faces[i].points=faces[i].points.map(consolePoint);
    // Sealing controls are outside shutter A, accessible from the storage side.
    box(-875,120,-590,190,140,40,'#425650');
    for(const [x,color]of [[-825,'#a76a59'],[-740,'#739c83']])face(Array.from({length:25},(_,i)=>{const a=i*Math.PI/12;return[x+Math.cos(a)*14,205+Math.sin(a)*14,-549]}),color);
    box(-815,133,-545,76,10,18,'#747f70');
    const mapStart=faces.length;
    // Paper facility plan, mounted in a metal frame rather than a modern display.
    box(625,135,-596,270,210,9,'#6b7b6f');
    face([[640,148,-585],[881,148,-585],[881,332,-585],[640,332,-585]],'#a8ac8d');
    for(const [x,y,w,h]of [[660,180,50,40],[730,180,55,40],[803,180,55,40],[690,260,125,40]]){
      face([[x,y,-584],[x+w,y,-584],[x+w,y+h,-584],[x,y+h,-584]],'#647a70');
    }
    face([[680,232,-583],[850,232,-583],[850,237,-583],[680,237,-583]],'#4c635d');
    const deskStart=faces.length;
    // Drawer front and handle on the work desk.
    box(-295,60,354,170,48,35,'#43574e');box(-235,80,348,48,5,5,'#9ba98c');
    // Work desk opposite the main panel, with paper records and maintenance tools.
    for(const x of [-320,100])for(const z of [370,515])box(x,0,z,15,115,15,'#53665d');
    box(-340,110,350,485,14,200,'#6c6b52');
    for(let i=0;i<3;i++)face([[-240+i*3,125+i,378],[-145+i*3,125+i,378],[-145+i*3,125+i,450],[-240+i*3,125+i,450]],'#bcb99a');
    box(-50,125,405,100,8,8,'#8e9d8b');box(35,124,390,12,12,38,'#7f9386');
    for(let i=deskStart;i<faces.length;i++)faces[i].points=faces[i].points.map(([x,y,z])=>[(x+97.5)*.72,y,z]);
    // Distribution panels on the left wall when viewed from the authentication side.
    for(const x of [-260,-40,180]){
      box(x,155,550,170,150,38,'#3e5556');
      face([[x+9,164,549],[x+161,164,549],[x+161,295,549],[x+9,295,549]],'#293e43');
      box(x+137,217,543,6,35,6,'#92a591');
      for(let row=0;row<2;row++)for(let col=0;col<3;col++){
        box(x+24+col*31,235+row*25,543,19,15,6,'#69847e');
        box(x+29+col*31,238+row*25,540,8,8,3,'#b1bca1');
      }
      for(let y=179;y<208;y+=7)box(x+23,y,546,99,2,3,'#10272e');
      box(x+78,90,568,12,65,12,'#647a73');
    }
    box(-270,82,568,640,8,12,'#647a73');
    // Later conduits and shaded utility lighting sit against ancient carved masonry.
    box(-950,350,-580,1900,6,9,'#75867d');
    for(const x of [-760,0,760]){
      const lampY=x===760?370:310;box(x-20,lampY,-583,40,45,24,'#243a41');face([[x-12,lampY+8,-558],[x+12,lampY+8,-558],[x+12,lampY+35,-558],[x-12,lampY+35,-558]],'#b9c7a5');
    }
    for(const z of [-300,300]){box(-36,420,z-20,72,16,40,'#243b43');face([[-30,419,z-15],[30,419,z-15],[30,419,z+15],[-30,419,z+15]],'#9ab4a7');}
    geometry=partition(faces.filter(f=>planeOf(f)));orderCache=null;shutterGeometry=null;
  }
  function planeOf(f){
    const a=f.points[0],b=f.points[1],c=f.points[2],u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...n);
    if(length<.000001)return null;return {n:n.map(v=>v/length),d:n.reduce((sum,v,i)=>sum+v*a[i],0)/length};
  }
  const distance=(p,plane)=>plane.n.reduce((sum,v,i)=>sum+v*p[i],0)-plane.d;
  function classify(f,plane){let plus=false,minus=false;for(const p of f.points){const d=distance(p,plane);if(d>.01)plus=true;if(d<-.01)minus=true;}return plus?(minus?2:1):(minus?-1:0);}
  function partition(list){
    if(!list.length)return null;
    let chosen=null,best=Infinity;
    for(let i=0;i<list.length;i+=Math.max(1,Math.floor(list.length/12))){
      const plane=planeOf(list[i]);if(!plane)continue;let front=0,back=0,splits=0;
      for(const f of list){const c=classify(f,plane);if(c===2)splits++;else if(c===1)front++;else if(c===-1)back++;}
      const score=splits*5+Math.abs(front-back);if(score<best){best=score;chosen=plane;}
    }
    if(!chosen)return null;const same=[],front=[],back=[];
    for(const f of list){const c=classify(f,chosen);
      if(c===0)same.push(f);else if(c===1)front.push(f);else if(c===-1)back.push(f);
      else{const plus=[],minus=[];
        for(let i=0;i<f.points.length;i++){
          const a=f.points[i],b=f.points[(i+1)%f.points.length],da=distance(a,chosen),db=distance(b,chosen);
          if(da>=-.01)plus.push(a);if(da<=.01)minus.push(a);
          if((da>.01&&db<-.01)||(da<-.01&&db>.01)){const t=da/(da-db),p=a.map((v,j)=>v+(b[j]-v)*t);plus.push(p);minus.push(p);}
        }
        if(plus.length>=3)front.push({...f,points:plus});if(minus.length>=3)back.push({...f,points:minus});
      }
    }
    return {plane:chosen,same,front:partition(front),back:partition(back)};
  }
    function insert(node,list){if(!list.length)return node;if(!node)return partition(list);const same=[],front=[],back=[];for(const f of list){const kind=classify(f,node.plane);if(kind===0)same.push(f);else if(kind===1)front.push(f);else if(kind===-1)back.push(f);else{const plus=[],minus=[];for(let i=0;i<f.points.length;i++){const a=f.points[i],b=f.points[(i+1)%f.points.length],da=distance(a,node.plane),db=distance(b,node.plane);if(da>=-.01)plus.push(a);if(da<=.01)minus.push(a);if(da*db<0&&Math.abs(da)>.01&&Math.abs(db)>.01){const t=da/(da-db),p=a.map((v,j)=>v+(b[j]-v)*t);plus.push(p);minus.push(p);}}if(plus.length>=3)front.push({...f,points:plus});if(minus.length>=3)back.push({...f,points:minus});}}return{plane:node.plane,same:[...node.same,...same],front:insert(node.front,front),back:insert(node.back,back)};}
  function ordered(node,result){
    if(!node)return;const positive=distance([camera.x,camera.y,camera.z],node.plane)>=0;
    ordered(positive?node.back:node.front,result);result.push(...node.same);ordered(positive?node.front:node.back,result);
  }
  function project(p){
    const cached=projectionCache?.get(p);if(cached)return cached;
    if(basisYaw!==camera.yaw||basisPitch!==camera.pitch){basisYaw=camera.yaw;basisPitch=camera.pitch;cy=Math.cos(camera.yaw);sy=Math.sin(camera.yaw);cp=Math.cos(camera.pitch);sp=Math.sin(camera.pitch);}
    const dx=p[0]-camera.x,dz=p[2]-camera.z,depth=dx*sy-dz*cy,height=p[1]-camera.y;
    const result=[dx*cy+dz*sy,height*cp+depth*sp,depth*cp-height*sp];projectionCache?.set(p,result);return result;
  }
  function nightColor(color){
    if(nightColors.has(color))return nightColors.get(color);
    if(!/^#[0-9a-f]{6}$/i.test(color))return color;
    const rgb=color.slice(1).match(/../g).map(v=>parseInt(v,16)),gray=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
    const result='#'+rgb.map(v=>Math.round((gray+(v-gray)*.7)*.63).toString(16).padStart(2,'0')).join('');nightColors.set(color,result);return result;
  }
  function warningColor(color,pulse,night){
    const base=night?nightColor(color):color;if(!/^#[0-9a-f]{6}$/i.test(base))return base;
    if(['#b9c7a5','#b1bca1','#9ab4a7','#739c83','#a76a59'].includes(color))return 'rgb('+Math.round(175+65*pulse)+','+Math.round(23+20*pulse)+',36)';
    const rgb=base.slice(1).match(/../g).map(v=>parseInt(v,16)),gain=.18+.14*pulse;
    return 'rgb('+Math.round(rgb[0]+(125-rgb[0])*gain)+','+Math.round(rgb[1]*(1-gain*.65))+','+Math.round(rgb[2]*(1-gain*.6))+')';
  }
  function drawWarningGlow(w,h,focal,pulse){
    for(const point of [[0,416,-300],[0,416,300],[0,330,-558]]){const p=project(point);if(p[2]<60)continue;const x=w/2+p[0]*focal/p[2],y=h/2-p[1]*focal/p[2],r=Math.min(h*.32,105*focal/p[2]);if(x+r<0||x-r>w||y+r<0||y-r>h)continue;const glow=ctx.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,'rgba(255,36,48,'+(.13+.15*pulse)+')');glow.addColorStop(1,'rgba(190,5,16,0)');ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,r*2,r*2);}
  }
  function draw(){
    dirty=false;projectionCache=new WeakMap();
    const night=document.body?.classList?.contains('sanctuary-night'),warning=alarmActive,pulse=.5+.5*Math.sin(performance.now()*Math.PI/1000);
    const ratio=Math.min(root.devicePixelRatio||1,2),w=view.clientWidth,h=view.clientHeight;
    if(!w||!h)return;if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}ctx.setTransform(ratio,0,0,ratio,shakeX*ratio,shakeY*ratio);ctx.filter='none';
    ctx.fillStyle='#0a171e';ctx.fillRect(0,0,w,h);const focal=Math.min(w*.8,h*1.05);
    const pose=shutters.join(',');if(pose!==shutterPose||!shutterGeometry){shutterPose=pose;shutterGeometry=insert(geometry,shutterFaces());orderCache=null;}
    const position=camera.x+','+camera.y+','+camera.z;
    if(!orderCache||position!==orderPosition){orderCache=[];ordered(shutterGeometry,orderCache);orderPosition=position;}
    const orderedFaces=orderCache;
    const visible=orderedFaces.map(f=>({color:f.color,points:f.points.map(project)}));
    for(const f of visible){const points=[];
      for(let i=0;i<f.points.length;i++){const a=f.points[i],b=f.points[(i+1)%f.points.length],inside=a[2]>=8,next=b[2]>=8;if(inside)points.push(a);if(inside!==next){const t=(8-a[2])/(b[2]-a[2]);points.push(a.map((v,j)=>v+(b[j]-v)*t));}}
      if(points.length<3)continue;
      const projected=points.map(p=>[w/2+p[0]*focal/p[2],h*.5-p[1]*focal/p[2]]);
      if(projected.every(p=>p[0]<-2)||projected.every(p=>p[0]>w+2)||projected.every(p=>p[1]<-2)||projected.every(p=>p[1]>h+2))continue;
      ctx.beginPath();points.forEach((p,i)=>{const x=w/2+p[0]*focal/p[2],y=h*.5-p[1]*focal/p[2];i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fillStyle=warning?warningColor(f.color,pulse,night):night?nightColor(f.color):f.color;ctx.fill();
    }
    const vignette=ctx.createRadialGradient(w/2,h/2,h*.2,w/2,h/2,Math.max(w,h)*.7);vignette.addColorStop(0,'#0000');vignette.addColorStop(1,'#02080dbb');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
    ctx.filter='none';drawConsole(w,h,focal);drawLockLabels();if(warning)drawWarningGlow(w,h,focal,pulse);
    if(camera.veil>0){ctx.fillStyle='rgba(0,0,0,'+camera.veil+')';ctx.fillRect(0,0,w,h);}
    drawGuides(w,h,focal);projectionCache=null;
  }
  function drawConsole(w,h,focal){
    // Keep neon and its blur on the physical monitor, including at grazing angles.
    if(camera.z<=-491.5)return;
    const bounds=[[-110,127,-491.5],[110,127,-491.5],[110,254,-491.5],[-110,254,-491.5]].map(consolePoint).map(project);
    if(bounds.some(p=>p[2]<24))return;
    const outline=bounds.map(p=>[w/2+p[0]*focal/p[2],h/2-p[1]*focal/p[2]]);
    if(outline.every(p=>p[0]<0)||outline.every(p=>p[0]>w)||outline.every(p=>p[1]<0)||outline.every(p=>p[1]>h))return;
    ctx.save();ctx.beginPath();outline.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](p[0],p[1]));ctx.closePath();ctx.clip();
    const quad=(points,color)=>{if(consoleEmergency)color='rgb('+Math.round(210+40*(.5+.5*Math.sin(performance.now()*Math.PI/1000)))+',45,42)';const p=points.map(([x,y,z])=>project(consolePoint([x*.3,128+y*.3,-492+(z+492)*.3])));if(p.some(v=>v[2]<8))return;ctx.beginPath();p.forEach((v,i)=>{const x=w/2+v[0]*focal/v[2],y=h/2-v[1]*focal/v[2];i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.save();ctx.shadowColor=color;ctx.shadowBlur=28;ctx.fillStyle=color;ctx.fill();ctx.shadowBlur=8;ctx.fill();ctx.restore();};
    const rect=(x,y,width,height,color)=>quad([[x,y,-492],[x+width,y,-492],[x+width,y+height,-492],[x,y+height,-492]],color);
    const game=gameState||{positions:state.inspection?(state.stoppedLights||[.4,.67,.2]):[0,.65,.3],centers:[.4,.67,.2],width:.12,row:-1,phase:state.inspection?'complete':'idle'};
    const center=screenPoint(consolePoint([0,243,-491.5])),right=screenPoint(consolePoint([1,243,-491.5])),down=screenPoint(consolePoint([0,242,-491.5]));
    if(center&&right&&down){
      ctx.save();ctx.transform(right[0]-center[0],right[1]-center[1],down[0]-center[0],down[1]-center[1],center[0],center[1]);ctx.font='8px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=consoleEmergency?'#ff8b82':state.inspection?'#9dffcd':'#c0f4ff';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=8;const jitter=consoleLockStart===null?0:Math.sin((performance.now()-consoleLockStart)*.16)*3;ctx.fillText(consoleEmergency?(consoleLocked?'操作はロックされています':'状態：緊急封鎖中'):state.inspection&&!root.SanctuaryBetrayalEnding?.complete?'状態：点検・停止中':'状態：警備稼働中',jitter,0);ctx.restore();
    }
    for(let i=0;i<3;i++){
      const y=290-i*90,selected=game.row===i&&game.phase!=='complete',locked=i<game.row||game.phase==='complete';
      const color=game.phase==='miss'&&selected?'#d88070':selected?'#bffff5':locked?'#87ffd5':'#396971';
      const age=consoleEffect?.row===i?Math.max(0,performance.now()-consoleEffect.start):1000;
      const fade=Math.max(0,1-age/500),shake=consoleEffect?.type==='miss'&&age<500?Math.sin(age*.075)*10*fade:0;
      const flash=consoleEffect?.type==='hit'&&age<500?Math.sin(Math.min(1,age/500)*Math.PI):0;
      const targetX=-310+(game.centers[i]-game.width/2)*620+shake,targetWidth=game.width*620;
      rect(targetX,y-25,targetWidth,50,selected||locked?'#37ffbb':'#32756c');
      if(flash>0){rect(targetX,y-25,targetWidth,50,'rgba(205,255,230,'+(flash*.65)+')');rect(targetX-1,y-26,targetWidth+2,2,'rgba(225,255,241,'+flash+')');rect(targetX-1,y+24,targetWidth+2,2,'rgba(225,255,241,'+flash+')');}
      rect(-310+game.positions[i]*620-3,y-32,6,64,selected?'#d5ffff':locked?'#8dffcf':'#5ea7b5');
      if(selected||locked){rect(-322,y-31,644,2,color);rect(-322,y+29,644,2,color);}
      if(selected)quad([[-353,y-13,-492],[-335,y,-492],[-353,y+13,-492]],color);
    }
    ctx.restore();
  }
  function screenPoint(p){const q=project(p),w=view.clientWidth,h=view.clientHeight,focal=Math.min(w*.8,h*1.05);return q[2]>8?[w/2+q[0]*focal/q[2],h/2-q[1]*focal/q[2],q[2]]:null;}
  function drawLockLabels(){
    if(camera.x>=967||(betrayalActive&&betrayal.closed&&camera.x>-488&&camera.x<488))return;
    // Clip text to the keypad face before projecting labels at grazing angles.
    const bounds=[[967,110,-211],[967,260,-211],[967,260,-128],[967,110,-128]].map(project);
    if(bounds.some(p=>p[2]<24))return;
    const w=view.clientWidth,h=view.clientHeight,focal=Math.min(w*.8,h*1.05);
    ctx.save();ctx.beginPath();bounds.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](w/2+p[0]*focal/p[2],h/2-p[1]*focal/p[2]));ctx.closePath();ctx.clip();
    const label=(text,x,y,z,size,color,opacity=1)=>{
      const c=screenPoint([x,y,z]),u=screenPoint([x,y,z+1]),v=screenPoint([x,y-1,z]);if(!c||!u||!v)return;
      ctx.save();ctx.transform(u[0]-c[0],u[1]-c[1],v[0]-c[0],v[1]-c[1],c[0],c[1]);ctx.globalAlpha=opacity;ctx.fillStyle=color;ctx.font=size+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,0,0);ctx.restore();
    };
    for(const {label:text,z,y}of lockButtons)label(text,967.6,y-9,z+10,text.length>1?5:7,'#e0edda');
    const age=lockFailure===null?0:Math.max(0,performance.now()-lockFailure);
    const shake=lockFailure===null?0:Math.sin(age*.075)*2.2*Math.max(0,1-age/650);
    const opacity=lockFailure===null?1:Math.max(0,1-Math.max(0,age-400)/250);
    label(lockInput||'— — — —',974.6,228,-167+shake,9,lockFailure===null?'#b6f4d1':'#ff6868',opacity);
    ctx.restore();
  }
  function lockRay(event){
    const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height,focal=Math.min(w*.8,h*1.05),lx=(event.clientX-rect.left-w/2)/focal,ly=(h/2-event.clientY+rect.top)/focal,b=camera.pitch;
    const height=ly*Math.cos(b)-Math.sin(b),depth=ly*Math.sin(b)+Math.cos(b),dx=lx*Math.cos(camera.yaw)+depth*Math.sin(camera.yaw),dz=lx*Math.sin(camera.yaw)-depth*Math.cos(camera.yaw);
    if(dx<=.00001)return null;const t=(968-camera.x)/dx;if(t<=0)return null;return {y:camera.y+height*t,z:camera.z+dz*t};
  }
  function lockButtonAt(event){const p=lockRay(event);return p&&lockButtons.find(button=>p.y<=button.y&&p.y>=button.y-17&&p.z>=button.z&&p.z<=button.z+20);}
  async function pressLockKey(key){
    if(!active||!lockActive||talking||lockFailure!==null||root.SanctuaryAuth?.visible)return;
    if(key==='消去'){lockInput='';lockMessage='';}
    else if(key==='認証'){
      const result=root.SanctuaryAuth?.authenticate(lockInput);lockMessage='';
      if(result?.ok){const current=token;lockActive=false;authBack.hidden=true;talking=true;build();draw();root.SanctuaryAudio?.authCorrect?.();
        try{if(await say(null,'認証が解除され、扉が開いた。')&&active&&current===token)await aimCamera(lockPose);}
        finally{if(active&&current===token){talking=false;hint.textContent='ドラッグで見まわす　気になるところをタップして調べる';draw();}}return;
      }
      root.SanctuaryAudio?.securityMiss?.();lockFailure=performance.now();
    }else if(/^[0-9]$/.test(key)&&lockInput.length<4){lockInput+=key;lockMessage='';}
    hint.textContent=lockMessage||'数字のボタンを押して「認証」';draw();
  }
  authBack.addEventListener('click',async()=>{if(!lockActive||talking)return;lockFailure=null;lockInput='';lockActive=false;authBack.hidden=true;talking=true;await aimCamera(lockPose);if(active){talking=false;hint.textContent='ドラッグで見まわす　気になるところをタップして調べる';draw();}});
  function drawGuides(w,h,focal){
    if(betrayalActive&&(betrayal.closed||sealStart!==null)&&!consoleInvestigationReady){guide.innerHTML='';return;}
    if(lockActive){guide.innerHTML='';return;}
    if(talking||travelling||!panel.hidden){guide.innerHTML='';return;}
    let art='';
    for(const item of targets){
      if(betrayalActive&&betrayal.closed&&item.id!=='control')continue;
      if((item.id==='control'&&state.inspection&&!consoleInvestigationReady&&!root.SanctuaryBetrayalEnding?.complete)||(item.id==='auth'&&root.SanctuaryAuth?.unlocked))continue;
      const p=screenPoint(item.center);if(!p)continue;
      const [x,y,z]=item.center,points=(item.axis==='x'?[[x,y+36,z],[x,y,z+36],[x,y-36,z],[x,y,z-36]]:[[x,y+45,z],[x+45,y,z],[x,y-45,z],[x-45,y,z]]).map(screenPoint);
      if(points.some(p=>!p))continue;
      const d=points.map((q,i)=>(i?'L':'M')+q[0]+','+q[1]).join('')+'Z';
      art+='<g class="beyond-passage" aria-disabled="false"><g class="passage-invitation" style="--invitation-x:'+p[0]+'px;--invitation-y:'+p[1]+'px"><path d="'+d+'"/><path d="'+d+'"/></g></g>';
    }
    guide.innerHTML='<svg width="100%" height="100%" viewBox="0 0 '+w+' '+h+'" aria-hidden="true">'+art+'</svg>';
  }
  const say=(speaker,text,options)=>speaker===null?root.SanctuaryRoomDialogue.saySystem('',[text],{narration:true}):root.SanctuaryRoomDialogue.say(speaker,['「'+text+'」'],options);
  async function intro(current){
    if(state.intro||!root.SanctuaryRoomDialogue)return;
    talking=true;draw();
    try{
      for(const [speaker,text]of [[0,'わっ、なんかすごい部屋に出たね。'],[1,'いろんな装置が並んでるね。'],[0,'ここも何かの研究室なのかな？'],[2,'いいえ。警備設備を管理するための部屋みたいね。'],[1,'ということは、今までの仕掛けもここで管理してるのかな？'],[0,'じゃあ、ここで仕掛けを止められるんじゃない？'],[1,'そうかもしれないね。少し調べてみようか。']]){
        if(!active||current!==token||!await say(speaker,text))return;
      }
      if(active&&current===token){state.intro=true;save();}
    }finally{if(active&&current===token){talking=false;draw();}}
  }
  function aimCamera(target){
    if(target.yaw!==undefined)target={...target,yaw:camera.yaw+((target.yaw-camera.yaw+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI};
    return new Promise(resolve=>{cameraTween={from:{...camera},target,start:performance.now(),duration:850,resolve};});
  }
  async function inspectLockdown(current){await say(null,'「緊急区画封鎖装置」と書かれている。');}
  const timing=root.SanctuarySecurityTiming.create({
    render(game){gameState=game;dirty=true;lanes.innerHTML='';status.textContent=game.phase==='miss'?'停止失敗':game.phase==='complete'?'点検モード作動中':'';modeButton.disabled=game.phase==='complete';},
    onHit(count){consoleEffect={type:'hit',row:count-1,start:performance.now()};root.SanctuaryAudio?.resetPuzzle?.();},
    onMiss(){consoleEffect={type:'miss',row:timing.row,start:performance.now()};root.SanctuaryAudio?.securityMiss?.();},
    onComplete(){state.inspection=true;state.stoppedLights=[...gameState.positions];save();finishControl(token);}
  });
  async function finishControl(current){
    talking=true;keys.clear();pointer=null;panel.hidden=true;hint.textContent='';draw();
    try{
      for(const [speaker,text]of [
        [null,'警備設備が切り替わった。'],
        [0,'やった！　これで安心して進めるね！'],
        [1,'これなら、さっき警備装置が作動していて入れなかった部屋にも行けそうね。'],
        [0,'うん！　早速調べに行こう！']
      ]){
        if(!active||current!==token||!await say(speaker,text))return;
      }
      if(!active||current!==token)return;
      if(!await aimCamera(gamePose||{x:-760,z:0,y:170,yaw:Math.PI/2,pitch:0})||!active||current!==token)return;
      state.completionRead=true;save();
    }finally{if(active&&current===token){talking=false;hint.textContent='ドラッグで見まわす　気になるところをタップして調べる';draw();}}
  }
  async function inspectControl(current){
    for(const [speaker,text]of [
      [1,'警備設備の管理盤みたいね。'],
      [0,'これで警備を止められないかな？'],
      [null,'管理盤には、警備設備の稼働状況が表示されている。'],
      [2,'点検用の停止機能があるみたいね。'],
      [1,'でも、停止させるには何か操作が必要みたい。'],
      [0,'この動いてる光を、緑色のところで止めればいいのかな？']
    ]){
      if(!active||current!==token||!await say(speaker,text))return;
    }
    if(!active||current!==token)return;
    gamePose={...camera};
    if(!await aimCamera({x:0,z:-160,y:185,yaw:0,pitch:0})||!active||current!==token)return;
    panel.hidden=false;keys.clear();hint.textContent='任意のキーを押して停止';
    if(state.inspection){lanes.innerHTML='';status.textContent='点検モード作動中';modeButton.disabled=true;modeButton.textContent='点検モード作動中';}
    else timing.start(performance.now());
    canvas.focus?.({preventScroll:true});
  }
  async function inspectDesk(current){
    if(root.SanctuaryAuth?.has('desk')){await say(null,'引き出しの中に、ほかに目ぼしいものはない。');return;}
    for(const [speaker,text]of [
      [0,'あれ？　机の引き出しに、なにか入ってるよ。'],
      [null,'引き出しの中から、小さな穴がいくつも開いた薄い板が見つかった。'],
      [1,'不思議な模様だね。何に使うんだろう。'],
      [2,'認証に使う鍵かもしれないわ。持っていきましょう。'],
      [null,'認証キーⅠを手に入れた。']
    ]){if(!active||current!==token||!await say(speaker,text))return;}
    if(!active||current!==token)return;
    root.SanctuaryAuth?.collect('desk');keyButton.hidden=!!root.SanctuaryAuth?.unlocked;
  }
  async function inspectLabDoor(){
    if(!active||talking||travelling||!panel.hidden)return;
    const current=token;talking=true;keys.clear();pointer=null;draw();
    try{
      if(root.SanctuaryAuth?.unlocked){talking=false;enterResearch();return;}
      if(!root.SanctuaryAuth?.has('desk')||!root.SanctuaryAuth?.has('device')){
        for(const [speaker,text]of [
          [0,'あれ？　扉が開かないよ。鍵がかかってる。'],
          [1,'扉に何か書いてあるね。'],
          [null,'"認証キーが必要です。必要枚数：2枚。"'],
          [0,'認証キー？'],
          [2,'この部屋に入るには、専用の認証キーが必要みたいね。'],
          [1,'この辺りの部屋に置いてあるかもしれないね。探してみようか。']
        ]){if(!active||current!==token||!await say(speaker,text))return;}
        return;
      }
      for(const [speaker,text]of [
        [0,'よし、これで認証キーが二枚そろったね！'],
        [2,'でも、解錠には4桁の数字が必要みたい。'],
        [1,'ただ二枚そろえればいいってわけじゃないみたいね。']
      ]){if(!active||current!==token||!await say(speaker,text)||!active||current!==token)return;}
      lockPose={...camera};
      if(!await aimCamera({x:700,z:-167,y:185,yaw:Math.PI/2,pitch:0})||!active||current!==token)return;
      lockInput='';lockMessage='';lockFailure=null;lockActive=true;authBack.hidden=false;hint.textContent='数字のボタンを押して「認証」';

    }finally{if(active&&current===token){talking=false;draw();}}
  }
  keyButton.addEventListener('click',()=>{if(active&&!talking&&panel.hidden){keys.clear();root.SanctuaryAuth?.showKeys();}});
  async function inspect(id){
    if(active&&root.SanctuaryBetrayalEnding?.complete&&id!=='auth')return root.SanctuaryBetrayalEnding.narrate(({control:'警備設備の稼働状況を表示する管理盤だ。「状態：警備稼働中」と表示されている。',lockdown:'「緊急区画封鎖装置」と書かれている。',map:'施設の通路と部屋の配置を描いた案内図が掲示されている。',desk:'作業机に、警備設備の点検記録と工具が置かれている。'})[id]||'設備が静かに並んでいる。');
    if(active&&betrayalActive&&betrayal.closed){if(id==='control'&&consoleInvestigationReady&&!talking&&!travelling&&consoleEmergency&&consoleLockStart===null){prepareStepsAudio();consoleLocked=false;consoleLockStart=performance.now();dirty=true;}return;}
    if(id==='auth'){inspectLabDoor();return;}
    if(!active||talking||travelling||root.SanctuaryAuth?.visible||!panel.hidden||!root.SanctuaryRoomDialogue||(id==='control'&&state.inspection))return;
    const current=token;talking=true;keys.clear();draw();
    const descriptions={control:'警備設備につながる計器と切り替えレバーが並んでいる。通常運転と点検モードを切り替えられるようだ。',lockdown:'区画の前後にある隔壁を操作するための盤だ。封鎖用の操作部には、警報を示す印が付いている。',map:'施設の通路と部屋の配置を描いた案内図が掲示されている。',desk:'作業机に、警備設備の点検記録と工具が置かれている。'};
    try{
      if(id==='control'){await inspectControl(current);return;}
      if(id==='desk'&&root.SanctuaryAuth){await inspectDesk(current);return;}
      if(id==='lockdown'){await inspectLockdown(current);return;}
      if(!await say(null,descriptions[id])||!active||current!==token)return;

    }finally{if(active&&current===token){talking=false;draw();}}
  }
  modeButton.addEventListener('click',()=>{if(active&&!panel.hidden&&!state.inspection)timing.press(performance.now());});
  root.addEventListener('keydown',event=>{
    if(!active||panel.hidden||talking||travelling)return;
    if(event.key==='Tab')return;
    event.preventDefault();
    if(!event.repeat&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!state.inspection)timing.press(performance.now());
  });
  function exit(){
    if(!active||talking||travelling||betrayal.closed)return;if(beginSeal())return;travelling=true;keys.clear();pointer=null;
    const yaw=camera.yaw,x=camera.x,turn=(((-Math.PI/2-yaw)%(Math.PI*2)+Math.PI*3)%(Math.PI*2))-Math.PI;
    root.SanctuaryEntryTransition.run({turn(t){camera.yaw=yaw+turn*t;draw();},move(t){camera.x=x+(-980-x)*t;draw();},onArrive(){stop();root.SanctuaryStorage.open({from:'security'});}});
  }
  function enterResearch(){
    if(!active||talking||travelling||!root.SanctuaryAuth?.unlocked||!root.SanctuaryGlassLab)return;
    travelling=true;keys.clear();pointer=null;const yaw=camera.yaw,x=camera.x,turn=(((Math.PI/2-yaw)%(Math.PI*2)+Math.PI*3)%(Math.PI*2))-Math.PI;
    root.SanctuaryEntryTransition.run({turn(t){camera.yaw=yaw+turn*t;draw();},move(t){camera.x=x+(1000-x)*t;draw();},onArrive(){stop();root.SanctuaryGlassLab.open();}});
  }
  function tap(e){
    const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height,focal=Math.min(w*.8,h*1.05),lx=(e.clientX-rect.left-w/2)/focal,ly=(h/2-e.clientY+rect.top)/focal;
    const dx=lx*Math.cos(camera.yaw)+Math.sin(camera.yaw),dz=lx*Math.sin(camera.yaw)-Math.cos(camera.yaw);
    if(betrayalActive&&betrayal.closed){const p=screenPoint(targets.find(item=>item.id==='control').center);if(p&&Math.abs(e.clientX-rect.left-p[0])<110*focal/p[2]&&Math.abs(e.clientY-rect.top-p[1])<90*focal/p[2])inspect('control');return;}
    if(dx<-.00001){const t=(-1000-camera.x)/dx;if(t>0&&Math.abs(camera.z+dz*t)<115&&camera.y+ly*t>0&&camera.y+ly*t<300){exit();return;}}
    if(dx>.00001){const t=(1000-camera.x)/dx;if(t>0&&Math.abs(camera.z+dz*t)<115&&camera.y+ly*t>0&&camera.y+ly*t<300){inspectLabDoor();return;}}
    const machine=lockRay(e);if(machine&&machine.y>=110&&machine.y<=260&&machine.z>=-211&&machine.z<=-128){inspectLabDoor();return;}
    const hits=targets.filter(item=>!((item.id==='control'&&state.inspection&&!root.SanctuaryBetrayalEnding?.complete)||(item.id==='auth'&&root.SanctuaryAuth?.unlocked))).map(item=>({item,p:screenPoint(item.center)})).filter(({p})=>p&&Math.abs(e.clientX-rect.left-p[0])<70*focal/p[2]&&Math.abs(e.clientY-rect.top-p[1])<70*focal/p[2]).sort((a,b)=>a.p[2]-b.p[2]);
    if(hits[0])inspect(hits[0].item.id);
  }
  view.addEventListener('pointerdown',e=>{if(lockActive&&!talking){const button=lockButtonAt(e);if(button){e.preventDefault();pressLockKey(button.label);}return;}if(active&&!panel.hidden&&!talking&&!e.target.closest('button')){if(!state.inspection)timing.press(performance.now());return;}if(!active||talking||travelling||root.SanctuaryAuth?.visible||!panel.hidden||e.target.closest('button')||e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0))return;pointer={id:e.pointerId,x:e.clientX,sx:e.clientX,sy:e.clientY,moved:false};view.setPointerCapture(e.pointerId)});
  view.addEventListener('pointermove',e=>{if(pointer?.id!==e.pointerId)return;if(!pointer.moved&&Math.hypot(e.clientX-pointer.sx,e.clientY-pointer.sy)<7)return;pointer.moved=true;camera.yaw-=(e.clientX-pointer.x)*.005;pointer.x=e.clientX;dirty=true;});
  view.addEventListener('pointerup',e=>{if(pointer?.id!==e.pointerId)return;const click=!pointer.moved;pointer=null;if(click)tap(e);});
  for(const name of ['pointercancel','lostpointercapture'])view.addEventListener(name,()=>{pointer=null});
  root.addEventListener('keydown',e=>{if(lockActive){if(e.key==='Enter'&&e.target.closest?.('[data-lock-key]')){e.preventDefault();pressLockKey(e.target.dataset.lockKey);}return;}if(active&&!talking&&!travelling&&!root.SanctuaryAuth?.visible&&panel.hidden&&['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();keys.add(e.code)}});
  root.addEventListener('keyup',e=>keys.delete(e.code));root.addEventListener('blur',()=>{keys.clear();pointer=null});root.addEventListener('resize',()=>{if(active)draw()});
  function tick(now){if(!active)return;if(alarmActive)dirty=true;updateSeal(now);if(lockFailure!==null){dirty=true;if(now-lockFailure>=650){lockInput='';lockFailure=null;}}const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;if(consoleEffect){dirty=true;if(now-consoleEffect.start>=500)consoleEffect=null;}if(!panel.hidden)timing.update(now);if(cameraTween){const t=Math.min(1,(now-cameraTween.start)/cameraTween.duration),ease=t*t*(3-2*t);for(const k of Object.keys(cameraTween.target))camera[k]=cameraTween.from[k]+(cameraTween.target[k]-cameraTween.from[k])*ease;draw();if(t===1){const resolve=cameraTween.resolve;cameraTween=null;resolve(true);}}if(!lockActive&&!talking&&!travelling&&!root.SanctuaryAuth?.visible&&panel.hidden){if(keys.has('ArrowLeft'))camera.yaw-=dt*1.4;if(keys.has('ArrowRight'))camera.yaw+=dt*1.4;if(keys.size)draw();}if(dirty)draw();frame=requestAnimationFrame(tick);}
  function stop(){root.SanctuaryBetrayalEnding?.cancel();if(stepsArrivalWait){stepsArrivalWait.resolve(false);stepsArrivalWait=null;}if(approachingSteps){approachingSteps.pause();approachingSteps.currentTime=0;}consoleInvestigationReady=false;consoleLockStart=null;consoleLocked=false;if(sirenDialogueWait){sirenDialogueWait.resolve(false);sirenDialogueWait=null;}sirenFadeInStart=null;consoleEmergency=false;sirenDue=null;if(betrayalMusic){betrayalMusic.pause();betrayalMusic.currentTime=0;betrayalMusic.volume=.7;}sirenFadeStart=null;if(siren){siren.pause();siren.currentTime=0;}wallSound?.pause();sealStart=null;rearSealStart=null;rearSealLook=null;sealExploreUntil=null;isabelReplyAt=null;alarmActive=false;sealApproach=null;shakeX=shakeY=0;restoreBetrayalBgm();consoleEffect=null;lockFailure=null;lockActive=false;authBack.hidden=true;root.SanctuaryAuth?.close();timing.stop();cameraTween?.resolve(false);cameraTween=null;token++;active=false;travelling=false;pointer=null;keys.clear();panel.hidden=true;if(talking)root.SanctuaryRoomDialogue?.close();talking=false;if(frame!==null)cancelAnimationFrame(frame);frame=null;}
  root.addEventListener('pagehide',stop);
  build();root.SanctuarySecurity={stop,resetBeforeBetrayal,get active(){return active;},get inspection(){return state.inspection;},open({from='storage'}={}){stop();try{state=JSON.parse(root.localStorage?.getItem(saveKey)||'null')||{intro:false,inspection:false};}catch(error){state={intro:false,inspection:false};}active=true;betrayalActive=eligibleBetrayal();try{betrayal=JSON.parse(root.localStorage?.getItem(betrayalKey)||'null')||{intro:false,closed:false};}catch{betrayal={intro:false,closed:false};}if(!betrayalActive)betrayal={intro:false,closed:false};shutters=betrayal.closed?[1,1]:[0,0];alarmActive=betrayalActive&&betrayal.closed;consoleEmergency=alarmActive;consoleInvestigationReady=alarmActive;build();keyButton.hidden=root.SanctuaryAuth?.unlocked||(!root.SanctuaryAuth?.has('desk')&&!root.SanctuaryAuth?.has('device'));camera.x=from==='research'?(betrayalActive?250:760):-760;camera.z=0;camera.pitch=0;camera.yaw=from==='research'?-Math.PI/2:Math.PI/2;if(betrayalActive&&betrayal.closed&&betrayal.checkpoint)Object.assign(camera,betrayal.sealedPose||betrayal.checkpoint);root.showView('security');hint.textContent='ドラッグで見まわす　気になるところをタップして調べる';draw();last=performance.now();frame=requestAnimationFrame(tick);if(betrayalActive){if(betrayal.closed){startSiren();hint.textContent='';betrayalBgmHeld=true;root.SanctuaryAudio?.setBgmDucked?.(true,0);root.SanctuaryAudio?.suspend?.();}else betrayalIntro(token);}else intro(token);}};
})(globalThis);
