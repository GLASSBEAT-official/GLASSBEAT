(function(root){
  const $=id=>document.getElementById(id),view=$('passageView'),scene=$('passageScene'),back=$('passageReturn'),wash=$('passageLightWash');
  const preparation=$('facilityPreparation'),temporaryKeys=$('facilityUseTemporaryKeys'),keepKeys=$('facilityKeepKeys');
  const skipButtons=[$('facilitySkip'),$('facilityDialogueSkip')],seenKey='glassbeatFacilityIntroSeenV1';
  let introSeen=false,offeredAssistLevel=0;
  function facilityAttempts(){
    try{return Math.max(0,Math.floor(Number(root.localStorage?.getItem('glassbeatFacilityAttemptsV1'))||0),Math.floor(Number(root.localStorage?.getItem('glassbeatFacilityFailuresV1'))||0));}catch(error){return 0;}
  }
  function hasSeenIntro(){try{return introSeen||root.localStorage?.getItem(seenKey)==='complete';}catch(error){return introSeen;}}
  function hideSkip(){for(const button of skipButtons)button.hidden=true;}
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 仮音源。金属音と警報音の完成後はこの2つのパスを差し替える。
  const soundSources={metal:'sounds/bigdoor.mp3',alarm:'sounds/alert.mp3'};
  const metal=new Audio(soundSources.metal),echo=new Audio(soundSources.metal),alarm=new Audio(soundSources.alarm);
  metal.preload=echo.preload=alarm.preload='auto';metal.volume=.6;echo.volume=.23;echo.playbackRate=.7;alarm.volume=.3;alarm.loop=true;
  const startSound=new Audio('sounds/startsound.mp3');startSound.preload='auto';startSound.volume=.7;
  let active=false,token=0,frame=null,finish=null,ownsDialogue=false,suspendedBgm=false;
  let symbol=0,lighting=0,alarmGlow=0,clock=0,phase='idle';
  const steps=[
    {speaker:0,text:'ねえ、二人とも。ちゃんとついてきてる？'},
    {speaker:1,text:'すぐ隣にいるよ。'},
    {speaker:0,text:'よかった。暗すぎて、二人の顔も見えないよ。'},
    {speaker:2,text:'この先は行き止まりかしら。'},
    {speaker:1,text:'もう少し進んでみよう。何かあるかもしれない。'},
    {effect:'metal'},
    {speaker:0,text:'ひゃっ！　今の何！？'},
    {speaker:1,text:'何かが動いたみたいね。'},
    {speaker:0,text:'でも、何も見えないよ……。'},
    {effect:'fermata'},
    {speaker:0,text:'わっ！　何これ！？'},
    {speaker:1,text:'音楽記号……？'},
    {speaker:0,text:'こんなに大きいの、初めて見たよ！'},
    {speaker:2,text:'二人とも、少し下がって。'},
    {speaker:0,text:'え？　どうして？'},
    {effect:'lights'},
    {speaker:0,text:'まぶしっ！'},
    {speaker:1,text:'これは……機械？こんなの、当時の技術で作れるわけない。'},
    {speaker:0,text:'ここ、遺跡の中なのに？誰が作ったの？'},
    {speaker:2,text:'……きっと、教団じゃないかしら。'},
    {speaker:0,text:'しっ、静かに。裏から、誰かの話し声が聞こえる。'},
    {voice:true,text:'例の装置、準備は進んでいるのか？'},
    {voice:true,text:'ああ。予定どおり稼働できるはずだ。'},
    {voice:true,text:'だが、本当に動かすつもりなのか？犠牲者が出るかもしれないんだぞ。'},
    {voice:true,text:'必要な犠牲だ。'},
    {speaker:0,text:'えっ……今、犠牲って……。'},
    {speaker:1,text:'あの装置のことを話してるのかな……。'},
    {speaker:2,text:'二人とも、静かに。まだ近くにいる。'},
    {effect:'alarm'},
    {system:true,text:'侵入者を確認。排除せよ。'},
    {speaker:0,text:'し、侵入者って、私たち！？'},
    {speaker:1,text:'まずい！　見つかったんだ！'},
    {speaker:2,text:'引き返すわよ！　急いで！'},
    {speaker:1,text:'ブレイカ、こっち！　来た道を戻ろう！'},
    {speaker:0,text:'う、うん！'}
  ];
  const camera={eye:[125,55,-760],target:[0,440,130],focal:1000};
  const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n)};
  const forward=unit(sub(camera.target,camera.eye)),right=unit(cross([0,1,0],forward)),up=cross(forward,right);
  function cameraPoint(point){const p=sub(point,camera.eye);return[dot(p,right),dot(p,up),dot(p,forward)];}
  function screen(p){return[500+p[0]*camera.focal/p[2],340-p[1]*camera.focal/p[2]];}
  function project(point){const p=cameraPoint(point);return p[2]>=30?screen(p):null;}
  function clipped(points){
    const input=points.map(cameraPoint),out=[];
    for(let i=0;i<input.length;i++){
      const a=input[i],b=input[(i+1)%input.length],inside=a[2]>=30,next=b[2]>=30;
      if(inside)out.push(a);
      if(inside!==next){const t=(30-a[2])/(b[2]-a[2]);out.push(a.map((v,j)=>v+(b[j]-v)*t));}
    }
    return out;
  }
  function poly(points,fill,stroke='none',extra=''){
    const out=clipped(points);if(out.length<3)return '';
    const path=out.map((p,i)=>(i?'L':'M')+screen(p).map(v=>v.toFixed(2)).join(' ')).join('')+'Z';
    return '<path d="'+path+'" fill="'+fill+'" stroke="'+stroke+'" '+extra+'/>';
  }
  function line(points,color='#8a9797',width=1,opacity=.5){
    let path='';
    for(let i=1;i<points.length;i++){
      let a=cameraPoint(points[i-1]),b=cameraPoint(points[i]);if(a[2]<30&&b[2]<30)continue;
      if(a[2]<30||b[2]<30){const t=(30-a[2])/(b[2]-a[2]),p=a.map((v,j)=>v+(b[j]-v)*t);if(a[2]<30)a=p;else b=p;}
      path+='M'+screen(a).map(v=>v.toFixed(2)).join(' ')+'L'+screen(b).map(v=>v.toFixed(2)).join(' ');
    }
    return path?'<path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" opacity="'+opacity+'"/>':'';
  }
  function meshFace(mesh,points,base,part,emission=0){
    const center=points[0].map((_,i)=>points.reduce((sum,p)=>sum+p[i],0)/points.length);
    let normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
    const view=unit(sub(camera.eye,center));if(dot(normal,view)<0)normal=normal.map(v=>-v);
    const light=unit([-.55,.9,-.55]),diffuse=Math.max(0,dot(normal,light));
    const halfway=unit(view.map((v,i)=>v+light[i])),specular=Math.pow(Math.max(0,dot(normal,halfway)),22)*72;
    const shade=.18+diffuse*.7+emission;
    const color='rgb('+base.map(c=>Math.min(255,Math.round(c*shade+specular))).join(',')+')';
    mesh.push({points,color,part,depth:cameraPoint(center)[2],front:center[2]<86});
  }
  function cuboid(mesh,x,y,z,w,h,d,base,part){
    const l=x-w/2,r=x+w/2,f=z-d/2,b=z+d/2;
    for(const points of [
      [[l,y,f],[r,y,f],[r,y+h,f],[l,y+h,f]],[[r,y,f],[r,y,b],[r,y+h,b],[r,y+h,f]],
      [[l,y,b],[l,y,f],[l,y+h,f],[l,y+h,b]],[[l,y+h,f],[r,y+h,f],[r,y+h,b],[l,y+h,b]]
    ])meshFace(mesh,points,base,part);
  }
  function tube(mesh,points,radii,base,part,sides=6){
    const rings=points.map((point,i)=>{
      const tangent=unit(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]));
      const u=unit(cross(tangent,Math.abs(tangent[2])>.9?[0,1,0]:[0,0,1])),v=cross(tangent,u),r=Array.isArray(radii)?radii[i]:radii;
      return Array.from({length:sides},(_,j)=>point.map((p,k)=>p+(u[k]*Math.cos(j*Math.PI*2/sides)+v[k]*Math.sin(j*Math.PI*2/sides))*r));
    });
    for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++)meshFace(mesh,[rings[i-1][j],rings[i-1][(j+1)%sides],rings[i][(j+1)%sides],rings[i][j]],base,part);
    meshFace(mesh,rings[0],base,part);meshFace(mesh,rings.at(-1),base,part);
  }
  function joint(mesh,[x,y,z],r){
    const belt=[[x-r,y,z],[x,y,z-r],[x+r,y,z],[x,y,z+r]];
    for(let i=0;i<4;i++){
      meshFace(mesh,[[x,y+r,z],belt[i],belt[(i+1)%4]],[110,117,119],'joint');
      meshFace(mesh,[[x,y-r,z],belt[(i+1)%4],belt[i]],[76,87,93],'joint');
    }
  }
  function curve(a,b,c,count=9){return Array.from({length:count},(_,i)=>{const t=i/(count-1),q=1-t;return a.map((v,j)=>v*q*q+2*b[j]*q*t+c[j]*t*t)});}
  function deviceGeometry(){
    const mesh=[];
    // 接地する金属の脊椎と、段々に幅の変わる椎骨。
    tube(mesh,[[0,40,430],[0,450,430],[0,950,370]],[27,39,19],[83,93,100],'spine');
    for(let i=0;i<16;i++)cuboid(mesh,0,65+i*51,420-i*2,75+Math.sin(i/15*Math.PI)*48,20,90,[106,113,115],'vertebra');
    // 肋骨は奥の脊椎から手前へ回り込み、下方の胸郭を覆う。
    for(const side of [-1,1]){
      for(let i=0;i<6;i++){
        const start=[side*25,180+i*65,425],control=[side*(350+i*8),210+i*64,250],end=[side*(185+i*16),105+i*50,60];
        tube(mesh,curve(start,control,end),10+i*.8,[117,126,130],'metal-rib');
        tube(mesh,curve([side*30,start[1]-13,429],[side*250,control[1]-22,245],[end[0]*.9,end[1]-16,70]),3,[113,22,38],'red-tendon',4);
      }
      const leg=[[side*150,240,360],[side*340,145,270],[side*400,15,100]];
      tube(mesh,leg,[37,31,17],[91,102,110],'support-limb');leg.forEach((p,i)=>joint(mesh,p,30-i*5));
      for(let i=0;i<3;i++)tube(mesh,[[side*400,19,100],[side*(410+i*30),5,-20-i*10]],[13,1],[132,138,139],'ground-talons');
      // 厚い胸部装甲。骨格を完全には隠さず、継ぎ目に暗い空洞を残す。
      meshFace(mesh,[[side*25,420,350],[side*225,380,300],[side*180,170,145],[side*30,130,250]],[122,129,131],'chest-plate');
      meshFace(mesh,[[side*225,380,300],[side*275,330,345],[side*205,150,220],[side*180,170,145]],[73,86,96],'chest-bevel');
    }
    // ジャケットのように、上と下から記号を囲い込む二本の金属の腕。
    const raised=[[330,120,365],[520,315,260],[545,640,155],[425,780,105]];
    tube(mesh,raised,[55,44,36,38],[132,137,141],'raised-arm');raised.forEach((p,i)=>joint(mesh,p,44-i*5));
    for(let i=0;i<3;i++){
      const finger=[[425-i*24,780+i*8,100],[355-i*43,824-i*12,48],[292-i*48,738-i*26,-10],[268-i*48,669-i*22,-84]];
      tube(mesh,finger,[24,22,13,.8],[171,170,171],'upper-claw');joint(mesh,finger[1],22);joint(mesh,finger[2],14);
    }
    const lowered=[[-310,115,370],[-520,120,175],[-470,248,20],[-390,278,-28]];
    tube(mesh,lowered,[52,45,34,40],[127,133,139],'lowered-arm');lowered.forEach((p,i)=>joint(mesh,p,43-i*5));
    for(let i=0;i<4;i++){
      const finger=[[-390+i*15,278-i*3,-28],[-315+i*53,307+i*16,-75],[-267+i*46,380+i*24,-108],[-242+i*43,416+i*21,-80]];
      tube(mesh,finger,[23,20,12,.8],[162,165,169],'lower-claw');joint(mesh,finger[1],21);joint(mesh,finger[2],13);
    }
    return mesh.sort((a,b)=>b.depth-a.depth);
  }
  function symbolGeometry(){
    const mesh=[];
    // ジャケットを基準に、滑らかな刃状の弧と球体を維持する。歪みはカメラの遠近だけ。
    const arch=(angle,r,z)=>{
      const taper=Math.pow(Math.max(0,Math.sin(angle)),.62),radius=148+(r-148)*taper;
      return[Math.cos(angle)*radius*2.9,420+Math.sin(angle)*radius*2.1,z];
    };
    for(let i=0;i<72;i++){
      const a=i*Math.PI/72,b=(i+1)*Math.PI/72;
      meshFace(mesh,[arch(a,160,65),arch(b,160,65),arch(b,136,65),arch(a,136,65)],[255,99,117],'arch-front',.72);
      meshFace(mesh,[arch(a,164,78),arch(b,164,78),arch(b,164,155),arch(a,164,155)],[92,13,31],'arch-outer-depth',.07);
      meshFace(mesh,[arch(a,132,155),arch(b,132,155),arch(b,132,78),arch(a,132,78)],[85,10,27],'arch-inner-depth',.08);
      meshFace(mesh,[arch(a,164,78),arch(b,164,78),arch(b,160,65),arch(a,160,65)],[252,184,186],'arch-outer-bevel',.18);
      meshFace(mesh,[arch(a,136,65),arch(b,136,65),arch(b,132,78),arch(a,132,78)],[170,26,48],'arch-inner-bevel',.12);
    }
    for(const angle of [0,Math.PI])meshFace(mesh,[arch(angle,164,78),arch(angle,132,78),arch(angle,132,155),arch(angle,164,155)],[120,16,36],'arch-end');
    const sphere=(latitude,longitude)=>[Math.cos(latitude)*Math.cos(longitude)*40,445+Math.sin(latitude)*40,68+Math.cos(latitude)*Math.sin(longitude)*40];
    for(let i=0;i<14;i++)for(let j=0;j<28;j++){
      const a=-Math.PI/2+i*Math.PI/14,b=-Math.PI/2+(i+1)*Math.PI/14,c=j*Math.PI/14,d=(j+1)*Math.PI/14;
      const points=[sphere(a,c),sphere(a,d),sphere(b,d),sphere(b,c)];
      meshFace(mesh,points,[255,129,145],Math.sin(c)<0?'dot-front':'dot-depth',.65);
    }
    mesh.sort((a,b)=>b.depth-a.depth);
    const silhouette=Array.from({length:73},(_,i)=>arch(i*Math.PI/72,164,63)).concat(Array.from({length:73},(_,i)=>arch(Math.PI-i*Math.PI/72,132,63)));
    return{mesh,silhouette};
  }
  function roomGeometry(){
    let art=poly([[-1000,0,-380],[1000,0,-380],[1000,0,900],[-1000,0,900]],'#0c141c');
    art+=poly([[-1000,0,900],[1000,0,900],[1000,1250,900],[-1000,1250,900]],'#17232e');
    for(const side of [-1,1])art+=poly([[side*1000,0,-380],[side*1000,1250,-380],[side*1000,1250,900],[side*1000,0,900]],'#101c27');
    for(let z=-300;z<900;z+=120)art+=line([[-1000,1,z],[1000,1,z]],'#83908e',1,.18);
    for(let x=-960;x<1000;x+=160)art+=line([[x,1,-380],[x,1,900]],'#83908e',1,.15);
    const mesh=[];
    for(const x of [-880,-700,700,880]){
      cuboid(mesh,x,0,700,48,1200,70,[61,75,87],'room-pillar');
      for(let y=80;y<1200;y+=170)cuboid(mesh,x,y,650,65,12,40,[76,87,91],'pillar-brace');
    }
    for(const x of [-650,-380,380,650]){
      cuboid(mesh,x,70,780,100,560,90,[55,69,80],'vent-column');
      for(let y=110;y<600;y+=33)art+=line([[x-35,y,732],[x+35,y,732]],'#070b10',3,.8);
    }
    cuboid(mesh,0,980,550,1600,40,80,[73,84,92],'overhead-beam');
    for(const x of [-620,-300,0,300,620]){
      cuboid(mesh,x,980,150,90,12,40,[135,147,145],'ceiling-light');
      art+=poly([[x-37,978,128],[x+37,978,128],[x+37,974,128],[x-37,974,128]],'#dde3d6');
    }
    cuboid(mesh,0,0,240,920,24,600,[53,65,76],'foundation');
    return art+mesh.sort((a,b)=>b.depth-a.depth).map(face=>poly(face.points,face.color,'#97a59b22','data-structure="'+face.part+'"')).join('');
  }
  let geometry=null;
  function render(){
    if(!geometry){
      const device=deviceGeometry(),fermata=symbolGeometry();
      const draw=face=>poly(face.points,face.color,'none','data-structure="'+face.part+'"');
      geometry={room:roomGeometry(),back:device.filter(face=>!face.front).map(draw).join(''),front:device.filter(face=>face.front).map(draw).join(''),symbol:fermata.mesh.map(face=>poly(face.points,face.color,'none','data-surface="'+face.part+'"')).join(''),halo:poly(fermata.silhouette,'#c21836')};
    }
    let art='<g class="facility-camera-model" data-eye-height="55" data-projection="three-point">';
    art+='<g class="facility-machinery" opacity="'+lighting+'">'+geometry.room+geometry.back+'</g>';
    art+='<g class="facility-fermata" opacity="'+symbol+'">';
    const glow=reduced ? .65 : .6+Math.sin(clock*.00075)**2*.1;
    art+='<g class="facility-fermata-halo" opacity="'+glow+'" style="filter:blur(20px)">'+geometry.halo+'</g>';
    art+='<g class="facility-fermata-volume" data-depth="90" data-design="jacket-blade" data-composition="low-angle-perspective" style="filter:drop-shadow(0 0 5px #ff8295) drop-shadow(0 0 18px #ed244b)">'+geometry.symbol+'</g></g>';
    art+='<g class="facility-foreground-claws" opacity="'+lighting+'">'+geometry.front+'</g>';
    if(alarmGlow>0){
      const pulse=reduced ? .5 : .35+.3*Math.sin(clock*.0035)**2;
      art+='<g class="facility-warning-lamps" opacity="'+pulse*alarmGlow+'">';
      for(const x of [-700,700])art+=poly([[x-18,670,640],[x+18,670,640],[x+18,700,640],[x-18,700,640]],'#e93b4f');
      art+='</g>';
    }
    scene.innerHTML=art+'</g>';view.dataset.phase=phase;
  }

  function play(sound){sound.currentTime=0;sound.play().catch(error=>console.warn('Passage placeholder sound:',error));}
  function idle(current){
    if(frame!==null)cancelAnimationFrame(frame);frame=null;if(reduced)return;
    function tick(now){if(!active||current!==token)return;clock=now;render();frame=requestAnimationFrame(tick);}
    frame=requestAnimationFrame(tick);
  }
  function animate(duration,current,update){
    if(frame!==null)cancelAnimationFrame(frame);frame=null;
    return new Promise(resolve=>{
      finish=resolve;const start=performance.now();
      function tick(now){
        if(!active||current!==token){finish=null;resolve(false);return;}
        clock=now;const t=Math.min(1,Math.max(0,(now-start)/(reduced?120:duration)));update(t);render();
        if(t<1)frame=requestAnimationFrame(tick);else{frame=null;finish=null;resolve(true);}
      }
      frame=requestAnimationFrame(tick);
    });
  }
  async function effect(name,current){
    phase=name;
    if(name==='metal'){
      play(metal);return animate(850,current,()=>{});
    }
    if(name==='fermata'){
      play(echo);root.SanctuaryAudio?.suspend();suspendedBgm=true;
      return animate(2200,current,t=>{symbol=t*t*(3-2*t);echo.volume=.23*(1-t);});
    }
    if(name==='lights'){
      document.body?.classList?.remove('dark-passage-log');
      return animate(850,current,t=>{
        lighting=Math.min(1,t*5);
        // 点灯と同時に画面全体が白くなり、光が引くにつれて全貌が見える。
        const flash=t<.04?t/.04:Math.max(0,1-(t-.04)/.5)**2;
        wash.style.opacity=String(flash*(reduced ? .12 : 1));
      });
    }
    if(name==='alarm'){
      alarmGlow=1;play(alarm);return animate(550,current,()=>{});
    }
    return true;
  }
  async function run(current){
    if(!await animate(900,current,()=>{})||!active||current!==token)return;
    for(const step of steps){
      if(!active||current!==token)return;
      if(step.effect){if(!await effect(step.effect,current))return;continue;}
      idle(current);ownsDialogue=true;
      const done=await (step.system?root.SanctuaryRoomDialogue.saySystem('警報',[step.text]):step.voice?root.SanctuaryRoomDialogue.saySystem('？？？',['「'+step.text+'」'],{voice:true}):root.SanctuaryRoomDialogue.say(step.speaker,['「'+step.text+'」']));
      if(current===token)ownsDialogue=false;
      if(!done||!active||current!==token)return;
    }
    introSeen=true;
    try{root.localStorage?.setItem?.(seenKey,'complete');}catch(error){console.warn(error);}
    await showPreparation(current);
  }
  async function showPreparation(current){
    hideSkip();
    phase='launching-song48';
    if(!await animate(600,current,t=>{alarm.volume=.3*(1-t);})||!active||current!==token)return;
    alarm.pause();
    if(!await animate(650,current,t=>{wash.style.background='#000';wash.style.opacity=String(t);})||!active||current!==token)return;
    phase='facility-preparation';
    offeredAssistLevel=Math.min(3,facilityAttempts());
    const effects=['一度だけHP1/2で復活','無敵時間を延長','通常ノーツのミスダメージを無効化'];
    $('facilityAssistChoice').hidden=offeredAssistLevel===0;
    $('facilityAssistText').textContent='アシスト：レベル'+offeredAssistLevel+'「'+(effects[offeredAssistLevel-1]||'なし')+'」';
    $('facilityAssistEnabled').checked=offeredAssistLevel>0;
    preparation.hidden=false;
    temporaryKeys.focus?.();
  }
  function skipIntro(event){
    event.stopPropagation();event.preventDefault();
    if(!active||!hasSeenIntro()||phase==='facility-preparation'||phase==='launching-song48')return;
    const current=++token;
    if(frame!==null)cancelAnimationFrame(frame);frame=null;finish?.(false);finish=null;
    if(ownsDialogue){ownsDialogue=false;root.SanctuaryRoomDialogue.close();}
    for(const sound of [metal,echo,alarm]){sound.pause();sound.currentTime=0;}
    if(!suspendedBgm){root.SanctuaryAudio?.suspend();suspendedBgm=true;}
    showPreparation(current);
  }
  for(const button of skipButtons)button.addEventListener('click',skipIntro);
  async function launchFacility(useTemporaryKeys){
    if(!active||phase!=='facility-preparation')return;
    phase='launching-song48';
    const current=token;
    temporaryKeys.disabled=keepKeys.disabled=true;
    preparation.style.animation='none';
    play(startSound);
    if(!await animate(800,current,t=>{preparation.style.opacity=String(1-t);})||!active||current!==token)return;
    let offset=0;
    try{offset=globalThis.UserOffset?globalThis.UserOffset.read('song48'):Number(JSON.parse(localStorage.getItem('rhythmGame')||'{}').userOffsets?.song48)||0;}catch(error){console.warn(error);}
    try{root.localStorage?.setItem?.('glassbeatFacilityAttemptsV1',String(facilityAttempts()+1));}catch(error){console.warn(error);}
    location.href=(globalThis.ChartAccess?.authorize('game.html?song=song48&difficulty=0&bulletChallenge=1&mode=sanctuary&room=facility&userOffset='+offset+(useTemporaryKeys?'&temporaryKeys=dfghj':'')+(!$('facilityAssistChoice').hidden&&$('facilityAssistEnabled').checked?'&facilityAssistLevel='+offeredAssistLevel:'')) || ('game.html?song=song48&difficulty=0&bulletChallenge=1&mode=sanctuary&room=facility&userOffset='+offset+(useTemporaryKeys?'&temporaryKeys=dfghj':'')+(!$('facilityAssistChoice').hidden&&$('facilityAssistEnabled').checked?'&facilityAssistLevel='+offeredAssistLevel:'')));
  }
  temporaryKeys.addEventListener('click',()=>launchFacility(true));
  keepKeys.addEventListener('click',()=>launchFacility(false));

  function stop(){
    hideSkip();active=false;token++;if(frame!==null)cancelAnimationFrame(frame);frame=null;finish?.(false);finish=null;
    if(ownsDialogue){ownsDialogue=false;root.SanctuaryRoomDialogue.close();}
    for(const sound of [metal,echo,alarm,startSound]){sound.pause();sound.currentTime=0;}
    preparation.hidden=true;preparation.style.opacity='';preparation.style.animation='';temporaryKeys.disabled=keepKeys.disabled=false;wash.style.opacity='0';wash.style.background='';document.body?.classList?.remove('dark-passage-log','facility-sequence');
    if(suspendedBgm){suspendedBgm=false;root.SanctuaryAudio?.resume();}
  }
  back.addEventListener('click',()=>{
    if(root.SanctuaryEntryTransition?.active)return;
    const onArrive=()=>{stop();root.SanctuaryRecordRoom.open({explore:true});};
    if(root.SanctuaryEntryTransition)root.SanctuaryEntryTransition.run({onArrive});else onArrive();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const sound of [metal,echo,alarm,startSound])sound.pause();});
  window.addEventListener('pagehide',stop);
  root.SanctuaryDarkPassage={
    createExplorationModel(){return {device:deviceGeometry(),symbol:symbolGeometry().mesh};},
    get active(){return active;},get phase(){return phase;},stop,
    resetProgress(){
      introSeen=false;offeredAssistLevel=0;hideSkip();
      for(const key of [seenKey,'glassbeatFacilityAttemptsV1','glassbeatFacilityFailuresV1']){
        try{root.localStorage?.removeItem?.(key);}catch(error){console.warn(error);}
      }
      $('facilityAssistChoice').hidden=true;$('facilityAssistEnabled').checked=false;
    },
    open(){
      if(root.SanctuaryBetrayalEnding?.complete)return;
      stop();active=true;symbol=0;lighting=0;alarmGlow=0;clock=0;phase='dark';metal.volume=.6;echo.volume=.23;alarm.volume=.3;
      showView('passage');back.hidden=true;for(const button of skipButtons)button.hidden=!hasSeenIntro();document.body?.classList?.add('dark-passage-log','facility-sequence');render();run(token);
    }
  };
})(globalThis);
