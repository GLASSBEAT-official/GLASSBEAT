(function(root){
  'use strict';
  const view=document.getElementById('glassLabView'),canvas=document.getElementById('glassLabScene'),ctx=canvas.getContext('2d'),guide=document.getElementById('glassLabGuide'),hint=document.getElementById('glassLabHint');
  const saveKey='glassbeatSanctuaryGlassLabV1',camera={x:0,y:166,z:260,yaw:0,pitch:0};
  const renderer=root.SanctuaryGlassRenderer?.create(canvas)||null;
  let active=false,busy=false,travelling=false,token=0,frame=null,pointer=null,clock=0,last=0,phase='idle',progress=0,light=1,orbit=0,recordText=[],recordTitle='',replayStage=null,stallOffset=0,fermataWave=0,projectionOpacity=1,state={intro:false,stage:0,complete:false};
  const keys=new Set(),waiters=new Set();let geometry=[],fallbackTree=null,bgmHeld=false,replaying=false,projectionKey='',projectionStart=0;
  function resumeBgm(){if(bgmHeld){bgmHeld=false;root.SanctuaryAudio?.setBgmDucked?.(false);root.SanctuaryAudio?.resume?.();}}

  const say=(who,text)=>who===null?root.SanctuaryRoomDialogue.saySystem('',[text],{narration:true}):root.SanctuaryRoomDialogue.say(who,['「'+text+'」']);
  const conversations={
    intro:[[0,'ここも研究室みたいだね。真ん中の、何だろう？'],[1,'「演奏均衡観測模型」……。世界の演奏を再現するものみたい。'],[0,'そこのボタンから、研究の記録を再生できそう。']],
    first:[[0,"そっか。世界は、演奏が乱れないように人をガラスに閉じ込めてたんだね。"],[1,"今まで、どうして弱さを抱えている人がガラスになるのかはわからなかったもんね。"],[0,"でも、世界を守るためにガラスに閉じ込められちゃうなんて、なんだか悲しいね。"],[2,"世界にとっては、一人ひとりの事情など関係ないのでしょうね。"]],
    second:[[0,"ガラスを砕いても、弱さがなくなるわけじゃない。そりゃそうだよね。"],[1,"そうみたいね。閉じ込められていた弱さを、外に出しているだけなんだ。"],[0,"でも、「通常は」って書いてあるよね？"],[1,"演奏に影響が出る場合もあるってことなのかな？"]],
    third:[
      [0,"世界の時間が、止まる……？"],
      [0,"ガラスを砕きすぎると、世界が止まっちゃうってこと？"],
      [1,"放出された弱さが、世界の許容できる限界を超えたら、ってことみたいね。"],
      [0,"そんな……。"],
      [0,"私、今までどれだけのガラスを砕いてきたと思う？"],
      [0,"ガラスを見つけるたびに、早く助けてあげなきゃって……。"],
      [0,"それが、みんなのためになるって思ってたのに。"],
      [1,"ブレイカ、あなたが助けた人たちがいることに変わりはないよ。"],
      [0,"でも、私がガラスを砕くたびに、世界は少しずつ止まることに近づいてたのかもしれないんだよ？"],
      [2,"だからといって、ガラスの中に閉じ込められた人たちを見捨てるべきだったとは思わないわ。"],
      [2,"世界のために、誰かが犠牲になり続けなければならないなんて、おかしいでしょう？"],
      [0,"じゃあ、私はどうすればよかったの……？"],
      [1,"だからこそ、ガラスを砕く以外の方法を探してるんじゃない？"],
      [1,"先生が調べていたことも、はじまりの歌も、まだ諦めるには早いよ。"],
      [0,"……そうだね。"],
      [1,"それより、気になることがあるんだけど。"],
      [1,"さっきの装置、フェルマータの記号が刻まれてたよね？"],
      [0,"あっ……。"],
      [1,"やっぱり、世界の演奏を再開させるためのものだったんだね。"],
      [0,"待って。あの装置は、明日の祝祭で使うんだよね？"],
      [0,"あんなにたくさんのガラスを砕いたら……。"],
      [2,"万が一に備えて、世界の演奏を再開させる手段を用意しているのかもしれないわね。"],
      [1,"でも、昨日の研究員は「犠牲は必要だ」って言ってたよね。"],
      [1,"それがどういう意味なのか、まだわかってない。"],
      [0,"明日はカノンも、ケイティ先生もあそこにいるんだよね。"],
      [0,"もう少し奥まで調べよう。"]
    ]
  };
  const recordPages={
    world:['この世界は、ひとつの楽曲である。','すべての生命はそれぞれ固有の音を持ち、','それらが重なり合うことで、','世界の演奏は成り立っている。'],
    weakness:['しかし、人が抱える心の弱さは、','ときにその演奏に乱れをもたらす。'],
    glass:['ガラス化とは、','乱れの原因となる弱さを封じ込め、','演奏の均衡を維持するための、','世界の防御反応である。'],
    release:['砕く歌によってガラス化を解除すると、','封じ込められていた弱さは','再び世界へと放出される。'],
    balance:['通常、その影響は世界の演奏を','妨げるほど大きなものではない。'],
    limit:['しかし、世界に放出された弱さが、','世界の許容できる限界を超えたとき。'],
    stopped:['世界の演奏は均衡を失い、','次の音へと進むことができなくなる。','あらゆる生命の音が永遠に引き延ばされ、','世界の時間そのものが停止する。'],
    fermata:[[{text:'私たちはこれを、「'},{text:'フェルマータ',color:'#ff616d'},{text:'」と呼ぶ。'}]]
  };
  async function showPage(lines,current){
    if(recordText.length&&!await animate(300,current,t=>projectionOpacity=1-t))return false;
    recordTitle='';recordText=lines;projectionOpacity=1;projectionStart=clock;return valid(current);
  }
  function read(){try{const value=JSON.parse(root.localStorage?.getItem(saveKey)||'null');state={intro:value?.intro===true,stage:Math.max(0,Math.min(3,Number(value?.stage)||0)),complete:value?.complete===true};}catch{state={intro:false,stage:0,complete:false};}}
  function save(){root.localStorage?.setItem(saveKey,JSON.stringify(state));}
  const valid=current=>active&&current===token;
  async function conversation(lines,current){if(root.SanctuaryBetrayalEnding?.complete)return valid(current);for(const [who,text,condition]of lines){if(condition==='noesis-revisit'){let visited=false;try{visited=root.localStorage?.getItem('glassbeatSanctuaryNoesisRevisitedV1')==='visited';}catch{}if(!visited)continue;}if(!valid(current)||!await say(who,text)||!valid(current))return false;}return true;}
  function animate(duration,current,update){return new Promise(resolve=>{const job={start:clock,duration,current,update,resolve};waiters.add(job);update(0);});}
  function face(points,color){geometry.push({points,color});}
  function box(x,y,z,w,h,d,color){
    const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
    face([[a,y,c],[b,y,c],[b,y+h,c],[a,y+h,c]],color);face([[b,y,e],[a,y,e],[a,y+h,e],[b,y+h,e]],color);
    face([[a,y,e],[a,y,c],[a,y+h,c],[a,y+h,e]],color);face([[b,y,c],[b,y,e],[b,y+h,e],[b,y+h,c]],color);
    face([[a,y+h,c],[b,y+h,c],[b,y+h,e],[a,y+h,e]],color);
    face([[a,y,e],[b,y,e],[b,y,c],[a,y,c]],color);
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
  function cylinder(x,y,z,r,h,color,segments=32){
    const top=[],bottom=[];for(let i=0;i<segments;i++){const a=i*Math.PI*2/segments,b=(i+1)*Math.PI*2/segments,p=[x+Math.cos(a)*r,y,z+Math.sin(a)*r],q=[x+Math.cos(b)*r,y,z+Math.sin(b)*r];bottom.push(p);top.push([p[0],y+h,p[2]]);face([p,q,[q[0],y+h,q[2]],[p[0],y+h,p[2]]],color);}face(top,color);face(bottom.reverse(),color);
  }
  function rearWall(a,b,y1,y2,color,z=-1249){face([[a,y1,z],[b,y1,z],[b,y2,z],[a,y2,z]],color);}
  function sideWall(side,lo,hi,y1,y2,color,x=side*679){
    const panel=(a,b,bottom,top)=>{if(b>a&&top>bottom)face([[x,bottom,a],[x,bottom,b],[x,top,b],[x,top,a]],color);};
    if(side<0||y1>=300||hi<=20||lo>=260){panel(lo,hi,y1,y2);return;}
    panel(lo,Math.min(hi,20),y1,y2);panel(Math.max(lo,260),hi,y1,y2);if(y2>300)panel(Math.max(lo,20),Math.min(hi,260),300,y2);
  }
  function build(){
    geometry=[];
    // Continuous mortar surfaces close the room; individual stones sit just inside them.
    face([[-680,0,460],[680,0,460],[680,0,-1250],[-680,0,-1250]],'#303837');
    face([[-680,460,-1250],[680,460,-1250],[680,460,460],[-680,460,460]],'#222e30');
    rearWall(-680,680,0,460,'#3b4543',-1250);
    for(const side of [-1,1])sideWall(side,-1250,460,0,460,'#384340',side*680);
    for(let row=0;row<8;row++){
      const y=row*57.5;
      for(let col=-1;col<10;col++){
        const x=-680+col*160+(row%2?80:0),a=Math.max(-680,x+1),b=Math.min(680,x+159);
        if(b>a)rearWall(a,b,y+1,y+56.5,['#4a5651','#48534f','#46524f'][(row*3+col+10)%3]);
        const z=-1250+col*190+(row%2?95:0),lo=Math.max(-1250,z+1),hi=Math.min(460,z+189);
        if(hi>lo)for(const side of [-1,1])sideWall(side,lo,hi,y+1,y+56.5,['#45514e','#48534f','#424f4c'][(row+col+10)%3]);
      }
    }
    for(let x=-680;x<680;x+=170)for(let z=-1250;z<460;z+=171){const x2=Math.min(x+169,680),z2=Math.min(z+170,460);face([[x+1,.5,z+1],[x2,.5,z+1],[x2,.5,z2],[x+1,.5,z2]],(Math.round((x+680)/170)+Math.round((z+1250)/171))%2?'#3b4540':'#3d4843');}
    // Entrance wall with a real opening and a short, dark connecting passage.
    for(const x of [-400,400])box(x,0,465,560,460,30,'#46524c');box(0,300,465,240,160,30,'#46524c');
    for(const x of [-139,139]){box(x,0,435,35,315,46,'#637061');box(x,0,435,52,18,60,'#75806b');box(x,295,435,52,20,60,'#75806b');}
    box(0,315,435,330,20,46,'#637061');
    face([[-120,0,480],[-120,0,760],[-120,300,760],[-120,300,480]],'#283736');face([[120,0,760],[120,0,480],[120,300,480],[120,300,760]],'#283736');
    face([[-120,0,460],[120,0,460],[120,0,760],[-120,0,760]],'#2d3935');face([[-120,300,480],[-120,300,760],[120,300,760],[120,300,480]],'#172629');face([[-120,0,760],[120,0,760],[120,300,760],[-120,300,760]],'#091418');
    // Narrow pilasters and stone cornices belong to the room, not freestanding pillars.
    for(const side of [-1,1]){
      for(const z of [-1130,-420,340]){box(side*655,0,z,50,405,74,'#556154');box(side*650,0,z,60,20,90,'#66715f');box(side*650,395,z,60,24,90,'#66715f');}
      for(const [a,b]of side>0?[[-1240,20],[260,450]]:[[-1240,450]])box(side*657,55,(a+b)/2,42,12,b-a,'#5b685b');box(side*655,421,-395,48,20,1690,'#566255');
      for(const z of [side>0?-800:-970,-300]){box(side*656,102,z,12,220,4,'#2f423d');box(side*656,212,z,12,4,130,'#2f423d');}
      for(const [a,b]of side>0?[[-1180,20],[260,400]]:[[-1180,400]])box(side*620,32,(a+b)/2,12,10,b-a,'#4b605b');
    }
    for(const z of [-1000,-440,220])box(0,435,z,1290,22,35,'#3c4b46');
    for(const x of [-300,300]){box(x,415,-540,32,20,1100,'#435550');box(x,412,-540,20,3,1050,'#b7c6a5');}
    // Circular observation bench, with an inset dark surface and an independent console.
    cylinder(0,1,-530,112,85,'#344842');cylinder(0,3,-530,137,13,'#263b37');cylinder(0,86,-530,199,22,'#657a6a');cylinder(0,108,-530,188,5,'#233f3b');
    for(let i=0;i<48;i++){const a=i*Math.PI/24,r=193;box(Math.cos(a)*r,110,-530+Math.sin(a)*r,2,1,2,i%4?'#647d6d':'#b1b99a');}
    box(0,0,-260,144,73,96,'#344a44');box(0,1,-260,158,7,110,'#263b36');
    const front=-208,back=-314;
    face([[-84,80,front],[84,80,front],[84,105,back],[-84,105,back]],'#758171');
    face([[-84,73,front],[-84,80,front],[-84,105,back],[-84,73,back]],'#435b50');face([[84,73,back],[84,105,back],[84,80,front],[84,73,front]],'#435b50');
    face([[-70,85,-224],[70,85,-224],[70,101,-296],[-70,101,-296]],'#182f2f');
    for(let i=0;i<3;i++)box(-43+i*43,89,-239,24,5,14,i===0?'#a5bda0':'#6d8170');
    // Workbenches, instruments, labelled sample vessels and drawers sit on their supports.
    for(const x of [-465,465]){
      box(x,86,-690,220,10,490,'#7e8271');for(const dx of [-92,92])for(const dz of [-220,220]){box(x+dx,0,-690+dz,12,86,12,'#51675d');box(x+dx,0,-690+dz,20,4,20,'#263f39');}
      box(x,24,-866,190,50,120,'#4c6256');for(let j=0;j<2;j++){box(x,28+j*24,-803,176,20,4,'#6b7c68');box(x,36+j*24,-798,45,3,4,'#a8b09a');}
      box(x,96,-847,128,70,62,'#536e60');box(x,104,-814,108,49,3,'#173534');
      for(let i=0;i<4;i++){const px=x-65+i*43;cylinder(px,96,-575,13,5,'#b5b69b',12);cylinder(px,101,-575,11,31+i%2*10,'#6d8b7b',12);cylinder(px,132+i%2*10,-575,14,4,'#adb49b',12);box(px,110,-561,13,12,1,'#bfc4a5');}
      box(x+20,96,-712,57,1,72,'#c7c5ad');for(let j=0;j<5;j++)box(x+20,97,-735+j*8,39-j%2*12,.2,1,'#7c8974');
      cylinder(x+65,96,-766,13,8,'#2b433c',16);box(x+65,104,-766,2,10,2,'#a6b49a');
    }
    // A bookcase is a back, side panels and shelves, rather than a solid block hiding its books.
    box(-505,0,-1140,210,260,10,'#3b5248');for(const x of [-607,-403])box(x,0,-1090,10,260,110,'#63705c');
    for(const y of [12,90,168,250]){box(-505,y,-1090,200,7,110,'#79836a');if(y<240)for(let n=0;n<8;n++)box(-590+n*24,y+7,-1095,17,50+n%3*5,72,n%2?'#7e8c70':'#596f61');}
    box(605,0,-180,115,170,100,'#506b5b');for(let i=0;i<3;i++){box(605,9+i*50,-127,103,44,5,'#6d8069');box(605,30+i*50,-122,40,4,5,'#b1b79a');}
    // A pale plaster patch on the ancient wall receives the recorded projection.
    box(0,180,-1235,670,230,12,'#707a65');box(0,175,-1226,690,6,26,'#52694f');
    for(const z of [5,275])box(670,0,z,42,315,30,'#74806b');box(670,306,140,42,22,300,'#74806b');
    face([[680,0,20],[950,0,20],[950,300,20],[680,300,20]],'#293d37');face([[950,0,260],[680,0,260],[680,300,260],[950,300,260]],'#293d37');
    face([[680,0,20],[950,0,20],[950,0,260],[680,0,260]],'#32453c');face([[680,300,20],[680,300,260],[950,300,260],[950,300,20]],'#1c2e30');face([[950,0,20],[950,0,260],[950,300,260],[950,300,20]],'#0a181b');
    box(692,0,31,18,293,18,'#516b60');
    if(renderer)renderer.upload(geometry);else{const triangles=geometry.flatMap(f=>f.points.slice(1,-1).map((p,i)=>({...f,points:[f.points[0],p,f.points[i+2]]})));fallbackTree=partition(triangles.filter(planeOf));}
  }
  function cam(p){const dx=p[0]-camera.x,dz=p[2]-camera.z,c=Math.cos(camera.yaw),s=Math.sin(camera.yaw),dy=p[1]-camera.y,depth=dx*s-dz*c;return[dx*c+dz*s,dy*Math.cos(camera.pitch)+depth*Math.sin(camera.pitch),depth*Math.cos(camera.pitch)-dy*Math.sin(camera.pitch)];}
  function project(p){const q=cam(p);if(q[2]<12)return null;const f=Math.min(view.clientWidth*.8,view.clientHeight*1.05);return[view.clientWidth/2+q[0]*f/q[2],view.clientHeight/2-q[1]*f/q[2]];}
  function clipped(points){let out=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],inside=a[2]>=12,next=b[2]>=12;if(inside)out.push(a);if(inside!==next){const t=(12-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,12]);}}return out;}
  function polygon(points,color){if(renderer){renderer.polygon(points,color);return;}const q=clipped(points.map(cam));if(q.length<3)return;const f=Math.min(view.clientWidth*.8,view.clientHeight*1.05);ctx.beginPath();q.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](view.clientWidth/2+p[0]*f/p[2],view.clientHeight/2-p[1]*f/p[2]));ctx.closePath();ctx.fillStyle=color;ctx.fill();}
  function line(points,color,width=1,glow=0){if(renderer){renderer.line(points,color);return;}const q=points.map(project);ctx.beginPath();let open=false;for(const p of q){if(!p){open=false;continue;}ctx[open?'lineTo':'moveTo'](p[0],p[1]);open=true;}ctx.strokeStyle=color;ctx.lineWidth=width;ctx.shadowColor=color;ctx.shadowBlur=glow;ctx.stroke();ctx.shadowBlur=0;}
  function label(text,p,size,color,reverse=false){if(renderer){renderer.text(text,p,size,color,reverse,Number.isFinite(ctx.globalAlpha)?ctx.globalAlpha:1);return;}const a=project(p),b=project([p[0]+(reverse?-1:1),p[1],p[2]]),c=project([p[0],p[1]-1,p[2]]);if(!a||!b||!c)return;ctx.save();ctx.transform(b[0]-a[0],b[1]-a[1],c[0]-a[0],c[1]-a[1],a[0],a[1]);ctx.font=size+'px "DotGothic16",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(text,0,0);ctx.restore();}
  function richLabel(parts,p,size){
    ctx.save();ctx.font='64px "DotGothic16",sans-serif';const widths=parts.map(part=>ctx.measureText(part.text).width/64*size);ctx.restore();let x=p[0]-widths.reduce((sum,w)=>sum+w,0)/2;
    parts.forEach((part,i)=>{label(part.text,[x+widths[i]/2,p[1],p[2]],size,part.color||'#c7d6ba');x+=widths[i];});
  }
  function ball(p,r,color,alpha=1){if(renderer){renderer.ball(p,r,color,alpha);return;}const q=project(p);if(!q)return;const d=cam(p)[2],radius=r*Math.min(view.clientWidth*.8,view.clientHeight*1.05)/d;ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=12;ctx.beginPath();ctx.arc(q[0],q[1],radius,0,Math.PI*2);ctx.fill();ctx.restore();}
  function model(){
    const time=phase==='frozen'?orbit:phase==='stall'?orbit+stallOffset:clock/2600,glass=phase==='encase'?progress:phase==='sealed'||phase==='many'?1:phase==='release'?1-Math.min(1,progress*2):0;
    const ring=Array.from({length:97},(_,i)=>{const a=i*Math.PI*2/96;return[Math.cos(a)*150,145,-530+Math.sin(a)*125];});line(ring,'#6b9e88',1.3,4);
    if(phase==='frozen'&&fermataWave>0){
      // Concentric annuli lie on the model plane and expand from its true centre.
      const radius=158*fermataWave,fade=Math.min(1,fermataWave*7);
      for(let band=0;band<10;band++){
        const inner=radius*band/10,outer=radius*(band+1)/10;
        const alpha=fade*(.055+.12*band/9);
        for(let segment=0;segment<64;segment++){
          const a=segment*Math.PI/32,b=(segment+1)*Math.PI/32;
          polygon([[Math.cos(a)*inner,147,-530+Math.sin(a)*inner*125/150],[Math.cos(a)*outer,147,-530+Math.sin(a)*outer*125/150],[Math.cos(b)*outer,147,-530+Math.sin(b)*outer*125/150],[Math.cos(b)*inner,147,-530+Math.sin(b)*inner*125/150]],'rgba(208,23,53,'+alpha+')');
        }
      }
      const edge=Array.from({length:97},(_,i)=>{const a=i*Math.PI/48;return[Math.cos(a)*radius,148,-530+Math.sin(a)*radius*125/150];});
      line(edge,'rgba(255,69,88,'+fade*.7+')',1.4,7);
    }
    for(let n=0;n<12;n++){
      const theta=n*Math.PI*2/12+time*.55,x=Math.cos(theta)*150,z=-530+Math.sin(theta)*125,y=151+Math.sin(time*2+n)*5;
      const disturbed=(phase==='disturb'&&n===3)||(phase==='overload');const jitter=disturbed?Math.sin(clock*.025+n)*13:0;
      ball([x,y+jitter,z],3.5,n%3?'#c1e5c9':'#e3d69f');
      const encased=phase==='many'||phase==='overload'?Math.max(0,1-progress*2):n===3?glass:0;
      if(encased>0){polygon([[x,y+21,z],[x-13,y,z-5],[x,y-21,z],[x+9,y,z+7]],'rgba(170,213,207,'+(encased*.16)+')');polygon([[x,y+21,z],[x+13,y,z-5],[x,y-21,z],[x+9,y,z+7]],'rgba(210,237,224,'+(encased*.11)+')');const shell=Array.from({length:7},(_,i)=>{const a=i*Math.PI/3;return[x+Math.cos(a)*13,y+Math.sin(a)*20,z];});line(shell,'rgba(186,222,215,'+encased+')',1.4,5);line([[x-13,y,z],[x,y+20,z],[x+13,y,z],[x,y-20,z],[x-13,y,z]],'rgba(175,214,215,'+encased*.65+')');}
      if((phase==='release'&&n===3)||phase==='overload'){
        for(let k=0;k<7;k++){const distance=progress*(phase==='overload'?140:95),a=k*2.399+n,tint=phase==='overload'?'#d4ad99':'#b2c8bc';const px=x+Math.cos(a)*distance,py=y+Math.sin(a)*distance*.45,pz=z+Math.sin(a+n)*distance;ball([px,py,pz],1.6,tint,Math.max(0,1-progress));if(progress<.65){const size=6*(1-progress);polygon([[px,py+size,pz],[px+size,py-size,pz+size],[px-size,py,pz]],'rgba(194,224,219,'+((1-progress)*.6)+')');}}
      }
    }
    if(phase==='frozen'){
      for(let i=0;i<3;i++)line(ring.map(p=>[p[0]*(1+i*.08),p[1]+i*13,p[2]+(p[2]+530)*i*.08]),'rgba(195,174,147,'+(.3-i*.07)+')',1,3);
    }
  }
  function draw(){
    const w=view.clientWidth,h=view.clientHeight,dpr=Math.min(root.devicePixelRatio||1,2);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    if(renderer)renderer.begin(camera,w,h,dpr,light);else{ctx.fillStyle='#0a1213';ctx.fillRect(0,0,w,h);const visible=[];ordered(fallbackTree,visible);for(const f of visible)polygon(f.points,f.color);}
    label('ガラス化研究室',[0,324,440],15,'#b3ba9f',true);
    label('演奏均衡観測模型',[0,55,-208],9,'#b4c9b2');
    for(const x of [-450,450]){line(Array.from({length:31},(_,i)=>[x-44+i*3,127+Math.sin(i*.45+(phase==='frozen'?orbit*2600:clock)*.001)*9,-811]),'#83ac90',1,2);label('試験記録',[x,152,-811],7,'#a4b5a3');}
    if(!renderer){ctx.fillStyle='rgba(1,8,12,'+(1-light)*.65+')';ctx.fillRect(0,0,w,h);}
    model();
    const projection=recordTitle+JSON.stringify(recordText);if(projection!==projectionKey){projectionKey=projection;projectionStart=clock;}
    if(recordTitle||recordText.length){ctx.save();ctx.globalAlpha=projectionOpacity*Math.min(1,(clock-projectionStart)/650);ctx.shadowColor='#c0dab0';ctx.shadowBlur=2;if(!recordText.length)label(recordTitle,[0,295,-1216],26,'#d5dec1');recordText.forEach((text,i)=>{const p=[0,295+((recordText.length-1)/2-i)*36,-1216];if(Array.isArray(text))richLabel(text,p,22);else label(text,p,22,'#c7d6ba');});ctx.restore();}
    const shade=ctx.createRadialGradient(w*.5,h*.45,h*.1,w*.5,h*.5,Math.max(w,h)*.68);shade.addColorStop(0,'#0000');shade.addColorStop(1,'#0009');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    drawGuide();
  }
  function archiveExplored(){if(root.SanctuaryBetrayalEnding?.complete)return false;try{return JSON.parse(root.localStorage?.getItem('glassbeatSanctuarySecretRecordsV1')||'{}').read>=5;}catch{return false;}}
  function drawGuide(){
    if(busy||travelling||archiveExplored()){guide.innerHTML='';return;}const p=project([0,125,-230]);if(!p){guide.innerHTML='';return;}
    const size=18;const d='M'+p[0]+' '+(p[1]-size)+'L'+(p[0]+size)+' '+p[1]+'L'+p[0]+' '+(p[1]+size)+'L'+(p[0]-size)+' '+p[1]+'Z';
    guide.innerHTML='<svg width="100%" height="100%" aria-hidden="true"><g class="beyond-passage" aria-disabled="false"><g class="passage-invitation" style="--invitation-x:'+p[0]+'px;--invitation-y:'+p[1]+'px"><path style="animation-delay:-'+(clock%3200)+'ms" d="'+d+'"/><path style="animation-delay:-'+((clock+2650)%3200)+'ms" d="'+d+'"/></g></g></svg>';
  }
  function updateHint(){hint.textContent=busy?'':archiveExplored()?'ドラッグで見まわす　扉をタップして移動':state.complete?'ドラッグで見まわす　操作部をタップして記録を再生　右壁の扉をタップして先へ':'ドラッグで見まわす　操作部をタップして記録の続きを再生';}
  function leaveModel(event){
    event?.stopPropagation?.();if(!active||!replaying||document.getElementById('roomDialogue')?.open)return;
    stop();root.SanctuaryGlassLab.open();
  }
  for(const id of ['glassLabLeaveModel','glassLabDialogueLeaveModel'])document.getElementById(id)?.addEventListener('click',leaveModel);
  async function runRecord(){
    if(!active||busy||travelling||archiveExplored()||root.SanctuaryAuth?.visible)return;busy=true;replaying=true;document.body?.classList?.add('glass-lab-playing');pointer=null;keys.clear();const current=token;updateHint();
    let stage=state.complete?(replayStage??0):state.stage;
    try{
      const from={...camera};if(!await animate(1000,current,t=>{const e=t*t*(3-2*t);camera.x=from.x*(1-e);camera.z=from.z+(-40-from.z)*e;camera.yaw=from.yaw*(1-e);camera.pitch=from.pitch*(1-e);}))return;
      for(;stage<3;stage++){
        progress=0;const beforeLight=light;if(!await animate(550,current,t=>light=beforeLight+(.25-beforeLight)*t))return;
        if(stage===0){
          phase='idle';if(!await showPage(recordPages.world,current)||!await animate(8500,current,()=>{}))return;
          phase='disturb';if(!await showPage(recordPages.weakness,current)||!await animate(4500,current,()=>{}))return;
          if(!await showPage(recordPages.glass,current))return;phase='encase';if(!await animate(1800,current,t=>progress=t))return;
          phase='sealed';if(!await animate(6700,current,()=>{}))return;
          if(!await conversation(conversations.first,current))return;
        }else if(stage===1){
          phase='sealed';if(!await showPage(recordPages.release,current)||!await animate(1200,current,()=>{}))return;
          phase='release';if(!await animate(2400,current,t=>progress=t))return;phase='idle';if(!await animate(5400,current,()=>{}))return;
          if(!await showPage(recordPages.balance,current)||!await animate(5400,current,()=>{}))return;
          if(!await conversation(conversations.second,current))return;
        }else{
          phase='many';if(!await showPage(recordPages.limit,current)||!await animate(7000,current,()=>{}))return;
          phase='overload';if(!await animate(2600,current,t=>progress=t))return;
          orbit=clock/2600;stallOffset=0;phase='stall';if(!await showPage(recordPages.stopped,current))return;bgmHeld=true;if(!await animate(7000,current,t=>{stallOffset=1.2*(1-Math.pow(1-t,3));root.SanctuaryAudio?.setBgmDucked?.(true,1-t);}))return;
          // The held instant is not an ending: the model remains suspended on this note.
          if(!await showPage(recordPages.fermata,current))return;orbit+=stallOffset;phase='frozen';fermataWave=0;bgmHeld=true;root.SanctuaryAudio?.suspend?.();
          if(!await animate(4500,current,t=>fermataWave=t*t*(3-2*t)))return;
          if(!await conversation(conversations.third,current))return;
        }
        if(state.complete)replayStage=stage+1;else{state.stage=stage+1;save();}
        if(stage<2&&!root.SanctuaryBetrayalEnding?.complete)break;
      }
      if(stage===3){recordText=[];recordTitle='記録終了';phase='idle';resumeBgm();const startLight=light;if(!await animate(1500,current,t=>light=startLight+(1-startLight)*t))return;
        state.complete=true;replayStage=null;save();recordTitle='';
      }
    }finally{if(valid(current)){busy=false;replaying=false;document.body?.classList?.remove('glass-lab-playing');resumeBgm();updateHint();}}
  }
  async function afterArchive(current,from){
    const key='glassbeatSanctuarySecretRecordsV1';let records;
    try{records=JSON.parse(root.localStorage?.getItem(key)||'{}');}catch{records={};}
    if(from!=='guardian'||!(records.read>=5)||records.returnDialogue===true){await intro(current);return;}
    busy=true;pointer=null;keys.clear();updateHint();
    try{
      if(await conversation([
        [0,'装置を止めたら、すぐにカイのところに行こうね。'],
        [1,'そうね。明日の朝までには、できるだけ多くの人に知らせたいね。'],
        [0,'イザベルも、知り合いの歌い手さんとかいる？'],
        [2,'何人かはいるわ。'],
        [0,'じゃあ、手分けして伝えれば間に合いそうだね！'],
      ],current)){
        records.returnDialogue=true;root.localStorage?.setItem(key,JSON.stringify(records));
      }
    }finally{if(valid(current)){busy=false;updateHint();}}
  }
  async function intro(current){if(state.intro)return;busy=true;updateHint();try{if(await conversation(conversations.intro,current)){state.intro=true;save();}}finally{if(valid(current)){busy=false;updateHint();}}}
  function enterGuardian(){
    if(!active||busy||travelling||root.SanctuaryAuth?.visible||!root.SanctuaryGuardian)return;
    if(!state.complete){const current=token;busy=true;pointer=null;keys.clear();updateHint();conversation([[1,'まずは、この模型をすべて調べよう。']],current).finally(()=>{if(valid(current)){busy=false;updateHint();}});return;}
    travelling=true;pointer=null;keys.clear();const from={...camera},yaw=Math.atan2(680-camera.x,camera.z-140);
    root.SanctuaryEntryTransition.run({turn(t){camera.yaw=from.yaw+Math.atan2(Math.sin(yaw-from.yaw),Math.cos(yaw-from.yaw))*t;},move(t){camera.x=from.x+(730-from.x)*t;camera.z=from.z+(140-from.z)*t;},onArrive(){stop();root.SanctuaryGuardian.open();}});
  }
  function exit(){
    if(!active||busy||travelling||root.SanctuaryAuth?.visible)return;
    travelling=true;pointer=null;keys.clear();const from={...camera};
    const targetYaw=Math.atan2(-from.x,from.z-470);
    const turn=Math.atan2(Math.sin(targetYaw-from.yaw),Math.cos(targetYaw-from.yaw));
    root.SanctuaryEntryTransition.run({
      turn(t){camera.yaw=from.yaw+turn*t;camera.pitch=from.pitch*(1-t);},
      move(t){camera.x=from.x*(1-t);camera.y=from.y+(166-from.y)*t;camera.z=from.z+(470-from.z)*t;},
      onArrive(){stop();root.SanctuarySecurity.open({from:'research'});}
    });
  }
  function tap(event){const rect=canvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top,p=project([0,125,-230]);if(!archiveExplored()&&p&&Math.hypot(x-p[0],y-p[1])<95){runRecord();return;}
    const w=view.clientWidth,h=view.clientHeight,f=Math.min(w*.8,h*1.05),lx=(x-w/2)/f,ly=(h/2-y)/f,depth=ly*Math.sin(camera.pitch)+Math.cos(camera.pitch),dx=lx*Math.cos(camera.yaw)+depth*Math.sin(camera.yaw),dz=lx*Math.sin(camera.yaw)-depth*Math.cos(camera.yaw);
    if(dx>0){const t=(679-camera.x)/dx,yy=camera.y+(ly*Math.cos(camera.pitch)-Math.sin(camera.pitch))*t,z=camera.z+dz*t;if(t>0&&z>20&&z<260&&yy>0&&yy<300){enterGuardian();return;}}
    if(dz>0){const t=(455-camera.z)/dz,yy=camera.y+(ly*Math.cos(camera.pitch)-Math.sin(camera.pitch))*t;if(t>0&&Math.abs(camera.x+dx*t)<120&&yy>0&&yy<300)exit();}}
  view.addEventListener('pointerdown',e=>{if(!active||busy||travelling||root.SanctuaryAuth?.visible||e.target.closest('button')||e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0))return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false};view.setPointerCapture(e.pointerId);});
  view.addEventListener('pointermove',e=>{if(pointer?.id!==e.pointerId)return;if(!pointer.moved&&Math.hypot(e.clientX-pointer.sx,e.clientY-pointer.sy)<7)return;pointer.moved=true;camera.yaw-=(e.clientX-pointer.x)*.004;camera.pitch=Math.max(-.55,Math.min(.5,camera.pitch+(e.clientY-pointer.y)*.003));pointer.x=e.clientX;pointer.y=e.clientY;});
  view.addEventListener('pointerup',e=>{if(pointer?.id!==e.pointerId)return;const click=!pointer.moved;pointer=null;if(click)tap(e);});for(const type of ['pointercancel','lostpointercapture'])view.addEventListener(type,()=>pointer=null);
  root.addEventListener('keydown',e=>{if(!active||busy||travelling||root.SanctuaryAuth?.visible||!['ArrowLeft','ArrowRight'].includes(e.code))return;e.preventDefault();keys.add(e.code);});root.addEventListener('keyup',e=>keys.delete(e.code));root.addEventListener('blur',()=>{pointer=null;keys.clear();});
  function tick(now){if(!active)return;const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;if(!root.SanctuaryAuth?.visible){clock+=dt*1000;for(const job of [...waiters]){if(!valid(job.current)){waiters.delete(job);job.resolve(false);continue;}const t=Math.min(1,(clock-job.start)/job.duration);job.update(t);if(t===1){waiters.delete(job);job.resolve(true);}}if(!busy&&!travelling){if(keys.has('ArrowLeft'))camera.yaw-=dt*1.3;if(keys.has('ArrowRight'))camera.yaw+=dt*1.3;}}draw();frame=requestAnimationFrame(tick);}
  function stop(){replaying=false;document.body?.classList?.remove('glass-lab-playing');const wasActive=active;resumeBgm();active=false;token++;pointer=null;keys.clear();if(frame!==null)cancelAnimationFrame(frame);frame=null;for(const job of waiters)job.resolve(false);waiters.clear();if(wasActive&&busy)root.SanctuaryRoomDialogue?.close();busy=false;travelling=false;}
  function resetBeforeModel(){
    if(!active)return false;
    root.SanctuaryEntryTransition?.cancel?.();root.SanctuaryAuth?.close?.();stop();
    state={intro:true,stage:0,complete:false};save();root.SanctuaryGlassLab.open();return true;
  }
  root.addEventListener('pagehide',stop);
  root.SanctuaryGlassLab={get active(){return active;},get camera(){return{...camera};},get stage(){return state.stage;},resetBeforeModel,stop,open({from,beforeGuardian=false}={}){stop();read();active=true;replayStage=null;phase='idle';progress=0;light=1;clock=0;recordText=[];recordTitle='';projectionOpacity=1;stallOffset=0;camera.x=beforeGuardian?440:from==='guardian'?480:0;camera.y=166;camera.z=beforeGuardian||from==='guardian'?140:260;camera.yaw=beforeGuardian?Math.PI/2:from==='guardian'?-Math.PI/2:0;camera.pitch=0;if(!geometry.length)build();root.showView('glassLab');updateHint();last=performance.now();draw();frame=requestAnimationFrame(tick);afterArchive(token,from);}};
})(globalThis);
