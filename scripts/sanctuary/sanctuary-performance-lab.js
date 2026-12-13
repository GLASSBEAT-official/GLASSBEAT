(function(root){
  const view=document.getElementById('performanceLabView'),scene=document.getElementById('performanceLabScene'),hint=document.getElementById('performanceLabHint');
  const doc=document.getElementById('performanceLabDocument'),docTitle=document.getElementById('performanceLabDocumentTitle'),docBody=document.getElementById('performanceLabDocumentBody'),docClose=document.getElementById('performanceLabDocumentClose');
  const keyButton=document.getElementById('performanceLabKeys');
  keyButton.addEventListener('click',()=>{if(active&&!talking&&!doc.open){keys.clear();root.SanctuaryAuth?.showKeys();}});
  const saveKey='glassbeatSanctuaryPerformanceLabV1',camera={x:0,y:170,z:-700,yaw:0,pitch:0};
  let daylight=false;
  let active=false,talking=false,lamp=false,pointer=null,token=0,frame=null,dirty=false,finishDocument=null,state={intro:false,read:[],complete:false},model=[],solidTree=null,solidOrder=[],surfaceLabels=[],emitters=[],lightX=500,lightY=350;
  const keys=new Set(),targets=[
    {id:'device',name:'巨大装置',point:[0,470,-355]},
    {id:'control',name:'操作盤',point:[-310,117,-890]},
    {id:'desk',name:'演奏再開試験　最終報告書',point:[277,77,-696]},
    {id:'transport',name:'演奏制御装置・搬出指示書',point:[346,77,-696]},
    {id:'shelf',name:'資料棚',point:[-570,153,-710]},
    {id:'meter',name:'測定器',point:[360,137,-1040]},
    {id:'schedule',name:'稼働予定表',point:[510,208,-800]}
  ];
  const intro=[[0,'相変わらず真っ暗だね。'],[1,'研究員たちは照明を消していっただろうしね。'],[null,'ブレイカは懐中電灯の明かりをつけた。','light'],[1,'昨日はほとんど何も調べられなかったから、いろいろ見てみよう。']];
  const logs={
    device:[[null,'巨大な装置の中央には、フェルマータの記号が刻まれている。']],
    control:[[0,'さっき研究員さんたちが話してた試験って、これのことだったんだね。'],[1,'試験は無事に終わったみたいね。'],[0,'ねえ、ちょっと動かしてみたら、何のための装置なのかわかるんじゃない？'],[2,'待って、ブレイカ。'],[2,'何のための装置かもわからないのに、下手に動かしたら危険よ。'],[1,'そうね。昨日、研究員たちが犠牲者が出るかもしれないって話してたし。'],[0,'そっか。じゃあ、触らないでおくね。']],
    desk:[[0,'止まった演奏を、もう一度動かすための装置ってこと？'],[1,'きっと、この世界の演奏をってことなんだろうね。'],[2,'でも、この世界の演奏が止まることなんてあるのかしら？']],
    shelf:[[null,'演奏機構に関する研究資料が並んでいる。'],[null,'資料の間に、薄い金属製の板が挟まっている。'],[null,'認証キーⅡを手に入れた。']],
    meter:[],schedule:[
      [0,'見て、本稼働は祝祭当日って書いてあるよ。'],
      [1,'じゃあ、やっぱり明日の祝祭で使うつもりなんだね。'],
      [0,'こんなの、いったい何に使うつもりなんだろう。絶対何か企んでるよ！'],
      [2,'万が一に備えて用意しているだけかもしれないわよ。'],
      [1,'だとしたら、教団は祝祭で何が起こると考えてるんだろうね。'],
      [0,'カノンもいるのに、不安だなあ......。'],
      [1,'ちゃんと調べておかないとね。']
    ]
  };
  const keyAcquiredLogs=[
    [2,'ねえ、二人とも。'],
    [2,'この装置の構造について書かれた資料があるのだけれど、少し調べておきたいの。'],
    [1,'何かわかりそうなの？'],
    [2,'まだ何とも言えないわ。随分と複雑な機構みたい。'],
    [2,'二人は先にほかの場所を調べていてくれるかしら。'],
    [0,'うん、わかった！']
  ];
  const exitLogs=[
    [0,'イザベル？'],
    [2,'ごめんなさい。少し手元が狂ってしまったわ。'],
    [0,'ケガはない？'],
    [2,'ええ、大丈夫よ。'],
    [1,'イザベル、何かわかった？'],
    [2,'ええ。装置がどのように動くのかは、大体わかったわ。'],
    [2,'ただ、何のためにこれほど大掛かりな装置を造ったのかは、まだわからないわね。'],
    [1,'ほかの部屋も調べてみようか。'],
    [0,'うん！']
  ];
  let smashSound=null;
  const completedLogs=[[0,'演奏を再開させる装置かあ。'],[1,'しかも、明日の祝祭で使う予定みたいね。'],[0,'でも、何の演奏を再開させるんだろう？'],[2,'少なくとも、演奏を止めるための装置ではないようね。'],[0,'他の部屋も調べたら、何かわかるかな？'],[1,'そうね。もう少し調べてみようか。']];
  function save(){try{root.localStorage?.setItem(saveKey,JSON.stringify(state));}catch(error){console.warn(error);}}
  function hasFinishedChapter6(){try{return JSON.parse(root.localStorage?.getItem('rhythmGame')||'{}').storyRead?.chapter6_episode13===true;}catch{return false;}}
  const controlEntries=()=>[['最終試験','完了'],['装置状態','正常'],['人工音生成機構','待機中'],['演奏接続','未接続'],['稼働許可','承認済']].map(([name,status])=>[name,daylight?'エラー':status]);
  const owned=()=>root.SanctuaryStorage?.hasFlashlight===true||root.localStorage?.getItem('glassbeatSanctuaryFlashlightV1')==='owned';
  const say=(speaker,text)=>speaker===null?root.SanctuaryRoomDialogue.saySystem('',[text],{narration:true}):root.SanctuaryRoomDialogue.say(speaker,['「'+text+'」']);
  async function conversation(lines,current){for(const [speaker,text,effect]of lines){if(!active||current!==token)return false;if(effect==='light'){lamp=true;render();}if(!await say(speaker,text)||!active||current!==token)return false;}return true;}
  function face(points,color,part='room'){model.push({points,color,part});}
  function box(x,y,z,w,h,d,color,part='room'){
    face([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],color,part);
    face([[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]],color,part);
    face([[x,y,z],[x,y,z+d],[x,y+h,z+d],[x,y+h,z]],'#23343e',part);
    face([[x+w,y,z],[x+w,y,z+d],[x+w,y+h,z+d],[x+w,y+h,z]],'#35474d',part);
    face([[x,y+h,z],[x+w,y+h,z],[x+w,y+h,z+d],[x,y+h,z+d]],'#60706b',part);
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
  function ordered(node,result){
    if(!node)return;const positive=distance([camera.x,camera.y,camera.z],node.plane)>=0;
    ordered(positive?node.back:node.front,result);result.push(...node.same);ordered(positive?node.front:node.back,result);
  }
  function build(){
    const original=root.SanctuaryDarkPassage.createExplorationModel();model=[];surfaceLabels=[];emitters=[];
    // World units are centimetres. The ancient dome is 48m across and 21m high.
    const radius=2400,centerZ=700,segments=48;
    const domePoint=(angle,v)=>[Math.cos(angle)*radius*Math.cos(v),600+1500*Math.sin(v),centerZ+Math.sin(angle)*radius*Math.cos(v)];
    for(let i=0;i<segments;i++){
      const a=i*Math.PI*2/segments,b=(i+1)*Math.PI*2/segments;
      const pa=[Math.cos(a)*radius,0,centerZ+Math.sin(a)*radius],pb=[Math.cos(b)*radius,0,centerZ+Math.sin(b)*radius];
      face([[0,0,centerZ],pa,pb],i%2?'#22343b':'#25383e','shell');
      // Leave an actual opening in the rear dome wall, not a painted-on door.
      const openingA=Math.PI*1.5-Math.asin(110/radius),openingB=Math.PI*1.5+Math.asin(110/radius);
      const cuts=[a,...[openingA,openingB].filter(v=>v>a&&v<b),b];
      for(let k=1;k<cuts.length;k++){
        const lo=cuts[k-1],hi=cuts[k],mid=(lo+hi)/2,bottom=mid>openingA&&mid<openingB?260:0;
        const p=[Math.cos(lo)*radius,centerZ+Math.sin(lo)*radius],q=[Math.cos(hi)*radius,centerZ+Math.sin(hi)*radius];
        face([[p[0],bottom,p[1]],[q[0],bottom,q[1]],[q[0],600,q[1]],[p[0],600,p[1]]],i%2?'#2b3e48':'#30434b','shell');
      }
      for(let j=0;j<(daylight?6:8);j++)face([domePoint(a,j*Math.PI/16),domePoint(b,j*Math.PI/16),domePoint(b,(j+1)*Math.PI/16),domePoint(a,(j+1)*Math.PI/16)],j%2?'#1d303b':'#233944','shell');
      for(const r of [600,1200,1800,2390])face([[Math.cos(a)*r,1,centerZ+Math.sin(a)*r],[Math.cos(b)*r,1,centerZ+Math.sin(b)*r],[Math.cos(b)*(r+3),1,centerZ+Math.sin(b)*(r+3)],[Math.cos(a)*(r+3),1,centerZ+Math.sin(a)*(r+3)]],'#71857944','shell');
    }
    for(let i=0;i<16;i++){
      const angle=(i+.5)*Math.PI/8;
      box(Math.cos(angle)*2310-22,0,centerZ+Math.sin(angle)*2310-22,44,600,44,'#3d5158','dome-column');
      for(let j=0;j<(daylight?9:12);j++){
        const lo=j*Math.PI/24,hi=(j+1)*Math.PI/24;
        face([domePoint(angle-.006,lo),domePoint(angle+.006,lo),domePoint(angle+.006,hi),domePoint(angle-.006,hi)],'#526a70','shell');
      }
    }
    if(daylight){
      // A real circular opening replaces the top two roof rings and matching ribs.
      const rimAngle=6*Math.PI/16;
      for(let i=0;i<segments;i++){const a=i*Math.PI*2/segments,b=(i+1)*Math.PI*2/segments;face([domePoint(a,rimAngle-.008),domePoint(b,rimAngle-.008),domePoint(b,rimAngle),domePoint(a,rimAngle)],'#99a79d','shell');}
      // Thick, broken roof edges frame a distant sky rather than a bright ceiling plane.
      for(let i=0;i<segments;i++){
        const a=i*Math.PI*2/segments,b=(i+1)*Math.PI*2/segments,lo=domePoint(a,rimAngle),next=domePoint(b,rimAngle);
        const high=p=>[p[0]*.96,p[1]+115,centerZ+(p[2]-centerZ)*.96];
        face([lo,next,high(next),high(lo)],i%3?'#495455':'#6e7770','shell');
        if(i%4===0)face([lo,next,[lo[0]*.86,lo[1]-60,centerZ+(lo[2]-centerZ)*.86]],'#465052','shell');
      }
      const skyPoint=(a,v)=>[Math.cos(a)*12500*Math.cos(v),600+12500*Math.sin(v),centerZ+Math.sin(a)*12500*Math.cos(v)];
      // Distant sky panels have changing elevation and blue hue, with clouds on that sky.
      for(let i=0;i<32;i++)for(let j=0;j<6;j++){
        const a=i*Math.PI/16,b=(i+1)*Math.PI/16,v=j*Math.PI/12,w=(j+1)*Math.PI/12;
        const point=(angle,elevation)=>[Math.cos(angle)*14000*Math.cos(elevation),600+14000*Math.sin(elevation),centerZ+Math.sin(angle)*14000*Math.cos(elevation)];
        const t=j/5,r=Math.round(155-104*t),g=Math.round(197-72*t),blue=Math.round(221-39*t);
        face([point(a,v),point(b,v),point(b,w),point(a,w)],'rgb('+r+','+g+','+blue+')','sky');
      }
      for(const [angle,elevation,width] of [[.45,.64,.24],[1.8,.91,.31],[3.15,.73,.22],[4.7,.98,.27]]){
        const points=Array.from({length:36},(_,i)=>{const t=i*Math.PI/18,edge=1+.12*Math.sin(t*5)+.06*Math.cos(t*9);return skyPoint(angle+Math.cos(t)*width*edge,elevation+Math.sin(t)*.035*edge);});
        face(points,'#f1f7f7c4','sky');
      }
      // Daylight shafts and their footprint are world-space geometry, behind equipment.
      face([[-620,1980,440],[510,1980,440],[1160,3,-350],[-160,3,-350]],'#fff1c01a','sunlight');
      face([[-430,1980,570],[370,1980,570],[960,3,-120],[10,3,-120]],'#fff4cd12','sunlight');
      const pool=Array.from({length:48},(_,i)=>{const a=i*Math.PI/24;return [500+Math.cos(a)*720,3,-210+Math.sin(a)*500];});face(pool,'#fff0bc24','sunlight');
    }
    // Retain the original machine mesh, at approximately ten metres high and across.
    const device=[...original.device,...original.symbol],vertices=device.flatMap(f=>f.points);
    const minY=Math.min(...vertices.map(p=>p[1])),height=Math.max(...vertices.map(p=>p[1]))-minY;
    const minX=Math.min(...vertices.map(p=>p[0])),spanX=Math.max(...vertices.map(p=>p[0]))-minX;
    const sx=1000/Math.max(1,spanX),sy=1000/Math.max(1,height);
    if(!daylight){
      box(-580,0,-540,1160,25,650,'#354952');
      for(const f of device)face(f.points.map(([x,y,z])=>[x*sx,(y-minY)*sy,-420+z*sx]),f.color,f.part);
    }else{
      // The former vertical spine now lies along the floor. Whole broken parts are
      // moved as rigid pieces, so their faces stay joined and retain their volume.
      const groups=new Map(),fall=.5*Math.PI,yaw=-.42,cz=Math.cos(yaw),sz=Math.sin(yaw);
      for(const f of device){
        const center=f.points.reduce((a,p)=>a.map((v,i)=>v+p[i]/f.points.length),[0,0,0]);
        if(f.part.startsWith('arch-')&&Math.abs(center[0])<35)continue;
        if(f.part==='metal-rib'&&center[0]>150&&center[1]>260&&center[1]<420)continue;
        const group=f.part.startsWith('arch-')?(center[0]<0?'arch-left':'arch-right'):['raised-arm','upper-claw'].includes(f.part)?'broken-arm':f.part==='lower-claw'?'broken-claw':'body';
        if(!groups.has(group))groups.set(group,[]);
        const points=f.points.map(([x,y,z])=>{const px=x*sx,py=(y-minY)*sy,pz=z*sx;const vertical=py*Math.cos(fall)-pz*Math.sin(fall),along=py*Math.sin(fall)+pz*Math.cos(fall);return [px*cz+along*sz,vertical,-px*sz+along*cz];});
        groups.get(group).push({...f,points});
      }
      const offsets={body:[-70,30,100],'broken-arm':[630,12,40],'broken-claw':[-680,12,240],'arch-left':[-650,18,740],'arch-right':[580,22,850]};
      for(const [group,pieces]of groups){
        const floor=Math.min(...pieces.flatMap(f=>f.points.map(p=>p[1]))),move=offsets[group];
        for(const f of pieces){const color=f.part.startsWith('arch-')?'#602532':f.part==='red-tendon'?'#3c141d':f.color;
          face(f.points.map(([x,y,z])=>[x+move[0],y-floor+move[1],z+move[2]]),color,'wreck-'+group);
        }
      }
      // Crushed support blocks, exposed broken metal and roof rubble surround impact.
      for(let i=0;i<18;i++){
        const angle=i*2.399,radius=450+(i%5)*110,x=Math.cos(angle)*radius,z=650+Math.sin(angle)*radius;
        const w=35+i%4*22,h=18+i%3*17,d=40+i%5*14;
        const start=model.length;box(x,0,z,w,h,d,i%3?'#515c60':'#7a8178','wreck-debris');
        const turn=i*.63,c=Math.cos(turn),sn=Math.sin(turn);
        for(let j=start;j<model.length;j++)model[j].points=model[j].points.map(([px,py,pz])=>[x+(px-x)*c-(pz-z)*sn,py,z+(px-x)*sn+(pz-z)*c]);
      }
      for(let i=0;i<5;i++){const x=-450+i*180,z=400+i%2*450;face([[x,2,z],[x+130,2,z+30],[x+75,110,z+12]],'#343e44','wreck-debris');face([[x+75,110,z+12],[x+130,2,z+30],[x+140,2,z+65]],'#79817c','wreck-debris');}
    }
    // Railings and feed lines separate the small work area from the machine bay.
    for(const x of [-1550,-1250,-950,-650,-350])box(x,0,180,10,95,10,'#6b7d77');
    box(-1550,87,180,1210,7,7,'#738b80');
    for(const x of [-600,-540,-480])box(x,1,200,8,5,500,'#3e5b60');
    // Each furnishing is placed as one object, never classified face by face.
    const layouts={control:[-600,-180,-310,-890],desk:[660,-180,300,-710],shelf:[-800,460,-570,-710],meter:[650,350,360,-1040],schedule:[980,620,510,-800]};
    function researchObject(id,buildObject){
      const start=model.length,labelStart=surfaceLabels.length,emitterStart=emitters.length,layout=layouts[id];buildObject();
      // Shelves and displays face the observer rather than the dome wall.
      const towardX=camera.x-layout[2],towardZ=camera.z-layout[3];
      const angle=id==='desk'?0:id==='schedule'?Math.atan2(-towardZ,-towardX):Math.atan2(towardX,-towardZ),c=Math.cos(angle),s=Math.sin(angle);
      const transform=([x,y,z])=>{const dx=(x-layout[0])*.55*(id==='meter'?1.25:1),dz=(z-layout[1])*.55;return[layout[2]+dx*c-dz*s,y*.65,layout[3]+dx*s+dz*c];};
      for(let i=labelStart;i<surfaceLabels.length;i++)surfaceLabels[i].points=surfaceLabels[i].points.map(transform);
      for(let i=emitterStart;i<emitters.length;i++)emitters[i].points=emitters[i].points.map(transform);
      const vertices=[];
      for(let i=start;i<model.length;i++){
        model[i].points=model[i].points.map(([x,y,z])=>{const dx=(x-layout[0])*.55,dz=(z-layout[1])*.55;return[layout[2]+dx*c-dz*s,y*.65,layout[3]+dx*s+dz*c];});
        model[i].part=model[i].part==='control-overlay'?'research-control-overlay':id==='meter'&&['#a6e9b7','#d8d9a3'].includes(model[i].color)?'research-meter-overlay':'research-'+id;vertices.push(...model[i].points);
      }
      const minX=Math.min(...vertices.map(p=>p[0])),maxX=Math.max(...vertices.map(p=>p[0])),minZ=Math.min(...vertices.map(p=>p[2])),maxZ=Math.max(...vertices.map(p=>p[2]));
      face([[minX-5,.5,minZ-5],[maxX+5,.5,minZ-5],[maxX+5,.5,maxZ+5],[minX-5,.5,maxZ+5]],'#07101466','shell');
    }
    researchObject('control',()=>{
      // A thin inclined panel on an open frame, not a solid cabinet.
      const plane=(x,y,depth=0)=>[x,y,-218+(y-100)*.42+depth];
      face([plane(-750,100),plane(-480,100),plane(-480,255),plane(-750,255)],'#425c5c');
      for(const [x1,y1,x2,y2]of [[-750,100,-480,100],[-480,100,-480,255],[-480,255,-750,255],[-750,255,-750,100]])face([plane(x1,y1),plane(x2,y2),plane(x2,y2,9),plane(x1,y1,9)],'#273e45');
      for(const x of [-730,-510]){box(x,0,-185,12,155,12,'#536b62');box(x-16,0,-220,44,7,100,'#2c4546');}
      const entries=controlEntries();
      entries.forEach(([name,status],i)=>{
        const y=234-i*27;
        face([plane(-739,y-11,-.6),plane(-622,y-11,-.6),plane(-622,y+11,-.6),plane(-739,y+11,-.6)],'#192e35','control-overlay');
        face([plane(-736,y-9,-.8),plane(-625,y-9,-.8),plane(-625,y+9,-.8),plane(-736,y+9,-.8)],'#91a48e','control-overlay');
        face([plane(-615,y-10,-1),plane(-537,y-10,-1),plane(-537,y+10,-1),plane(-615,y+10,-1)],'#192f36','control-overlay');
        face([plane(-610,y-7,-1.3),plane(-542,y-7,-1.3),plane(-542,y+7,-1.3),plane(-610,y+7,-1.3)],'#abb29a','control-overlay');
        const ring=(r,depth)=>Array.from({length:17},(_,j)=>{const a=j*Math.PI/8;return plane(-508+Math.cos(a)*r,y+Math.sin(a)*r,depth);});
        face(ring(10,-1),'#182e36','control-overlay');
        const lampColor=daylight||i===3?'#ff4b4b':'#50ef91';
        face(ring(7,-1.4),lampColor,'control-overlay');emitters.push({points:ring(6,-1.6),color:lampColor});
        for(const [text,x,color]of [[name,-681,'#1c3437'],[status,-576,'#263e3c']])surfaceLabels.push({text,color,size:8,points:[plane(x,y,-1.8),plane(x+1,y,-1.8),plane(x,y-1,-1.8)]});
      });
    });
    researchObject('desk',()=>{
      for(const x of [520,790])for(const z of [-180,-40]){box(x,0,z,14,105,14,'#4d625d');box(x-3,0,z-3,20,3,20,'#293e41');}
      box(500,105,-200,330,12,190,'#777057');
      for(const [centerX,angle]of [[618,.22],[744,-.14]]){
        const paper=(x,z,y=119)=>{const dx=x-centerX,dz=z+155;return[centerX+dx*Math.cos(angle)-dz*Math.sin(angle),y,-155+dx*Math.sin(angle)+dz*Math.cos(angle)];};
        face([paper(centerX-49,-190),paper(centerX+49,-190),paper(centerX+49,-120),paper(centerX-49,-120)],'#f4f3eb');
        for(let i=0;i<5;i++)face([paper(centerX-38,-177+i*9,119.1),paper(centerX+37-i%2*14,-177+i*9,119.1),paper(centerX+37-i%2*14,-176+i*9,119.1),paper(centerX-38,-176+i*9,119.1)],'#899a8e');
      }
      box(525,60,-170,270,8,12,'#53665f');
    });
    researchObject('shelf',()=>{
      for(const y of [20,150,280,410])box(-930,y,385,245,10,180,'#536962');
      for(const x of [-930,-700])for(const z of [385,550])box(x,0,z,12,430,12,'#6c8278');
      if(!root.SanctuaryAuth?.has('device'))face([[-826,207,419],[-755,207,419],[-755,250,419],[-826,250,419]],'#82968c');
      for(let row=0;row<3;row++)for(let i=0;i<7;i++)box(-908+i*29,31+row*130,420,20,85,95,i%2?'#697d6e':'#526a69');
    });
    researchObject('meter',()=>{
      box(545,0,320,220,140,130,'#344f54');box(545,140,320,220,130,55,'#496460');box(562,155,317,185,90,3,'#142d35');
      for(const x of [558,738])box(x,0,330,15,8,100,'#263e44');
      for(let i=0;i<4;i++)box(574+i*28,119,314,18,12,7,i===0?'#7d9e86':'#4b6b6c');
      for(const x of [711,742]){
        const rim=(z,r)=>Array.from({length:17},(_,i)=>{const a=i*Math.PI/8;return[x+Math.cos(a)*r,124+Math.sin(a)*r,z];});
        face(rim(318,12),'#1e343c');face(rim(311,9),'#899d91');
        face([[x-1,124,310.8],[x+1,124,310.8],[x+1,131,310.8],[x-1,131,310.8]],'#2b4649');
      }
      for(let y=80;y<=97;y+=5)face([[570,y,319],[680,y,319],[680,y+1,319],[570,y+1,319]],'#122a33');
      const frequency=48-Math.PI/.35;
      const signal=t=>t<.35?Math.sin(t*frequency):t<.65?0:Math.sin((t-.65)*frequency);
      for(let i=0;i<90;i++){const t=i/90,u=(i+1)/90,x=570+t*168,nx=570+u*168,y=192+signal(t)*23,ny=192+signal(u)*23;face([[x,y-1,316],[nx,ny-1,316],[nx,ny+1,316],[x,y+1,316]],'#a6e9b7');}

    });
    researchObject('schedule',()=>{
      for(const z of [510,710]){box(980,0,z,12,220,12,'#526b62');box(958,0,z-10,55,8,32,'#3e5555');}
      box(985,215,490,12,245,250,'#566f65');face([[982,225,505],[982,450,505],[982,450,725],[982,225,725]],'#c1bda0');
      for(const y of [408,370,335,300,262])face([[981,y,522],[981,y,706],[981,y+1,706],[981,y+1,522]],'#718574');
      for(const [i,text]of ['演奏制御装置　稼働予定','装置組立　完了','動作確認　完了','最終試験　完了','本稼働　祝祭当日'].entries())surfaceLabels.push({text,color:'#2b4540',size:i===0?11:12,points:[[980,i===0?430:385-(i-1)*35,615],[980,i===0?430:385-(i-1)*35,614],[980,(i===0?430:385-(i-1)*35)-1,615]]});
    });
    // Cable runs remain to the side, leaving the central access route unobstructed.
    for(const x of [-600,-590])face([[x,1,-910],[x+3,1,-910],[x+3,1,-570],[x,1,-570]],'#405d5e');
    // An unframed passage mouth leads back to the crystal room.
    face([[-110,0,-1690],[110,0,-1690],[110,0,-2300],[-110,0,-2300]],'#24363c');
    face([[-110,260,-1690],[-110,260,-2300],[110,260,-2300],[110,260,-1690]],'#101e28');
    for(const x of [-110,110])face([[x,0,-1690],[x,260,-1690],[x,260,-2300],[x,0,-2300]],'#243b44');
    face([[-110,0,-2300],[-110,260,-2300],[110,260,-2300],[110,0,-2300]],'#02070d');
    const solids=model.filter(f=>f.part!=='shell'&&f.part!=='sky'&&f.part!=='sunlight'&&!f.part.endsWith('-overlay')).flatMap(f=>Array.from({length:f.points.length-2},(_,i)=>({...f,points:[f.points[0],f.points[i+1],f.points[i+2]]}))).filter(f=>planeOf(f));
    solidTree=partition(solids);solidOrder=[];ordered(solidTree,solidOrder);
  }
  function cameraPoint(p){const dx=p[0]-camera.x,dy=p[1]-camera.y,dz=p[2]-camera.z,c=Math.cos(camera.yaw),s=Math.sin(camera.yaw),depth=dx*s+dz*c,b=camera.pitch;return[dx*c-dz*s,dy*Math.cos(b)-depth*Math.sin(b),depth*Math.cos(b)+dy*Math.sin(b)];}
  function project(p){const q=cameraPoint(p);return q[2]>=20?[500+q[0]*650/q[2],350-q[1]*650/q[2]]:null;}
  function polygon(points,color,extra=''){const input=points.map(cameraPoint),out=[];
    for(let i=0;i<input.length;i++){const a=input[i],b=input[(i+1)%input.length],inside=a[2]>=20,next=b[2]>=20;if(inside)out.push(a);if(inside!==next){const t=(20-a[2])/(b[2]-a[2]);out.push(a.map((v,j)=>v+(b[j]-v)*t));}}
    if(out.length<3)return '';return '<path d="'+out.map((p,i)=>(i?'L':'M')+(500+p[0]*650/p[2]).toFixed(2)+' '+(350-p[1]*650/p[2]).toFixed(2)).join('')+'Z" fill="'+color+'" '+extra+'/>';
  }
  function lit(point){const p=project(point);if(daylight)return !!p;return lamp&&p&&((p[0]-lightX)/230)**2+((p[1]-lightY)/190)**2<1;}
  function render(){
    const shell=model.filter(f=>f.part==='shell').map(f=>({...f,depth:f.points.reduce((n,p)=>n+cameraPoint(p)[2],0)/f.points.length})).sort((a,b)=>b.depth-a.depth);
    let world=[...shell,...model.filter(f=>f.part==='sunlight'),...solidOrder,...model.filter(f=>f.part.endsWith('-overlay'))].map(f=>polygon(f.points,f.color)).join('');
    for(const label of surfaceLabels){
      const [p,u,v]=label.points.map(project);if(!p||!u||!v)continue;
      world+='<text transform="matrix('+(u[0]-p[0])+','+(u[1]-p[1])+','+(v[0]-p[0])+','+(v[1]-p[1])+','+p[0]+','+p[1]+')" font-size="'+label.size+'" text-anchor="middle" dominant-baseline="middle" fill="'+label.color+'">'+label.text+'</text>';
    }
    let art='<defs><radialGradient id="labTorch" gradientUnits="userSpaceOnUse" cx="'+lightX+'" cy="'+lightY+'" r="280"><stop offset="0" stop-color="white"/><stop offset=".6" stop-color="#ddd"/><stop offset="1" stop-color="black"/></radialGradient><mask id="labTorchMask" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="700"><rect width="1000" height="700" fill="url(#labTorch)"/></mask></defs>';
    if(daylight){const sky=model.filter(f=>f.part==='sky').map(f=>({...f,depth:f.points.reduce((n,p)=>n+cameraPoint(p)[2],0)/f.points.length})).sort((a,b)=>b.depth-a.depth).map(f=>polygon(f.points,f.color)).join('');art='<rect width="1000" height="700" fill="#6ca7d1"/><g data-lab-sky="distant">'+sky+'</g><g data-lab-daylight="true">'+world+'</g>';}else{art+='<g opacity=".055">'+world+'</g>';if(lamp)art+='<g mask="url(#labTorchMask)" opacity=".95">'+world+'</g>';}
    for(const emitter of emitters)art+='<g opacity=".9" style="filter:drop-shadow(0 0 4px '+emitter.color+')">'+polygon(emitter.points,emitter.color)+'</g>';
    if(!talking&&!doc.open&&!root.SanctuaryAuth?.visible){
      for(const item of targets){if(!daylight&&(!lamp||(!pointer?.moved&&!keys.size&&!lit(item.point))))continue;if(!project(item.point))continue;const [x,y]=project(item.point),d='M'+x+' '+(y-22)+'L'+(x+22)+' '+y+'L'+x+' '+(y+22)+'L'+(x-22)+' '+y+'Z';art+='<g class="beyond-passage" aria-disabled="false"'+(pointer?.moved||keys.size?' data-guide-moving="true"':'')+'><g class="passage-invitation" style="--invitation-x:'+x+'px;--invitation-y:'+y+'px"><path d="'+d+'" style="animation-delay:-'+((performance.now()%3200)/1000)+'s"/><path d="'+d+'" style="animation-delay:-'+(((performance.now()+2650)%3200)/1000)+'s"/></g></g>';}

    }
    art+=polygon([[-110,0,-1690],[110,0,-1690],[110,260,-1690],[-110,260,-1690]],'transparent','data-lab-return="true" role="button" tabindex="0" aria-label="開いた通路から結晶の部屋へ戻る"');
    scene.innerHTML=art;scene.dataset.roomScale='dome-48m';scene.dataset.machineHeight='10m';dirty=false;
  }
  const table=(rows)=>'<table><tbody>'+rows.map(([a,b])=>'<tr><th>'+a+'</th><td>'+b+'</td></tr>').join('')+'</tbody></table>';
  function graph(){let path='';for(let x=35;x<=745;x+=3){let y=x<280?170-Math.sin((x-35)/20)*65:x<500?170:170-Math.sin((x-500)/20)*65;path+=(x===35?'M':'L')+x+' '+y;}return '<p>試験用演奏機構の測定結果</p><svg viewBox="0 0 800 300" class="lab-waveform" role="img" aria-label="正常な周期信号が停止し、人工音挿入後に再開するグラフ"><path d="M35 65V250H760" fill="none" stroke="#54766a"/><path d="'+path+'" fill="none" stroke="#a4edbd" stroke-width="3"/><path d="M500 65V250" stroke="#d6d8a0" stroke-dasharray="5 5"/><g fill="#b7d4bc" font-size="18"><text x="100" y="40">正常</text><text x="350" y="40">停止</text><text x="620" y="40">再開</text><text x="505" y="280">人工音挿入</text></g></svg>';}
  const documents={
    control:{title:'演奏制御装置 — 稼働状況',get html(){return table(controlEntries());}},
    desk:{title:'演奏再開試験　最終報告書',html:'<h3>【試験目的】</h3><p>停止状態にある演奏機構に対し、人工音の挿入による演奏再開が可能であることを確認する。</p><h3>【試験結果】</h3><p>人工音の挿入後、停止していた演奏機構が次の音へ移行することを確認した。</p><h3>【結論】</h3><p>人工音の挿入による演奏再開は可能である。装置は実用段階に移行できるものと判断する。</p>'},
    meter:{title:'最終試験 — 信号測定記録',html:graph()},
    schedule:{title:'演奏制御装置　稼働予定',html:table([['装置組立','完了'],['動作確認','完了'],['最終試験','完了'],['本稼働','祝祭当日']])}
  };
  const transportInstructions={title:'演奏制御装置・搬出指示書',html:'<p>所定位置への搬出には、本実験室に設置された専用の昇降機構を使用する。搬出後は装置の固定状態及び各制御系統の正常性を確認し、稼働指示があるまで待機すること。</p><p>なお、昇降機構の運用に際しては、装置の落下防止に細心の注意を払うこと。</p><p>装置が昇降路へ落下した場合、自重による中枢機構の損壊は免れない。</p><p>教団研究統括部</p>'};
  function showDocument(item){return new Promise(resolve=>{finishDocument=resolve;docTitle.textContent=item.title;docBody.innerHTML=item.html;doc.showModal();docClose.focus?.();});}
  function closeDocument(done){if(doc.open)doc.close();const resolve=finishDocument;finishDocument=null;resolve?.(done);}
  docClose.addEventListener('click',()=>closeDocument(true));doc.addEventListener('cancel',event=>{event.preventDefault();closeDocument(true);});
  async function maybeComplete(current){if(state.read.length!==6||state.complete)return;if(await conversation(completedLogs,current)){state.complete=true;save();}}
  async function inspect(id){
    if(active&&daylight&&id==='device'&&!talking&&!doc.open)return root.SanctuaryRoomDialogue.saySystem('',['巨大な装置は横倒しになり、折れた腕や記号の破片が床に散乱している。'],{narration:true});
    if(active&&daylight&&id==='control'&&!talking&&!doc.open)return root.SanctuaryRoomDialogue.saySystem('',['すべての信号灯が赤く点灯し、状態表示には「エラー」と表示されている。'],{narration:true});
    if(active&&root.SanctuaryBetrayalEnding?.complete&&(!documents[id]||['control','schedule'].includes(id)))return root.SanctuaryBetrayalEnding.narrate(({device:'巨大な装置の中央には、フェルマータの記号が刻まれている。',control:'最終試験は完了し、装置は正常な状態で待機している。演奏はまだ接続されていない。',desk:'人工音の挿入による演奏再開試験の最終報告書が置かれている。',shelf:'演奏機構に関する研究資料が並んでいる。',meter:'停止した信号が、人工音の挿入後に再び周期的に変化している。',schedule:'装置組立、動作確認、最終試験は完了。本稼働は祝祭当日と記されている。'})[id]||'研究用の設備だ。');
    if(!active||talking||doc.open||root.SanctuaryAuth?.visible||(!lamp&&!daylight))return;const item=targets.find(t=>t.id===id);if(!item)return;
    talking=true;keys.clear();pointer=null;const current=token;render();
    try{
      if(documents[id]&&!['control','schedule'].includes(id)&&!await showDocument(documents[id]))return;
      if(id==='transport'){await showDocument(transportInstructions);return;}
      if(!active||current!==token||root.SanctuaryBetrayalEnding?.complete)return;
      const acquiringKey=id==='shelf'&&!root.SanctuaryAuth?.has('device');
      const lines=id==='shelf'&&!acquiringKey?logs.shelf.slice(0,1):logs[id];
      if(!await conversation(lines,current))return;
      if(id==='shelf'){root.SanctuaryAuth?.collect('device');keyButton.hidden=!!root.SanctuaryAuth?.unlocked;build();}
      if(acquiringKey){
        if(!await conversation(keyAcquiredLogs,current))return;
        state.keyConversationRead=true;save();
      }
      if(!state.read.includes(id)){state.read.push(id);save();}
      await maybeComplete(current);
    }finally{if(active&&current===token){talking=false;render();}}
  }
  async function begin(current){
    talking=true;render();
    try{
      if(daylight)return;
      if(!owned()){await conversation([[0,'暗くて何も見えないね。'],[1,'明かりになるものを探してから戻ってこよう。']],current);return;}
      if(!state.intro){if(!await conversation(intro,current))return;state.intro=true;save();}else lamp=true;
      await maybeComplete(current);
    }finally{if(active&&current===token){talking=false;render();}}
  }
  function returnAt(p){
    const lx=(p[0]-500)/650,ly=(350-p[1])/650,b=camera.pitch,dy=ly*Math.cos(b)+Math.sin(b),depth=-ly*Math.sin(b)+Math.cos(b);
    const dx=lx*Math.cos(camera.yaw)+depth*Math.sin(camera.yaw),dz=-lx*Math.sin(camera.yaw)+depth*Math.cos(camera.yaw);
    if(dz>=-.00001)return false;const t=(-1690-camera.z)/dz;
    return t>0&&Math.abs(camera.x+dx*t)<=110&&camera.y+dy*t>=0&&camera.y+dy*t<=260;
  }
  function pointerPoint(e){const rect=scene.getBoundingClientRect(),scale=Math.max(rect.width/1000,rect.height/700);return[(e.clientX-rect.left-(rect.width-scale*1000)/2)/scale,(e.clientY-rect.top-(rect.height-scale*700)/2)/scale];}
  view.addEventListener('pointerdown',e=>{if(!active||talking||doc.open||root.SanctuaryAuth?.visible||e.target.closest?.('button')||root.SanctuaryEntryTransition?.active||e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0))return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false};view.setPointerCapture(e.pointerId);});
  view.addEventListener('pointermove',e=>{
    if(!active||talking||doc.open||root.SanctuaryAuth?.visible)return;
    if(pointer?.id===e.pointerId){if(!pointer.moved&&Math.hypot(e.clientX-pointer.sx,e.clientY-pointer.sy)<7)return;pointer.moved=true;camera.yaw-=(e.clientX-pointer.x)*.005;camera.pitch=Math.max(-.65,Math.min(1.2,camera.pitch+(e.clientY-pointer.y)*.004));pointer.x=e.clientX;pointer.y=e.clientY;lightX=500;lightY=350;}
    else{[lightX,lightY]=pointerPoint(e);}dirty=true;
  });
  view.addEventListener('pointerup',e=>{
    if(pointer?.id!==e.pointerId)return;const tap=!pointer.moved;pointer=null;dirty=true;if(!tap)return;
    const p=pointerPoint(e);
    if(returnAt(p)){exit();return;}
    const item=targets.filter(t=>lit(t.point)).map(t=>({t,p:project(t.point)})).sort((a,b)=>Math.hypot(p[0]-a.p[0],p[1]-a.p[1])-Math.hypot(p[0]-b.p[0],p[1]-b.p[1])).find(({p:q})=>Math.hypot(p[0]-q[0],p[1]-q[1])<60);if(item)inspect(item.t.id);
  });
  view.addEventListener('pointercancel',()=>{pointer=null});view.addEventListener('lostpointercapture',()=>{pointer=null});
  scene.addEventListener('keydown',e=>{if(e.target.closest?.('[data-lab-return]')&&(e.key==='Enter'||e.code==='Space')){e.preventDefault();exit();}});
  root.addEventListener('keydown',e=>{if(active&&!talking&&!doc.open&&!root.SanctuaryAuth?.visible&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){e.preventDefault();keys.add(e.code);}});
  root.addEventListener('keyup',e=>keys.delete(e.code));root.addEventListener('blur',()=>{keys.clear();pointer=null});
  async function exit(){
    if(!active||talking||doc.open||root.SanctuaryEntryTransition?.active)return;
    const current=token;
    if(state.keyConversationRead&&!state.exitConversationRead&&!root.SanctuaryBetrayalEnding?.complete){
      talking=true;keys.clear();pointer=null;render();
      try{
        if(root.Audio){smashSound??=new root.Audio('sounds/smash.wav');smashSound.volume=1;smashSound.currentTime=0;smashSound.play().catch(error=>console.warn('Smash sound:',error));}
        if(!await conversation(exitLogs,current))return;
        state.exitConversationRead=true;save();
      }finally{if(active&&current===token){talking=false;render();}}
    }
    if(!active||current!==token)return;
    root.SanctuaryEntryTransition.run({onArrive(){stop();root.SanctuaryRecordRoom.open({explore:true});}});
  }
  function tick(now){if(!active)return;if(!talking&&!doc.open&&!root.SanctuaryAuth?.visible&&keys.size){camera.yaw+=(keys.has('ArrowRight')?.018:0)-(keys.has('ArrowLeft')?.018:0);camera.pitch=Math.max(-.65,Math.min(1.2,camera.pitch+(keys.has('ArrowUp')?.015:0)-(keys.has('ArrowDown')?.015:0)));lightX=500;lightY=350;dirty=true;}if(dirty)render();frame=requestAnimationFrame(tick);}
  function stop(){smashSound?.pause();root.SanctuaryAuth?.close();token++;active=false;pointer=null;keys.clear();closeDocument(false);if(talking)root.SanctuaryRoomDialogue?.close();talking=false;if(frame!==null)cancelAnimationFrame(frame);frame=null;}
  root.SanctuaryPerformanceLab={stop,get active(){return active;},open(){stop();try{state=JSON.parse(root.localStorage?.getItem(saveKey)||'null')||{intro:false,read:[],complete:false};if(!Array.isArray(state.read))state.read=[];}catch(error){state={intro:false,read:[],complete:false};}active=true;daylight=hasFinishedChapter6();targets.find(item=>item.id==='device').point=daylight?[-180,180,550]:[0,470,-355];view.dataset.daylight=String(daylight);lamp=false;camera.yaw=0;camera.pitch=0;lightX=500;lightY=350;build();keyButton.hidden=root.SanctuaryAuth?.unlocked||(!root.SanctuaryAuth?.has('desk')&&!root.SanctuaryAuth?.has('device'));root.showView('performanceLab');hint.textContent=daylight?'ドラッグで見まわす　気になるところをタップして調べる　振り返って通路をタップして戻る':'ドラッグで見まわす　明かりを当てて調べる　振り返って通路をタップして戻る';render();frame=requestAnimationFrame(tick);begin(token);}};
})(globalThis);
