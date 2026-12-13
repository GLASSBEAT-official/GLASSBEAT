(function(root){
  const view=document.getElementById('storageView'),canvas=document.getElementById('storageScene'),ctx=canvas.getContext('2d'),guide=document.getElementById('storageGuide');
  const camera={x:-1080,z:0,y:170,veil:0,audioGain:.45,yaw:Math.PI/2},keys=new Set(),faces=[];
  let active=false,frame=null,last=0,pointer=null,held='',travel=false,geometry=null,talking=false,token=0;
  const flashlightKey='glassbeatSanctuaryFlashlightV1';
  function hasFlashlight(){try{return root.localStorage?.getItem(flashlightKey)==='owned';}catch(error){console.warn(error);return false;}}
  const investigationKey='glassbeatSanctuaryStorageInvestigationV1';
  let investigation={read:[],complete:false},eventRunning=false,tween=null,walk=null,walkFade=null,walkTimer=null,walkEndTimer=null;
  function saveInvestigation(){try{root.localStorage?.setItem(investigationKey,JSON.stringify(investigation));}catch(error){console.warn(error);}}
  function finishInvestigation(id,current){
    if(!active||current!==token)return;
    if(!investigation.read.includes(id)){investigation.read.push(id);saveInvestigation();}
    if(investigation.read.length===5&&!investigation.complete&&!eventRunning)researcherEvent(current);
  }
  let walkAudioContext=null,walkGain=null;
  function amplifyWalking(){
    const AudioContext=root.AudioContext||root.webkitAudioContext;
    if(!walk||!AudioContext)return;
    try{if(!walkAudioContext){walkAudioContext=new AudioContext();const source=walkAudioContext.createMediaElementSource(walk);walkGain=walkAudioContext.createGain();walkGain.gain.value=6;source.connect(walkGain);walkGain.connect(walkAudioContext.destination);}walkAudioContext.resume().catch(()=>{});}catch(error){console.warn('Footstep amplification unavailable:',error);}
  }
  function walking(from,to,duration){
    clearWalkTimers();root.SanctuaryAudio?.setBgmDucked?.(true,.65);
    if(!walk){walk=new Audio('sounds/walk.mp3');walk.loop=true;walk.preload='auto';}
    amplifyWalking();
    walk.volume=from;walk.currentTime=0;walk.play().catch(error=>console.warn(error));
    walkFade={from,to,duration,start:performance.now()};
    walkTimer=setInterval(()=>{if(walkFade){const t=Math.max(0,Math.min(1,(performance.now()-walkFade.start)/duration));walk.volume=Math.max(0,Math.min(1,from+(to-from)*t));}},40);
    walkEndTimer=setTimeout(()=>{walk.volume=to;clearWalkTimers();walkFade=null;if(to===0)stopWalking();},duration);
  }
  function clearWalkTimers(){if(walkTimer!==null)clearInterval(walkTimer);if(walkEndTimer!==null)clearTimeout(walkEndTimer);walkTimer=walkEndTimer=null;}
  function stopWalking(){clearWalkTimers();if(eventRunning)root.SanctuaryAudio?.setBgmDucked?.(true,.45);walkFade=null;if(walk){walk.pause();walk.currentTime=0;}}
  function moveCamera(target,duration){
    if(target.yaw!==undefined)target={...target,yaw:camera.yaw+((target.yaw-camera.yaw+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI};
    return new Promise(resolve=>{tween={from:{...camera},target,start:performance.now(),duration,resolve};});
  }
  async function researcherEvent(current){
    eventRunning=true;talking=true;keys.clear();pointer=null;root.SanctuaryRoomDialogue.close();root.SanctuaryAudio?.setBgmDucked?.(true);draw();
    const valid=()=>active&&token===current;
    const say=(speaker,text)=>speaker===null?root.SanctuaryRoomDialogue.saySystem('',[text],{narration:true}):root.SanctuaryRoomDialogue.say(speaker,['「'+text+'」']);
    const lines=[
      [0,'うーん、特に手がかりになりそうなものはないね。'],
      [1,'ここはただの保管室みたいね。もう少し奥まで行ってみようか。'],
      [null,'通路の奥から、複数人の足音が聞こえてきた。'],
      [2,'待って。誰か来るわ。'],
      [0,'えっ！？','approach'],
      [2,'二人とも、木箱の陰に隠れて！','hide'],
      [null,'三人が身を隠すと、二人の研究員が部屋に入ってきた。','arrived'],
      [null,'研究員A「最終試験の方はどうだ？」'],
      [null,'研究員B「ああ、問題ない。あとは測定結果を確認するだけだ。」'],
      [null,'研究員A「そうか。明日は朝から忙しくなるだろうし、それが済んだら今日はもう休もう。」'],
      [null,'研究員B「そうだな。必要なものはこれで全部か？」'],
      [null,'研究員A「ああ、戻ろう。」','leave'],
      [null,'研究員たちは棚からいくつかの物資を取り出し、来た道を戻っていった。','departed'],
      [0,'ふう……見つからなくてよかった。'],
      [1,'最終試験って言ってたね。'],
      [0,'昨日の装置のことかな？'],
      [2,'どうかしら。ただ、まだ奥には大勢の研究員がいるでしょうね。'],
      [2,'明日の祝祭もあることだし、今日はもう帰ったほうがいいんじゃないかしら？'],
      [0,'でも、試験が終わったら休むって言ってたよね？'],
      [0,'それまでここで待ってれば、奥まで行けるんじゃない？'],
      [1,'そうね。今ならここに隠れていられるし。'],
      [2,'わかったわ。ただし、夜になっても人がいるようなら、諦めて帰りましょう。'],
      [0,'うん！']
    ];
    try{
      if(!await moveCamera({x:-1080,z:0,y:170,yaw:Math.PI/2},900)||!valid())return;
      for(const [speaker,text,effect]of lines){
        if(!valid())return;
        if(effect==='arrived')stopWalking();
        if(effect==='approach')walking(.5,1,1800);
        if(effect==='leave')walking(1,0,3400);
        if(!await say(speaker,text)||!valid())return;

        if(effect==='departed')stopWalking();
        if(effect==='hide'){
          if(!await moveCamera({x:-170,z:170,y:170,yaw:Math.PI/2},1100)||!valid())return;
          if(!await moveCamera({x:-170,z:660,y:78,yaw:.9},1300)||!valid())return;
        }

      }
      investigation.complete=true;saveInvestigation();
      await nightSequence(current);
    }finally{if(valid()){stopWalking();root.SanctuaryAudio?.setBgmDucked?.(false);eventRunning=false;talking=false;draw();}}
  }
  async function nightSequence(current){
    const valid=()=>active&&token===current;
    stopWalking();talking=true;keys.clear();draw();
    if(!await moveCamera({veil:1,audioGain:0},1400)||!valid())return;
    root.SanctuaryAudio?.setNight?.(true);
    if(!await moveCamera({},700)||!valid())return;
    if(!await moveCamera({veil:0,audioGain:1},1800)||!valid())return;
    for(const [speaker,text]of [
      [null,'数時間後。'],[0,'ねえ、もう誰もいないのかな？'],[1,'そうね。さっきまで聞こえてた機械の音も止まってる。'],[2,'試験が終わったようね。'],[0,'じゃあ、そろそろ行ってみよう！'],[2,'研究員がいなくなっても、警備装置は動いているはずよ。気をつけてね。'],[0,'うん！']
    ]){
      if(!valid())return;
      const done=await (speaker===null?root.SanctuaryRoomDialogue.saySystem('',[text],{narration:true}):root.SanctuaryRoomDialogue.say(speaker,['「'+text+'」']));
      if(!done||!valid())return;
    }
    if(!await moveCamera({y:170},650)||!valid())return;
    if(!await moveCamera({x:0,z:0,y:170,yaw:Math.PI/2},1500)||!valid())return;
    investigation.nightRead=true;saveInvestigation();updateHint();
  }
  async function resumeNight(current){
    eventRunning=true;talking=true;
    try{await nightSequence(current);}finally{if(active&&current===token){eventRunning=false;talking=false;root.SanctuaryAudio?.setBgmDucked?.(false);draw();}}
  }
  const shelves=[-820,-100,620],crates=[[-900,420],[-620,420],[-900,700],[-40,410],[240,410],[240,680],[900,420]];
  function face(points,color){faces.push({points,color});}
  function shade(color,factor){return '#'+color.slice(1).match(/../g).map(v=>Math.round(parseInt(v,16)*factor).toString(16).padStart(2,'0')).join('');}
  function box(x,y,z,w,h,d,color){
    face([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],color);
    face([[x+w,y,z+d],[x,y,z+d],[x,y+h,z+d],[x+w,y+h,z+d]],color);
    face([[x,y,z+d],[x,y,z],[x,y+h,z],[x,y+h,z+d]],shade(color,.62));
    face([[x+w,y,z],[x+w,y,z+d],[x+w,y+h,z+d],[x+w,y+h,z]],shade(color,.82));
    face([[x,y+h,z],[x+w,y+h,z],[x+w,y+h,z+d],[x,y+h,z+d]],shade(color,1.12));
  }
  function build(){
    faces.length=0;
    face([[-1200,-.5,-850],[1200,-.5,-850],[1200,-.5,850],[-1200,-.5,850]],'#13242b');
    for(let x=-1200;x<1200;x+=150)for(let z=-850;z<850;z+=170)face([[x,0,z],[x+149,0,z],[x+149,0,z+169],[x,0,z+169]],(x/150+Math.floor(z/170))%2?'#233237':'#26363b');
    face([[-1200,480,-850],[1200,480,-850],[1200,480,850],[-1200,480,850]],'#101e25');
    for(const z of [-850.5,850.5])face([[-1200,0,z],[1200,0,z],[1200,480,z],[-1200,480,z]],'#172930');
    for(const z of [-850,850])for(let row=0;row<6;row++)for(let x=-1400;x<1200;x+=200){
      const l=Math.max(-1200,x+(row%2?80:0)),r=Math.min(1200,x+198+(row%2?80:0));
      face([[l,row*80,z],[r,row*80,z],[r,row*80+78,z],[l,row*80+78,z]],z<0?(row%2?'#304247':'#34464a'):'#263b42');
    }
    for(const wallZ of [-849.8,849.8]){
      for(const y of [50,400])face([[-1200,y,wallZ],[1200,y,wallZ],[1200,y+4,wallZ],[-1200,y+4,wallZ]],'#63766b');
      for(let i=0;i<65;i++){
        const x=-1180+(i*173)%2320,y=25+(i*73)%420;
        face([[x,y,wallZ],[x+14,y+2,wallZ],[x+9,y+4,wallZ],[x+2,y+3,wallZ]],'#3c4c4a');
      }
    }
    for(const x of [-1200,1200]){
      const half=x<0?68:140,height=x<0?225:310;
      for(const [lo,hi]of [[-850,-half],[half,850]])face([[x,0,lo],[x,480,lo],[x,480,hi],[x,0,hi]],'#2a3e45');
      face([[x,height,-half],[x,480,-half],[x,480,half],[x,height,half]],'#2a3e45');
      const end=x+(x<0?-180:350);
      face([[end,0,-half],[end,height,-half],[end,height,half],[end,0,half]],'#050e15');
      for(const z of [-half,half])face([[x,0,z],[end,0,z],[end,height,z],[x,height,z]],'#1c3038');
      face([[x,0,-half],[end,0,-half],[end,0,half],[x,0,half]],'#293b3e');
    }
    // Carved bands and recessed diamonds echo the older sanctuary chambers.
    const entryFace=(points,color)=>face(points.map(([y,z])=>[-1198,y,z]),color);
    for(const sign of [-1,1]){
      for(const y of [45,340,370])entryFace([[y,sign*90],[y,sign*840],[y+3,sign*840],[y+3,sign*90]],'#738579');
      for(let z=150;z<820;z+=100){
        entryFace([[100,sign*z],[116,sign*(z+14)],[132,sign*z],[116,sign*(z-14)]],'#536d68');
        entryFace([[108,sign*z],[116,sign*(z+7)],[124,sign*z],[116,sign*(z-7)]],'#a1af8b');
      }
      box(-1197,0,sign<0?-235:210,22,480,25,'#40514f');
      entryFace([[0,sign*75],[240,sign*75],[253,sign*88],[0,sign*88]],'#6d8276');
    }
    entryFace([[230,-88],[245,-88],[245,88],[230,88]],'#6d8276');
    for(const x of [-1100,-400,300,1000]){
      box(x,0,-850,35,480,45,'#40514f');box(x,430,-845,35,50,1690,'#34494a');
    }
    for(const x of shelves){

      for(const dx of [0,280,560])for(const dz of [0,250])box(x+dx,0,-730+dz,12,330,12,'#6d756b');
      for(const y of [20,120,220,320])box(x,y,-730,575,9,265,'#53615a');
      for(let tier=0;tier<3;tier++)for(let i=0;i<5;i++){
        const bx=x+23+i*108,by=30+tier*100;
        box(bx,by,-710,80,65+(i%2)*12,90,i%2?'#6c6954':'#4d605c');
        face([[bx+28,by+16,-619],[bx+49,by+16,-619],[bx+49,by+42,-619],[bx+28,by+42,-619]],'#a8aa8c');
      }
    }
    for(const [x,z] of crates){
      box(x-100,0,z-100,200,160,200,'#69634d');

      for(const dz of [-100.4,100.4])for(let i=1;i<5;i++){
        const bx=x-100+i*40;
        face([[bx,3,z+dz],[bx+1.5,3,z+dz],[bx+1.5,157,z+dz],[bx,157,z+dz]],'#3f4034');
      }
      for(const dz of [-101,101]){
        face([[x-92,8,z+dz],[x-77,8,z+dz],[x+92,148,z+dz],[x+77,148,z+dz]],'#a29772');
        face([[x+77,8,z+dz],[x+92,8,z+dz],[x-77,148,z+dz],[x-92,148,z+dz]],'#9a8d69');
      }
      for(const dx of [-95,83])box(x+dx,0,z-102,12,163,204,'#857b5d');
    }
    // Festival preparations sit on the crate closest to the concealed entrance.
    const propFace=(points,color)=>face(points.map(([x,y,z])=>[x-1800,y,z]),color);
    const propBox=(x,y,z,w,h,d,color)=>box(x-1800,y,z,w,h,d,color);
    propBox(908,160,402,65,12,60,'#667d7b');
    propBox(913,172,407,59,9,51,'#718a85');
    for(const x of [920,940,959])propFace([[x,181.3,410],[x+2,181.3,410],[x+2,181.3,454],[x,181.3,454]],'#9aaf9b');
    // An uneven stack of hand-drawn decoration plans, with no modern printed labels.
    for(let i=0;i<3;i++){
      const x=823+i*3,z=371+i*2,y=161+i*1.5;
      propFace([[x,y,z],[x+77,y,z+3],[x+73,y,z+67],[x-3,y,z+61]],i===2?'#c0b99a':'#8e927e');
    }
    const ink=(x,z,w,d)=>propFace([[x,166,z],[x+w,166,z],[x+w,166,z+d],[x,166,z+d]],'#65746a');
    ink(840,390,43,1.2);ink(840,423,43,1.2);ink(840,390,1.2,34);ink(882,390,1.2,34);
    for(let i=0;i<5;i++){
      const x=847+i*7;
      propFace([[x,166.2,393],[x+4,166.2,399],[x+2,166.2,405],[x-2,166.2,399]],'#7d8067');
    }
    // Transport trolley beside the left end of the storage racks.
    box(-1040,42,-410,170,14,150,'#566661');
    for(const z of [-397,-285]){
      box(-1040,56,z,9,115,9,'#78857b');
      box(-1040,164,z,9,8,115,'#78857b');
    }
    for(const x of [-1015,-895])for(const z of [-400,-280]){
      box(x-5,25,z-6,10,25,12,'#67746c');
      const wheel=(depth,r,color)=>face(Array.from({length:17},(_,i)=>{
        const a=i*Math.PI/8;return[x+Math.cos(a)*r,22+Math.sin(a)*r,depth];
      }),color);
      wheel(z-7,21,'#17282e');wheel(z+7,21,'#17282e');
      wheel(z-7.3,8,'#829086');wheel(z+7.3,8,'#829086');
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8,b=(i+1)*Math.PI/8;
        face([[x+Math.cos(a)*21,22+Math.sin(a)*21,z-7],[x+Math.cos(b)*21,22+Math.sin(b)*21,z-7],[x+Math.cos(b)*21,22+Math.sin(b)*21,z+7],[x+Math.cos(a)*21,22+Math.sin(a)*21,z+7]],'#203239');
      }
    }
    for(const z of [-400,-280])for(let i=0;i<25;i++){
      const x=-860+i*76;
      face([[x,.6,z-2],[x+60,.6,z-2],[x+60,.6,z+2],[x,.6,z+2]],i%3?'#394642':'#414d46');
    }
    if(!hasFlashlight()){
      // A handheld lamp rests on the trolley, with a metal rim and glass lens.
      const ring=(x,r)=>Array.from({length:13},(_,i)=>{const a=i*Math.PI/6;return[x,70+Math.cos(a)*r,-335+Math.sin(a)*r];});
      for(const [start,end,r1,r2]of [[-980,-924,7,7],[-924,-912,7,13],[-912,-905,13,13]]){
        const left=ring(start,r1),right=ring(end,r2);
        for(let i=0;i<12;i++)face([left[i],left[i+1],right[i+1],right[i]],i%3?'#586b65':'#819084');
      }
      face(ring(-904.8,11),'#acccbd');face(ring(-904.5,7),'#648d8c');
      box(-960,77,-338,15,3,6,'#1d343b');
    }
    // A small ledger leans inside the shelf, behind its front edge.
    const ledger=points=>points.map(([x,y,z])=>[-618+(x+618)*.58,129+(y-129)*.58,z-48]);
    face(ledger([[-670,129,-465],[-565,129,-465],[-565,217,-490],[-670,217,-490]]),'#a59a76');
    face(ledger([[-664,134,-463],[-569,134,-463],[-569,212,-485],[-664,212,-485]]),'#d0c5a2');
    face(ledger([[-670,129,-460],[-660,129,-460],[-660,217,-485],[-670,217,-485]]),'#485d59');
    face(ledger([[-648,174,-472],[-585,174,-472],[-585,192,-477],[-648,192,-477]]),'#68776a');
    // Folded festival standard standing beside the shelving.
    box(-370,0,-350,14,370,14,'#827b61');box(-405,0,-380,85,12,75,'#3d4b49');
    const banner=(points,color)=>face(points.map(([z,y])=>[-373,y,z]),color);
    banner([[-345,345],[-175,345],[-175,135],[-260,103],[-345,135]],'#465e66');
    for(const [a,b]of [[-345,-340],[-180,-175]])banner([[a,340],[b,340],[b,140],[a,140]],'#b1a16f');
    banner([[-340,337],[-180,337],[-180,331],[-340,331]],'#b1a16f');
    const emblem=(points,color)=>face(points.map(([z,y])=>[-374,y,z]),color);
    emblem([[-260,293],[-212,240],[-260,183],[-308,240]],'#b9ad7d');
    emblem([[-260,279],[-224,240],[-260,199],[-296,240]],'#465e66');
    emblem([[-263,284],[-257,284],[-257,193],[-263,193]],'#b9ad7d');
    emblem([[-290,237],[-230,237],[-230,243],[-290,243]],'#b9ad7d');
    // Recent conduit and caged lamps are mounted on the ancient stonework.
    box(-1160,365,-830,2300,8,12,'#687d7a');
    for(const x of [-850,-100,650]){
      box(x,305,-826,32,65,28,'#182d35');
      face([[x+5,315,-796],[x+27,315,-796],[x+27,355,-796],[x+5,355,-796]],'#d7d5a2');
      for(const y of [323,340,354])box(x, y,-793,33,3,4,'#6d8178');
    }
    for(let x=-1080;x<1100;x+=180)face([[x,1,-8],[x+75,1,-8],[x+75,1,0],[x,1,0]],'#8f96754d');
  }
  // Split intersecting faces once. Traversing a BSP from the fixed viewpoint avoids
  // walls, beams and shelf boards drawing over nearer objects as the view rotates.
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
  function ordered(node,result){
    if(!node)return;const positive=distance([camera.x,camera.y,camera.z],node.plane)>=0;
    ordered(positive?node.back:node.front,result);result.push(...node.same);ordered(positive?node.front:node.back,result);
  }
  function project(p){const dx=p[0]-camera.x,dz=p[2]-camera.z,c=Math.cos(camera.yaw),s=Math.sin(camera.yaw);return[dx*c+dz*s,p[1]-camera.y,dx*s-dz*c];}
  function draw(){
    const ratio=Math.min(root.devicePixelRatio||1,2),w=view.clientWidth,h=view.clientHeight;
    if(!w||!h)return;if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.fillStyle='#0a171e';ctx.fillRect(0,0,w,h);const focal=Math.min(w*.8,h*1.05);
    const orderedFaces=[];ordered(geometry,orderedFaces);
    const visible=orderedFaces.map(f=>({color:f.color,points:f.points.map(project)}));
    for(const f of visible){const points=[];
      for(let i=0;i<f.points.length;i++){const a=f.points[i],b=f.points[(i+1)%f.points.length],inside=a[2]>=8,next=b[2]>=8;if(inside)points.push(a);if(inside!==next){const t=(8-a[2])/(b[2]-a[2]);points.push(a.map((v,j)=>v+(b[j]-v)*t));}}
      if(points.length<3)continue;ctx.beginPath();points.forEach((p,i)=>{const x=w/2+p[0]*focal/p[2],y=h*.5-p[1]*focal/p[2];i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fillStyle=f.color;ctx.fill();
    }
    const vignette=ctx.createRadialGradient(w/2,h/2,h*.2,w/2,h/2,Math.max(w,h)*.7);vignette.addColorStop(0,'#0000');vignette.addColorStop(1,'#02080dbb');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
    if(camera.veil>0){ctx.fillStyle='rgba(0,0,0,'+camera.veil+')';ctx.fillRect(0,0,w,h);}
    crateMarker(w,h,focal);
  }
  function crateMarker(w,h,focal){
    if(talking||travel||(investigation.nightRead&&hasFlashlight()&&!root.SanctuaryBetrayalEnding?.complete)){guide.innerHTML='';return;}
    let art='';
    for(const item of [
      {center:[-930,175,405],points:[[-930,210,405],[-895,175,405],[-930,140,405],[-965,175,405]]},
      {id:'trolley',center:[-955,105,-270],points:[[-955,150,-270],[-910,105,-270],[-955,60,-270],[-1000,105,-270]]},
      {center:[-620,100,319],points:[[-620,145,319],[-575,100,319],[-620,55,319],[-665,100,319]]},
      {center:[-618,155,-508],points:[[-618,181,-516],[-592,155,-508],[-618,129,-500],[-644,155,-508]]},
      {center:[-377,240,-260],points:[[-377,285,-260],[-377,240,-215],[-377,195,-260],[-377,240,-305]]}
    ]){
      if(investigation.nightRead&&item.id!=='trolley'&&!root.SanctuaryBetrayalEnding?.complete)continue;
      const point=project(item.center),points=item.points.map(project);
      if(point[2]<=8||points.some(p=>p[2]<=8))continue;
      const center=[w/2+point[0]*focal/point[2],h/2-point[1]*focal/point[2]];
      const d=points.map((p,i)=>(i?'L':'M')+(w/2+p[0]*focal/p[2])+','+(h/2-p[1]*focal/p[2])).join('')+'Z';
      art+='<g class="beyond-passage" aria-disabled="false"><g class="passage-invitation" style="--invitation-x:'+center[0]+'px;--invitation-y:'+center[1]+'px"><path d="'+d+'"/><path d="'+d+'"/></g></g>';
    }
    guide.innerHTML='<svg width="100%" height="100%" viewBox="0 0 '+w+' '+h+'" aria-hidden="true">'+art+'</svg>';
  }
  function festivalPropsAt(e){
    const rect=canvas.getBoundingClientRect(),focal=Math.min(rect.width*.8,rect.height*1.05),p=project([-930,175,405]);
    if(p[2]<=8)return false;
    const x=rect.left+rect.width/2+p[0]*focal/p[2],y=rect.top+rect.height/2-p[1]*focal/p[2];
    return Math.abs(e.clientX-x)<55*focal/p[2]&&Math.abs(e.clientY-y)<55*focal/p[2];
  }
  async function inspectFestivalProps(){
    if(root.SanctuaryBetrayalEnding?.complete)return root.SanctuaryBetrayalEnding.narrate('祝祭の飾り付けを描いた図面と、折りたたまれた布が置かれている。');
    if(!active||talking||travel||!root.SanctuaryRoomDialogue)return;
    let completed=false;const current=token;talking=true;keys.clear();draw();
    try{
      if(!await root.SanctuaryRoomDialogue.saySystem('',['祝祭の飾り付けを描いた図面と、折りたたまれた布が置かれている。'],{narration:true})||!active||current!==token)return;
      for(const [speaker,text]of [[0,'これ、明日の祝祭の飾りかな？'],[1,'まだ運び出していないものもあるみたいね。']]){
        if(!active||current!==token)return;
        if(!await root.SanctuaryRoomDialogue.say(speaker,['「'+text+'」']))return;
      }
      completed=true;
    }finally{if(active&&current===token){talking=false;draw();if(completed)finishInvestigation('festival',current);}}
  }
  function trolleyAt(e){
    const rect=canvas.getBoundingClientRect(),focal=Math.min(rect.width*.8,rect.height*1.05),p=project([-955,105,-270]);
    if(p[2]<=8)return false;
    const x=rect.left+rect.width/2+p[0]*focal/p[2],y=rect.top+rect.height/2-p[1]*focal/p[2];
    return Math.abs(e.clientX-x)<65*focal/p[2]&&Math.abs(e.clientY-y)<65*focal/p[2];
  }
  async function inspectTrolley(){
    if(root.SanctuaryBetrayalEnding?.complete)return root.SanctuaryBetrayalEnding.narrate('物資の運搬に使われている台車だ。床には、部屋の奥へと続く車輪の跡が残っている。');
    if(!active||talking||travel||!root.SanctuaryRoomDialogue)return;
    let completed=false;const current=token;talking=true;keys.clear();draw();
    try{
      if(!await root.SanctuaryRoomDialogue.saySystem('',['物資の運搬に使われている台車だ。床には、部屋の奥へと続く車輪の跡が残っている。'],{narration:true})||!active||current!==token)return;
      if(!hasFlashlight()){
        for(const [speaker,text]of [
          [0,'あっ、台車の上に何か置いてあるよ。'],
          [1,'懐中電灯だね。物資を運ぶときに使ってるのかな。'],
          [0,'暗いところを調べるのに使えそう！'],
          [2,'この先でも役に立つかもしれないわ。借りていきましょう。'],
          [null,'懐中電灯を手に入れた。']
        ]){
          if(!active||current!==token)return;
          const done=await(speaker===null?root.SanctuaryRoomDialogue.saySystem('',[text],{narration:true}):root.SanctuaryRoomDialogue.say(speaker,['「'+text+'」']));if(!done)return;
        }
        if(!active||current!==token)return;
        root.localStorage?.setItem(flashlightKey,'owned');build();geometry=partition(faces.filter(f=>planeOf(f)));
      }
      completed=true;
    }
    finally{if(active&&current===token){talking=false;draw();if(completed)finishInvestigation('trolley',current);}}
  }
  function ledgerAt(e){
    const rect=canvas.getBoundingClientRect(),focal=Math.min(rect.width*.8,rect.height*1.05),p=project([-618,155,-508]);
    if(p[2]<=8)return false;
    const x=rect.left+rect.width/2+p[0]*focal/p[2],y=rect.top+rect.height/2-p[1]*focal/p[2];
    return Math.abs(e.clientX-x)<65*focal/p[2]&&Math.abs(e.clientY-y)<65*focal/p[2];
  }
  async function inspectLedger(){
    if(root.SanctuaryBetrayalEnding?.complete)return root.SanctuaryBetrayalEnding.narrate('物資の搬入日時と数量が記録されている。');
    if(!active||talking||travel||!root.SanctuaryRoomDialogue)return;
    let completed=false;const current=token;talking=true;keys.clear();draw();
    try{
      if(!await root.SanctuaryRoomDialogue.saySystem('',['物資の搬入日時と数量が記録されている。'],{narration:true})||!active||current!==token)return;
      for(const [speaker,text]of [[0,'ここ数日で、すごい量の荷物が運び込まれてるみたいだよ。'],[2,'明日の祝祭に向けて、準備を進めているのでしょうね。']]){
        if(!active||current!==token)return;
        if(!await root.SanctuaryRoomDialogue.say(speaker,['「'+text+'」']))return;
      }
      completed=true;
    }finally{if(active&&current===token){talking=false;draw();if(completed)finishInvestigation('ledger',current);}}
  }
  function flagAt(e){
    const rect=canvas.getBoundingClientRect(),focal=Math.min(rect.width*.8,rect.height*1.05),p=project([-377,240,-260]);
    if(p[2]<=8)return false;
    const x=rect.left+rect.width/2+p[0]*focal/p[2],y=rect.top+rect.height/2-p[1]*focal/p[2];
    return Math.abs(e.clientX-x)<65*focal/p[2]&&Math.abs(e.clientY-y)<65*focal/p[2];
  }
  async function inspectFlag(){
    if(root.SanctuaryBetrayalEnding?.complete)return root.SanctuaryBetrayalEnding.narrate('地上でも見かけた教団の紋章が入った旗だ。');
    if(!active||talking||travel||!root.SanctuaryRoomDialogue)return;
    let completed=false;const current=token;talking=true;keys.clear();draw();
    try{
      for(const [speaker,text]of [[0,'あっ、この旗、地上でも見かけたよね。'],[1,'そうね。祝祭の準備に使うものみたい。'],[0,'こんなところにも置いてあるんだね。']]){
        if(!active||current!==token)return;
        if(!await root.SanctuaryRoomDialogue.say(speaker,['「'+text+'」']))return;
      }
      completed=true;
    }finally{if(active&&current===token){talking=false;draw();if(completed)finishInvestigation('flag',current);}}
  }
  function crateAt(e){
    const rect=canvas.getBoundingClientRect(),focal=Math.min(rect.width*.8,rect.height*1.05),p=project([-620,100,319]);
    if(p[2]<=8)return false;
    const x=rect.left+rect.width/2+p[0]*focal/p[2],y=rect.top+rect.height/2-p[1]*focal/p[2];
    return Math.abs(e.clientX-x)<65*focal/p[2]&&Math.abs(e.clientY-y)<65*focal/p[2];
  }
  async function inspectCrate(){
    if(root.SanctuaryBetrayalEnding?.complete)return root.SanctuaryBetrayalEnding.narrate('木箱の中には、金属製の不思議な部品と工具が入っている。');
    if(!active||talking||travel||!root.SanctuaryRoomDialogue)return;
    let completed=false;const current=token;talking=true;keys.clear();draw();
    try{completed=await root.SanctuaryRoomDialogue.saySystem('',['木箱の中には、金属製の不思議な部品と工具が入っている。'],{narration:true});}
    finally{if(active&&current===token){talking=false;draw();if(completed)finishInvestigation('crate',current);}}
  }
  function tick(now){if(!active)return;const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;

    if(tween){const t=Math.min(1,(now-tween.start)/tween.duration),ease=t*t*(3-2*t);for(const k of Object.keys(tween.target))camera[k]=tween.from[k]+(tween.target[k]-tween.from[k])*ease;if(tween.target.audioGain!==undefined)root.SanctuaryAudio?.setBgmDucked?.(true,camera.audioGain);draw();if(t===1){const resolve=tween.resolve;tween=null;resolve(true);}}
    if(!talking&&!travel&&(keys.has('ArrowLeft')||held==='left'))camera.yaw-=dt*1.4;
    if(!talking&&!travel&&(keys.has('ArrowRight')||held==='right'))camera.yaw+=dt*1.4;
    if(keys.size||held)draw();frame=requestAnimationFrame(tick);
  }
  function updateHint(){const hint=view.querySelector?.('.storage-hint');if(hint)hint.textContent=investigation.nightRead&&!root.SanctuaryBetrayalEnding?.complete?'奥の扉をタップして先へ':'ドラッグで見まわす　気になるところをタップして調べる';}
  function enterSecurity(){
    if(!active||talking||travel||!investigation.nightRead)return;
    travel=true;keys.clear();pointer=null;const fromYaw=camera.yaw,fromX=camera.x;
    const turn=((Math.PI/2-fromYaw)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI;
    root.SanctuaryEntryTransition.run({turn(t){camera.yaw=fromYaw+turn*t;draw();},move(t){camera.x=fromX+(1185-fromX)*t;draw();},onArrive(){stop();root.SanctuarySecurity.open({from:'storage'});}});
  }
  function securityDoorAt(e){
    if(!investigation.nightRead)return false;
    const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height,focal=Math.min(w*.8,h*1.05),lx=(e.clientX-rect.left-w/2)/focal,ly=(h*.5-e.clientY+rect.top)/focal;
    const dx=lx*Math.cos(camera.yaw)+Math.sin(camera.yaw),dz=lx*Math.sin(camera.yaw)-Math.cos(camera.yaw);
    if(dx<=.00001)return false;const t=(1200-camera.x)/dx;
    return t>0&&Math.abs(camera.z+dz*t)<140&&camera.y+ly*t>=0&&camera.y+ly*t<310;
  }
  function returnThroughDoor(){
    if(!active||travel||talking)return;travel=true;keys.clear();pointer=null;
    const fromYaw=camera.yaw,turn=(((-Math.PI/2-fromYaw)%(Math.PI*2)+Math.PI*3)%(Math.PI*2))-Math.PI,fromX=camera.x;
    root.SanctuaryEntryTransition.run({
      turn(t){camera.yaw=fromYaw+turn*t;draw();},
      move(t){camera.x=fromX+(-1185-fromX)*t;draw();},
      onArrive(){stop();root.SanctuaryRecordRoom.open({explore:true});}
    });
  }
  function doorAt(e){
    const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height,focal=Math.min(w*.8,h*1.05);
    const lx=(e.clientX-rect.left-w/2)/focal,ly=(h*.5-(e.clientY-rect.top))/focal;
    const dx=lx*Math.cos(camera.yaw)+Math.sin(camera.yaw),dz=lx*Math.sin(camera.yaw)-Math.cos(camera.yaw);
    if(dx>=-.00001)return false;const distance=(-1200-camera.x)/dx,y=170+ly*distance,z=camera.z+dz*distance;
    return distance>0&&Math.abs(z)<68&&y>=0&&y<225;
  }
  view.addEventListener('pointerdown',e=>{if(!active||travel||talking||e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0))return;pointer={id:e.pointerId,x:e.clientX,startX:e.clientX,startY:e.clientY,moved:false};view.setPointerCapture(e.pointerId)});
  view.addEventListener('pointermove',e=>{
    if(pointer?.id!==e.pointerId)return;
    if(!pointer.moved&&Math.hypot(e.clientX-pointer.startX,e.clientY-pointer.startY)<7)return;
    pointer.moved=true;camera.yaw-=(e.clientX-pointer.x)*.005;pointer.x=e.clientX;draw();
  });
  function release(){pointer=null;held='';}
  view.addEventListener('pointerup',e=>{if(pointer?.id!==e.pointerId)return;const tap=!pointer.moved;release();if(tap){if(securityDoorAt(e))enterSecurity();else if(doorAt(e))returnThroughDoor();else if((!investigation.nightRead||root.SanctuaryBetrayalEnding?.complete)&&festivalPropsAt(e))inspectFestivalProps();else if((!investigation.nightRead||!hasFlashlight()||root.SanctuaryBetrayalEnding?.complete)&&trolleyAt(e))inspectTrolley();else if((!investigation.nightRead||root.SanctuaryBetrayalEnding?.complete)&&ledgerAt(e))inspectLedger();else if((!investigation.nightRead||root.SanctuaryBetrayalEnding?.complete)&&flagAt(e))inspectFlag();else if((!investigation.nightRead||root.SanctuaryBetrayalEnding?.complete)&&crateAt(e))inspectCrate();}});
  view.addEventListener('pointercancel',release);view.addEventListener('lostpointercapture',release);
  root.addEventListener('keydown',e=>{if(!active||travel||talking||!['ArrowLeft','ArrowRight'].includes(e.code))return;e.preventDefault();keys.add(e.code)});
  root.addEventListener('resize',()=>{if(active)draw()});
  root.addEventListener('keyup',e=>keys.delete(e.code));root.addEventListener('blur',()=>{keys.clear();release()});
  const introReadKey='glassbeatSanctuaryStorageIntroV1';
  async function introduction(current){
    if(!root.SanctuaryRoomDialogue)return;
    try{if(root.localStorage?.getItem(introReadKey)==='complete'){if(investigation.read.length===5&&!investigation.complete)researcherEvent(current);else if(investigation.complete&&!investigation.nightRead)resumeNight(current);return;}}catch(error){console.warn(error);}
    talking=true;draw();
    try{
      for(const [speaker,text]of [
        [0,'わっ、箱がいっぱいある！'],
        [1,'何かの保管室みたいね。'],
        [0,'でも、ここも昔の遺跡なんだよね？'],
        [1,'置いてあるものは随分新しいね。'],
        [2,'教団が物資の保管場所として利用しているのでしょうね。'],
        [0,'じゃあ、この先にも教団の施設があるのかな？'],
        [1,'その可能性はありそうね。少し調べてみようか。']
      ]){
        if(!active||current!==token)return;
        if(!await root.SanctuaryRoomDialogue.say(speaker,['「'+text+'」'])||!active||current!==token)return;
      }
      try{root.localStorage?.setItem(introReadKey,'complete');}catch(error){console.warn(error);}
    }finally{if(current===token){talking=false;if(active){draw();if(investigation.read.length===5&&!investigation.complete&&!eventRunning)researcherEvent(current);}}}
  }
  function stop(){stopWalking();if(eventRunning)root.SanctuaryAudio?.setBgmDucked?.(false);tween?.resolve(false);tween=null;eventRunning=false;token++;if(talking)root.SanctuaryRoomDialogue?.close();talking=false;active=false;travel=false;keys.clear();release();if(frame!==null)cancelAnimationFrame(frame);frame=null;}
  build();geometry=partition(faces.filter(f=>planeOf(f)));root.SanctuaryStorage={stop,get hasFlashlight(){return hasFlashlight();},get active(){return active;},open({from='crystal'}={}){stop();active=true;try{investigation=JSON.parse(root.localStorage?.getItem(investigationKey)||'null')||{read:[],complete:false};if(!Array.isArray(investigation.read))investigation.read=[];}catch(error){investigation={read:[],complete:false};}build();geometry=partition(faces.filter(f=>planeOf(f)));camera.x=from==='security'?1080:-1080;camera.z=0;camera.y=170;camera.veil=0;camera.audioGain=.45;camera.yaw=from==='security'?-Math.PI/2:Math.PI/2;if(investigation.nightRead){camera.x=0;camera.z=0;}root.showView('storage');updateHint();last=performance.now();draw();frame=requestAnimationFrame(tick);introduction(token);},get camera(){return {...camera};}};
})(globalThis);
