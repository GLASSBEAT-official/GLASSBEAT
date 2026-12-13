(function(root){
  'use strict';
  const view=document.getElementById('guardianView'),canvas=document.getElementById('guardianScene'),ctx=canvas.getContext('2d'),hint=document.getElementById('guardianHint'),guide=document.getElementById('guardianGuide');
  const renderer=root.SanctuaryGlassRenderer.create(canvas),flow=root.SanctuaryGuardianFlow,camera={x:0,y:166,z:210,yaw:0,pitch:0};
  const recordsKey='glassbeatSanctuarySecretRecordsV1';
  const recordConversations=[
    [
      [1,'ねえ、最後の文章を見て。'],
      [1,'フェルマータの発生を防ぐことより、発生させる方法を見つけることを優先するって書いてあるよ。'],
      [0,'えっ？　どうしてそんなことするの？'],
      [2,'発生条件を正確に把握することが、フェルマータへの対策につながるという考え方もあるわ。'],
      [1,'でも、それなら世界の法則を自分たちの意志のもとに置く必要なんてない。'],
      [2,'そうね。この資料だけでは、研究の真意まではわからないわね。'],
      [0,'他の資料も読んでみよう。'],
    ],
    [
      [0,'対象C……カノンのことが書いてある！'],
      [1,'カノンの父親がいなくなった後に、教団が書いた資料みたいね。'],
      [0,'重大な過失って……。'],
      [0,'自分の娘を守ろうとすることの、何がいけないの？'],
      [2,'教団にとっては、研究対象でしかなかったということね。'],
      [1,'待って。カノンの能力についても書いてあるよ。'],
      [0,'維持すべき特性……？　カノンのお父さんが、何年もかけて取り除こうとしていたものなのに。'],
      [0,'あんなに苦しんでいたのに、教団はそれを利用しようとしてるの？'],
      [1,'カノンに蓄積された弱さを放出して、フェルマータを起こそうとしてるんだと思う。'],
      [0,'そんな……。'],
      [2,'だとすると、カノンがあそこにいたのも、偶然ではないのかもしれないわね。'],
      [0,'教団は、カノンだってわかって連れてきたの……？'],
    ],
    [
      [0,'そっか。おじさんは、カノンを守ろうとしてくれたんだね。'],
      [1,'それを無理やり連れてきたのね。'],
      [0,'他人のことなんて何も考えてないくせに、どこが救済なの……。'],
      [2,'実施要領のところを読んでみて。'],
      [1,'集めたガラスを次々に砕いて、最後にカノンのガラスを砕く……。'],
      [0,'じゃあ、明日の祝祭って……。'],
      [1,'フェルマータを起こすためのものだった。そういうことよ。'],
      [2,'本当に、明日なのね。'],
      [0,'歌い手さんたちも、このことを知らないんだよね？'],
      [1,'そうね。私たちも、何も知らずに協力するところだったんだ。'],
      [0,'みんな、ただ人を助けたいと思って集まってるのに……。'],
      [2,'ただ、フェルマータが発生した後には、演奏制御装置を使うとも書いてあるわ。'],
      [2,'世界を停止させたままにするつもりではないようね。'],
      [1,'でも、どうしてわざわざ世界を止める必要があるんだろう？'],
      [0,'それに、あの装置を使ったら犠牲者が出るかもしれないんだよね？'],
    ],
    [
      [0,'数十名の生命の消失……。'],
      [0,'それって、何十人も死んじゃうってことだよね？'],
      [1,'しかも、装置が正常に動いたとしても、だね。'],
      [0,'誰が死んじゃうのかも、わからないんだよね？'],
      [1,'そう書いてあるね。'],
      [0,'じゃあ、カノンも、ケイティ先生も……。せっかくガラスから出られても、死んじゃうかもしれないってこと？'],
      [2,'可能性は……限りなく低いと思うわ。でも、ゼロじゃない。'],
      [1,'それなのに、誰が犠牲になるのか調べる必要すらないって書いてある。'],
      [0,'「一私人の情愛」って、どうして些細なことみたいに言えるの？　死んじゃう人にも、家族や友達がいるんだよ？'],
      [0,'その人が帰ってくるのを、ずっと待ってる人だっているかもしれないのに！'],
      [2,'その人を失った後も、生き続けなければならない人がいるものね。'],
      [2,'残された人がどれほど苦しむのか、考えたこともないのでしょうね。'],
      [1,'そもそも、フェルマータを起こさなければ、そんな犠牲を出す必要もないよね。'],
      [0,'うん。誰かが死んじゃうってわかってるのに、どうしてそこまでするんだろう。'],
    ],
    [
      [0,'神になる……？'],
      [1,'世界の演奏を再開させることが、最終的な目的じゃなかったんだね。'],
      [1,'一度世界の演奏を止めて、自分たちの力で再開させる。それをきっかけに、世界の演奏そのものを支配しようとしてるんだ。'],
      [2,'随分と傲慢な考え方ね。'],
      [0,'でも、世界の演奏を支配して、何がしたいんだろう？'],
      [1,'自分たちが理想とする世界を作りたいんじゃないかな。'],
      [2,'その理想にそぐわない人間がどうなるのかは、考えたくもないわね。'],
      [0,'……。'],
      [0,'ねえ、今日会ったあの子のこと、覚えてる？'],
      [1,'学校に戻った女の子？'],
      [0,'うん。あの子、学校に戻ってもずっと苦しかったって言ってたよね。'],
      [0,'でも、先生たちはあの子が学校に戻れたことを喜んでた。'],
      [0,'あの子がどう思ってるかなんて、気にもしないで。'],
      [2,'あの子が学校に戻ることが、あの子にとっての幸せだと思い込んでいたのでしょうね。'],
      [0,'この資料に書いてあることも、それと同じなんじゃないかな。'],
      [0,'どんなに苦しくても、教団が幸せだって決めたら、それが幸せってことになっちゃうんだよね？'],
      [1,'そうね。その苦しさを訴えたところで、間違っているのは世界じゃなくて、その人のほうだって考えるんだろうね。'],
      [0,'そんなの、あの子がいた学校と何も変わらないじゃん。'],
      [2,'それを世界中の人々に強いるつもりなのね。'],
      [0,'そんな世界になってほしくない。ガラス化はなくなるのかもしれないけど、こんなの息苦しいだけだよ。'],
      [0,'……明日の祝祭、止めなきゃ。'],
      [1,'そうね。私たちに何ができるか考えよう。'],
      [2,'カノンはどうするの？'],
      [0,'えっ？'],
      [2,'祝祭が中止になれば、教団はカノンを別の場所へ移してしまうかもしれないわよ。'],
      [0,'そっか……。'],
      [2,'せめて、カノンや先生を助け出す手段は確保しておきたいわね。'],
      [1,'祝祭で助けてもらうわけにもいかないしね。カノンのガラスを砕くこと自体が危険なんだから。'],
      [0,'やっぱり、ガラスを砕かずに助ける方法を見つけるしかなさそうだね。……自然に戻るってやつを。'],
      [1,'はじまりの歌についても、まだわからないことがたくさんあるからね。'],
      [0,'明日、やっとカノンに会えると思ってたんだけどな。'],
      [2,'ずっと、そのために旅をしてきたものね。'],
      [0,'うん。今日カノンを見つけたとき、本当に嬉しかったんだ。'],
      [0,'今まであったことをいっぱい話して、みんなで一緒に旅をして……。'],
      [0,'明日から、そんなことができるんだって思ってた。'],
      [2,'そうね。'],
      [0,'でも、カノンがガラスから出られさえすれば、それでいいわけじゃないんだよね。'],
      [0,'今日のあの子を見て、そう思ったんだ。'],
      [0,'カノンには、ガラスから出た後も幸せに生きてほしいから。'],
      [1,'だったら、なおさら教団には任せられないね。'],
      [0,'うん。'],
      [0,'それに、カノンに会えるのがもう少し先になったとしても、今まで旅をしてきてよかったって思ってるよ。'],
      [2,'そうなの？'],
      [0,'だって、旅に出なかったら、リラにもイザベルにも会えなかったんだよ？'],
      [0,'知らない場所にもいっぱい行けたし、いろんな人と出会えたし。'],
      [0,'カノンを探すために始めた旅だったけど、それだけじゃなかったんだなって。'],
      [2,'……そうね。'],
      [1,'さて、そろそろ具体的にどうするか考えようか。'],
      [1,'とりあえず、ここの資料を持ち出そう。'],
      [0,'みんなに読んでもらうの？'],
      [1,'うん。カイや他の歌い手たちに読んでもらえば、協力してくれる人もいると思う。'],
      [1,'何も知らずに歌うつもりだった人たちに、真実を伝えないとね。'],
      [0,'そうだ！　さっきの装置も壊しちゃえばいいんじゃない？'],
      [2,'あの装置を？'],
      [0,'うん。世界の演奏を再開させることができなくなったら、教団もフェルマータを起こそうとはしないんじゃないかな。'],
      [2,'でも、あれだけ大きな装置よ。下手に壊そうとすれば、私たちにも危険が及ぶかもしれないわ。'],
      [1,'そうね。まずは動かせなくする方法がないか調べてみよう。'],
      [1,'せっかく警備設備も止めてあるんだし、今のうちにできることはやっておきたいね。'],
      [0,'うん！　研究員さんたちが戻ってくる前に行こう！'],
      [0,'イザベルも手伝ってくれる？'],
      [2,'……。'],
      [2,'まずは、ここを出ましょう。'],
    ],
  ];
  const recordSpots=[[0,130,-420],[290,185,-508],[290,125,-148],[-290,125,-148],[-290,185,-508]];
  const recordDoc=document.getElementById('secretRecordsDocument'),recordTitle=document.getElementById('secretRecordsTitle'),recordBody=document.getElementById('secretRecordsBody'),recordClose=document.getElementById('secretRecordsClose');
  let recordsRead=0,finishRecord=null,availableRecord=0;
  function paintRecord(index){
    const item=root.secretRecords?.[index];if(!item)return;
    recordTitle.textContent=item.title;recordBody.textContent=String(item.body||'').trim().replace(/[ \t]*\/\/[ \t]*(?:\r?\n)?/g,'\n\n');
    const number=document.getElementById('secretRecordsId');if(number)number.textContent=item.id;
    const viewer=document.getElementById('secretRecordsViewer');if(viewer)viewer.scrollTop=0;
    const list=document.getElementById('secretRecordsList');if(!list)return;
    const escape=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    list.innerHTML=(root.secretRecords||[]).slice(0,availableRecord+1).map((record,i)=>'<button type="button" class="secret-record-item'+(i===index?' active':'')+'" data-secret-record="'+i+'" aria-current="'+(i===index?'true':'false')+'"><span class="secret-record-list-id">'+escape(record.id)+'</span><span class="secret-record-list-title">'+escape(record.title)+'</span></button>').join('');
  }
  document.getElementById('secretRecordsList')?.addEventListener('click',event=>{const item=event.target.closest('[data-secret-record]');if(!item||!recordDoc.open)return;const index=Number(item.dataset.secretRecord);if(Number.isInteger(index)&&index>=0&&index<=availableRecord)paintRecord(index);});
  function loadRecords(){try{recordsRead=Math.max(0,Math.min(5,Number(JSON.parse(root.localStorage?.getItem(recordsKey)||'{}').read)||0));}catch{recordsRead=0;}}
  function closeRecord(done=false){if(recordDoc?.open)recordDoc.close();const resolve=finishRecord;finishRecord=null;resolve?.(done);}
  recordClose?.addEventListener('click',()=>closeRecord(true));
  recordDoc?.addEventListener('cancel',event=>{event.preventDefault();closeRecord(true);});
  const secretOpen=new Audio('sounds/secretopen.mp3');secretOpen.preload='auto';secretOpen.volume=.8;
  const alarm=new Audio('sounds/alert.mp3');alarm.preload='auto';alarm.volume=.25;
  const activation=new Audio('sounds/canon_glow_start.mp3');activation.preload='auto';activation.volume=.7;
  const metal=new Audio('sounds/crack.mp3');metal.preload='auto';metal.volume=.3;
  let active=false,busy=false,travelling=false,leaving=false,scene='hall',phase='idle',state=flow.read(),token=0,frame=null,last=0,clock=0,veil=0,pointer=null,finish=null,animation=null,door=0;
  const robot={x:280,z:-260,yaw:-Math.PI/2,wake:0,step:0};const keys=new Set();let mesh=[],robotMesh=[],drawTarget=mesh;
  const say=(speaker,text)=>speaker===null?root.SanctuaryRoomDialogue.saySystem('',[text],{narration:true}):root.SanctuaryRoomDialogue.say(speaker,['「'+text+'」']);
  const valid=current=>active&&current===token;
  const save=()=>flow.save(state);
  function face(points,color){drawTarget.push({points,color});}
  function box(x,y,z,w,h,d,color){const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
    face([[a,y,c],[b,y,c],[b,y+h,c],[a,y+h,c]],color);face([[b,y,e],[a,y,e],[a,y+h,e],[b,y+h,e]],color);face([[a,y,e],[a,y,c],[a,y+h,c],[a,y+h,e]],color);face([[b,y,c],[b,y,e],[b,y+h,e],[b,y+h,c]],color);face([[a,y+h,c],[b,y+h,c],[b,y+h,e],[a,y+h,e]],color);face([[a,y,e],[b,y,e],[b,y,c],[a,y,c]],color);
  }
  function wall(x1,x2,y1,y2,z,color){face([[x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z]],color);}
  function shell(half,back,front,height,entrance,exit){
    face([[-half,0,front],[half,0,front],[half,0,back],[-half,0,back]],'#303e3e');face([[-half,height,back],[half,height,back],[half,height,front],[-half,height,front]],'#1c2c30');
    for(const side of [-1,1]){face([[side*half,0,back],[side*half,0,front],[side*half,height,front],[side*half,height,back]],'#344844');
      for(let row=0;row<Math.ceil(height/60);row++)for(let z=back-150;z<front;z+=180){const lo=Math.max(back,z+(row%2?90:0)+1),hi=Math.min(front,z+(row%2?90:0)+179);if(hi>lo)face([[side*(half-1),row*60+1,lo],[side*(half-1),row*60+1,hi],[side*(half-1),Math.min(height,row*60+59),hi],[side*(half-1),Math.min(height,row*60+59),lo]],row%2?'#475a53':'#43564f');}
    }
    for(const [z,width]of [[front,entrance],[back,exit]]){if(!width){wall(-half,half,0,height,z,'#465b50');continue;}wall(-half,-width/2,0,height,z,'#465b50');wall(width/2,half,0,height,z,'#465b50');wall(-width/2,width/2,300,height,z,'#465b50');
      for(const x of [-width/2-14,width/2+14]){box(x,0,z,28,312,50,'#71806a');box(x,0,z,42,16,64,'#899177');}box(0,305,z,width+90,24,55,'#71806a');
    }
    for(let x=-half;x<half;x+=130)for(let z=back;z<front;z+=150)face([[x+1,.5,z+1],[Math.min(x+129,half),.5,z+1],[Math.min(x+129,half),.5,Math.min(z+149,front)],[x+1,.5,Math.min(z+149,front)]],'#3e4e45');
  }
  function build(){mesh=[];drawTarget=mesh;
    if(scene==='hall'){
      shell(520,-1500,420,450,220,260);
      // Actual rear opening: stone sides and a dark connecting passage.
      for(const side of [-1,1])face([[side*110,0,445],[side*110,0,680],[side*110,300,680],[side*110,300,445]],'#233a39');wall(-110,110,0,300,680,'#071419');
      face([[-110,0,420],[110,0,420],[110,0,680],[-110,0,680]],'#293d37');face([[-110,300,420],[-110,300,680],[110,300,680],[110,300,420]],'#17282c');
      for(const side of [-1,1]){
        for(const z of [-1370,-850,-300,300]){box(side*495,0,z,50,425,80,'#5d705f');box(side*485,410,z,70,18,95,'#79836a');}
        box(side*450,38,-530,20,12,1800,'#516d65');box(side*410,3,-530,8,3,1800,'#667768');
      }
      for(const z of [-1230,-630,-30,330]){box(0,425,z,980,22,40,'#4e6357');box(0,421,z,140,4,28,'#a8b99a');}
      for(const x of [-120,120])box(x,2,-530,5,2,1760,'#6b7c70');
      // Charging cradle, separate from the guardian itself.
      box(282,0,-260,320,12,260,'#273f3c');box(455,16,-260,30,285,220,'#3c5550');for(const z of [-335,-185])box(420,70,z,65,22,12,'#738573');
      box(0,0,-1494,300,12,110,'#526450');
      for(const side of [-1,1]){const x=side*(65+door*146),a=Math.max(-130,x-64),b=Math.min(130,x+64);if(b<=a)continue;box((a+b)/2,0,-1492,b-a,290,24,'#536b5c');box((a+b)/2,30,-1478,Math.max(1,b-a-10),235,5,'#344f49');for(const y of [60,240])box((a+b)/2,y,-1474,b-a,8,6,'#8c977d');}
      box(182,108,-1450,64,115,38,'#526f63');box(182,174,-1429,43,25,3,state.defeated?'#9cbda1':'#a39172');box(182,132,-1428,20,20,5,'#8d9e81');
    }else{
      shell(405,-820,400,370,220,0);
      for(const side of [-1,1]){box(side*385,50,-200,30,12,1100,'#6c7d66');box(side*365,0,-560,40,340,70,'#60745f');
        for(const z of [-560,-200]){box(side*290,0,z,135,240,100,'#435f50');for(let i=0;i<4;i++){box(side*290,10+i*56,z+52,123,50,4,'#5b755c');box(side*290,33+i*56,z+57,30,3,4,'#a4b08e');}}
      }
      for(const x of [-150,150])for(const z of [-510,-330])box(x,0,z,14,92,14,'#4c6655');box(0,92,-420,340,12,220,'#8a8d75');box(0,10,-420,310,7,18,'#4c6655');
      for(let i=0;i<3;i++){box(-38+i*3,105+i*.5,-435+i*2,105,1,100,'#d6d6be');for(let j=0;j<7;j++)box(-38+i*3,106+i*.5,-470+j*10,78-j%2*12,.2,1,'#809078');}
      box(105,105,-450,80,3,105,'#63745c');box(105,109,-450,60,.4,20,'#b0b89a');box(0,330,-400,150,12,60,'#4c655a');box(0,326,-400,120,3,30,'#c1c7a4');
      face([[-110,0,400],[110,0,400],[110,0,620],[-110,0,620]],'#293d37');face([[-110,300,400],[-110,300,620],[110,300,620],[110,300,400]],'#17282c');
      for(const side of [-1,1])face([[side*110,0,425],[side*110,0,620],[side*110,300,620],[side*110,300,425]],'#243c38');wall(-110,110,0,300,620,'#09171a');
    }
    renderer?.upload(mesh);
  }
  function robotPoint(p){const c=Math.cos(robot.yaw),s=Math.sin(robot.yaw);const z=p[2]+p[1]*robot.wake*.075;return[robot.x+p[0]*c+z*s,p[1],robot.z-p[0]*s+z*c];}
  function beam(a,b,width,depth,color){
    const delta=b.map((v,i)=>v-a[i]),length=Math.hypot(...delta),axis=delta.map(v=>v/length),ref=Math.abs(axis[1])>.9?[1,0,0]:[0,1,0];
    const u=[axis[1]*ref[2]-axis[2]*ref[1],axis[2]*ref[0]-axis[0]*ref[2],axis[0]*ref[1]-axis[1]*ref[0]],scale=Math.hypot(...u);for(let i=0;i<3;i++)u[i]/=scale;
    const v=[axis[1]*u[2]-axis[2]*u[1],axis[2]*u[0]-axis[0]*u[2],axis[0]*u[1]-axis[1]*u[0]];
    const corners=center=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([x,y])=>center.map((n,i)=>n+u[i]*x*width/2+v[i]*y*depth/2)),front=corners(a),back=corners(b);
    face(front,color);face([...back].reverse(),color);for(let i=0;i<4;i++)face([front[i],front[(i+1)%4],back[(i+1)%4],back[i]],color);
  }
  function armor(outline,z,depth,color){const front=outline.map(([x,y])=>[x,y,z+depth/2]),back=outline.map(([x,y])=>[x,y,z-depth/2]);face(front,color);face([...back].reverse(),color);for(let i=0;i<front.length;i++)face([front[i],front[(i+1)%front.length],back[(i+1)%front.length],back[i]],color);}
  function buildRobot(){
    robotMesh=[];drawTarget=robotMesh;const w=robot.wake,step=robot.step,fold=state.defeated?-42:0,bob=state.defeated?0:Math.sin(step*Math.PI*4)*3;
    // Long jointed limbs and a narrow, blank mask replace the humanlike drum silhouette.
    for(const side of [-1,1]){
      const stride=state.defeated?0:Math.sin(step*Math.PI*4+side)*15;
      armor([[side*20,18],[side*76,18],[side*81,5],[side*15,5]],37+stride,110,'#47595a');
      beam([side*44,22,22+stride],[side*64,88,-27],19,22,'#75827a');beam([side*64,88,-27],[side*43,145,0],28,28,'#3e5354');
      armor([[side*33,118],[side*76,107],[side*81,61],[side*55,75]],2,32,'#96a296');
      // Exposed paired pistons can be seen between the armor plates.
      beam([side*35,30,48+stride],[side*56,82,-7],6,6,'#9da99b');beam([side*54,91,-48],[side*36,151,-25],7,7,'#87978d');
      const elbow=[side*(121+w*8),143+bob,-12],wrist=[side*(145+w*16),62+bob,58+w*12];
      beam([side*77,229+bob,-5],elbow,25,30,'#53696a');beam(elbow,wrist,16,22,'#9aa699');beam([elbow[0]+side*14,elbow[1],elbow[2]-10],[wrist[0]+side*9,wrist[1]+10,wrist[2]-9],7,7,'#52666a');
      armor([[side*62,247+bob],[side*142,227+bob],[side*157,185+bob],[side*91,205+bob]],-2,65,'#8d9a90');
      armor([[side*106,144+bob],[side*143,131+bob],[side*163,76+bob],[side*135,83+bob]],30,24,'#667c79');
      box(wrist[0],45+bob,wrist[2],30,27,38,'#344b50');
      for(let finger=0;finger<3;finger++){
        const x=wrist[0]+(finger-1)*11,z=wrist[2]+19;
        beam([x,51+bob,z],[x+side*4,28+bob,z+20+w*6],6,8,'#9da89c');beam([x+side*4,28+bob,z+20+w*6],[x+side*3,21+bob,z+35+w*6],4,5,'#c0c3ae');
      }
    }
    beam([0,117,-18],[0,261,-34],24,22,'#263d44');
    armor([[-47,130],[-74,215],[-63,247],[63,247],[74,215],[47,130]],0,69,'#586e6d');
    armor([[-35,139],[-57,226],[0,239],[57,226],[35,139],[0,120]],39,12,'#223b42');
    for(let i=0;i<5;i++){
      const y=211-i*14,width=94-i*8;
      beam([-width/2,y+5,49],[0,y-3,57],4,7,'#89988e');beam([0,y-3,57],[width/2,y+5,49],4,7,'#89988e');
    }
    box(0,160,58,5,54,5,w>0&&!state.defeated?'#954b48':'#293d42');
    for(const x of [-18,18])beam([x,246,-6],[x*.65,286+fold,13],7,9,'#9ca99d');
    // The face has no mouth or friendly features: only two recessed, narrow red sensors.
    armor([[-31,329+fold+bob],[-39,299+fold+bob],[-20,258+fold+bob],[0,249+fold+bob],[20,258+fold+bob],[39,299+fold+bob],[31,329+fold+bob]],24,68,'#7e908b');
    armor([[-24,321+fold+bob],[24,321+fold+bob],[30,297+fold+bob],[10,260+fold+bob],[-10,260+fold+bob],[-30,297+fold+bob]],61,12,'#a6b0a1');
    armor([[-28,306+fold+bob],[-5,301+fold+bob],[-7,296+fold+bob],[-27,300+fold+bob]],68,3,'#122a31');
    armor([[5,301+fold+bob],[28,306+fold+bob],[27,300+fold+bob],[7,296+fold+bob]],68,3,'#122a31');
    beam([0,318+fold+bob,70],[0,272+fold+bob,72],3,3,'#667c78');
    for(const side of [-1,1])beam([side*30,241,-45],[side*33,302,-54],10,10,'#536969');
    robotMesh=robotMesh.map(f=>({...f,points:f.points.map(robotPoint)}));drawTarget=mesh;
  }
  function project(p){const dx=p[0]-camera.x,dz=p[2]-camera.z,dy=p[1]-camera.y,c=Math.cos(camera.yaw),s=Math.sin(camera.yaw),depth=dx*s-dz*c,q=[dx*c+dz*s,dy*Math.cos(camera.pitch)+depth*Math.sin(camera.pitch),depth*Math.cos(camera.pitch)-dy*Math.sin(camera.pitch)];if(q[2]<12)return null;const f=Math.min(view.clientWidth*.8,view.clientHeight*1.05);return[view.clientWidth/2+q[0]*f/q[2],view.clientHeight/2-q[1]*f/q[2]];}
  function fallbackFace(face){const p=face.points.map(project);if(p.some(p=>!p))return;ctx.beginPath();p.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](...p));ctx.closePath();ctx.fillStyle=face.color;ctx.fill();}
  function draw(){
    const w=view.clientWidth,h=view.clientHeight,ratio=Math.min(root.devicePixelRatio||1,2);if(!w||!h)return;if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    if(renderer)renderer.begin(camera,w,h,ratio,.68);else{ctx.fillStyle='#09171b';ctx.fillRect(0,0,w,h);for(const f of mesh)fallbackFace(f);}
    if(scene==='hall'){
      buildRobot();if(renderer){renderer.solid(robotMesh);if(robot.wake>0&&!state.defeated)for(const x of [-16,16])renderer.ball(robotPoint([x,301+Math.sin(robot.step*Math.PI*4)*3,71]),1.9,'#ff5350',robot.wake);renderer.text('機密資料室',[0,333,-1462],17,'#c6cdb1',false,1);renderer.text('専用警備区画',[182,209,-1426],6,'#ccd1b1',false,1);}else for(const f of robotMesh)fallbackFace(f);
    }else if(renderer)renderer.text('機密資料室',[0,325,378],17,'#bcc7ab',true,1);
    const shade=ctx.createRadialGradient(w/2,h*.45,h*.1,w/2,h/2,Math.max(w,h)*.7);shade.addColorStop(0,'#0000');shade.addColorStop(1,'#000a');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);if(veil){ctx.fillStyle='rgba(0,0,0,'+veil+')';ctx.fillRect(0,0,w,h);}drawGuide();
  }
  function drawGuide(){
    if(busy||travelling||scene!=='archive'||(recordsRead>=5&&!root.SanctuaryBetrayalEnding?.complete)){guide.innerHTML='';return;}const p=project(recordSpots[root.SanctuaryBetrayalEnding?.complete?0:recordsRead]);if(!p){guide.innerHTML='';return;}const size=18,d='M'+p[0]+' '+(p[1]-size)+'L'+(p[0]+size)+' '+p[1]+'L'+p[0]+' '+(p[1]+size)+'L'+(p[0]-size)+' '+p[1]+'Z';guide.innerHTML='<svg width="100%" height="100%"><g class="beyond-passage" aria-disabled="false"><g class="passage-invitation" style="--invitation-x:'+p[0]+'px;--invitation-y:'+p[1]+'px"><path style="animation-delay:-'+clock%3200+'ms" d="'+d+'"/><path style="animation-delay:-'+(clock+2650)%3200+'ms" d="'+d+'"/></g></g></svg>';
  }
  function updateHint(){hint.textContent=busy||travelling?'':scene==='archive'?'ドラッグで見まわす　ひし形の資料をタップして読む　振り返って通路をタップして戻る':'ドラッグで見まわす　扉や通路をタップして移動';}
  function animate(duration,current,update){return new Promise(resolve=>{animation={start:clock,duration,current,update};finish=resolve;update(0);});}
  async function conversation(lines,current){for(const [who,text]of lines){if(!valid(current)||!await say(who,text)||!valid(current))return false;}return true;}
  async function aim(target,current,duration=900){const from={...camera};if(target.yaw!==undefined)target={...target,yaw:from.yaw+Math.atan2(Math.sin(target.yaw-from.yaw),Math.cos(target.yaw-from.yaw))};return animate(duration,current,t=>{const e=t*t*(3-2*t);for(const key of Object.keys(target))camera[key]=from[key]+(target[key]-from[key])*e;});}
  async function startEncounter(){
    if(!active||busy||travelling||scene!=='hall'||state.defeated||root.SanctuaryAuth?.visible)return;busy=true;pointer=null;keys.clear();updateHint();const current=token;
    try{
      // Validate the chart before playing the approach, so a load failure is recoverable.
      const url=await flow.chartURL();if(!valid(current))return;
      if(!await aim({x:0,z:-620,yaw:0,pitch:0},current,1300))return;
      const lines=state.intro?[[0,'また動き出す……！'],[1,'来るよ、ブレイカ！']]:[[0,'こっちは、ずいぶん頑丈な扉だね。'],[1,'『機密資料室』……。明日の装置のことも、ここならわかるかもしれない。'],[2,'待って。その扉、別の警備につながっているみたい。']];
      if(!await conversation(lines,current))return;
      metal.currentTime=0;metal.play().catch(()=>{});phase='awakening';const targetYaw=Math.atan2(camera.x-robot.x,camera.z-robot.z),fromYaw=robot.yaw;
      const turning=aim({yaw:Math.atan2(robot.x-camera.x,-(robot.z-camera.z)),pitch:-.12},current,1500);if(!await turning)return;
      activation.currentTime=0;activation.play().catch(()=>{});
      if(!await animate(1100,current,t=>{robot.wake=t;robot.yaw=fromYaw+Math.atan2(Math.sin(targetYaw-fromYaw),Math.cos(targetYaw-fromYaw))*t;}))return;
      alarm.currentTime=0;alarm.play().catch(()=>{});
      if(!state.intro&&!await conversation([[0,'後ろ……！　あの機械が動いてる！'],[1,'さっきの管理盤には、つながってなかったんだ……！'],[2,'二人とも、来るわよ！']],current))return;
      state.intro=true;save();phase='charging';flow.pending();root.SanctuaryAudio?.beginSongTransition?.(1100);const from={x:robot.x,z:robot.z};
      if(!await animate(1100,current,t=>{const e=Math.pow(t,1.25);robot.x=from.x+(35-from.x)*e;robot.z=from.z+(-515-from.z)*e;robot.step=t;camera.x=Math.sin(t*Math.PI*18)*Math.sin(t*Math.PI)*3;camera.pitch=-.12-Math.sin(t*Math.PI)*.03;camera.yaw=Math.atan2(robot.x-camera.x,-(robot.z-camera.z));camera.y=166+Math.sin(t*Math.PI*20)*Math.sin(t*Math.PI)*6;veil=Math.max(0,Math.min(1,(t-.65)/.33));alarm.volume=.25*(1-t);} ))return;
      alarm.pause();leaving=true;root.ChartAccess?.issue(url);root.location.href=url;
    }catch(error){if(valid(current)){console.warn('Guardian launch:',error);phase='idle';veil=0;alarm.pause();activation.pause();root.SanctuaryAudio?.cancelSongTransition?.();await say(null,'楽曲を読み込めませんでした。もう一度、扉を調べてください。');}}
    finally{if(valid(current)&&!leaving){busy=false;updateHint();}}
  }
  async function victory(current){
    if(state.victorySeen)return;busy=true;updateHint();
    try{if(!await aim({x:0,z:160,yaw:Math.atan2(280,420),pitch:-.08},current,850))return;if(!await conversation([[0,'……止まった？'],[1,'うん。もう動かないみたい。'],[2,'奥の扉も、ロックが外れたようね。']],current))return;if(!await aim({x:0,z:-200,yaw:0,pitch:0},current,1100)||!await conversation([[0,'よし。先に進もう。']],current))return;secretOpen.currentTime=0;secretOpen.play().catch(()=>{});if(!await animate(1500,current,t=>{door=t;build();}))return;state.victorySeen=true;save();}finally{if(valid(current)){busy=false;updateHint();}}
  }
  async function archiveIntro(current){if(state.archiveRead)return;busy=true;updateHint();try{if(await conversation([[0,'ここが、さっきの機械が守ってた部屋なんだね。'],[1,'机に書類があるよ。明日の装置のことも、書いてあるかもしれない。']],current)){state.archiveRead=true;save();}}finally{if(valid(current)){busy=false;updateHint();}}}
  function modelComplete(){try{return JSON.parse(root.localStorage?.getItem('glassbeatSanctuaryGlassLabV1')||'{}').complete===true;}catch{return false;}}
  async function requireModel(){const current=token;busy=true;keys.clear();pointer=null;updateHint();try{await conversation([[1,'まずは、この模型をすべて調べよう。']],current);}finally{if(valid(current)){busy=false;updateHint();}}}
  function travel(to){if(!active||busy||travelling||root.SanctuaryAuth?.visible)return;if(to==='archive'&&!modelComplete()){requireModel();return;}travelling=true;keys.clear();pointer=null;updateHint();const from={...camera},forward=to==='archive',z=forward?-1530:scene==='archive'?440:450,yaw=forward?0:Math.PI;
    root.SanctuaryEntryTransition.run({turn(t){camera.yaw=from.yaw+Math.atan2(Math.sin(yaw-from.yaw),Math.cos(yaw-from.yaw))*t;},move(t){camera.x=from.x*(1-t);camera.z=from.z+(z-from.z)*t;},onArrive(){stop();if(to==='lab')root.SanctuaryGlassLab.open({from:'guardian'});else root.SanctuaryGuardian.open({archive:forward,fromArchive:to==='hall'});}});
  }
  async function inspectPapers(requestedIndex=Math.min(recordsRead,4)){
    if(!active||scene!=='archive'||busy||travelling||root.SanctuaryAuth?.visible||!Number.isInteger(requestedIndex)||requestedIndex<0||requestedIndex>Math.min(recordsRead,4))return;
    const item=root.secretRecords?.[requestedIndex];if(!item||!recordDoc)return;
    busy=true;keys.clear();pointer=null;updateHint();const current=token,index=requestedIndex;
    try{
      availableRecord=Math.max(recordsRead-1,index);paintRecord(index);
      const done=await new Promise(resolve=>{finishRecord=resolve;recordDoc.showModal();recordClose.focus?.();});
      if(done&&valid(current)&&recordsRead===index&&!root.SanctuaryBetrayalEnding?.complete){
        if(!await conversation(recordConversations[index]||[],current))return;
        recordsRead++;root.localStorage?.setItem(recordsKey,JSON.stringify({read:recordsRead}));}
    }finally{if(valid(current)){busy=false;updateHint();}}
  }
  function tap(e){const r=canvas.getBoundingClientRect(),w=view.clientWidth,h=view.clientHeight,f=Math.min(w*.8,h*1.05),lx=(e.clientX-r.left-w/2)/f,ly=(h/2-e.clientY+r.top)/f,d=ly*Math.sin(camera.pitch)+Math.cos(camera.pitch),dx=lx*Math.cos(camera.yaw)+d*Math.sin(camera.yaw),dz=lx*Math.sin(camera.yaw)-d*Math.cos(camera.yaw),dy=ly*Math.cos(camera.pitch)-Math.sin(camera.pitch);
    if(scene==='archive'){const targets=recordSpots.slice(0,Math.min(5,recordsRead+1)).map((point,index)=>{const p=project(point);return{index,distance:p?Math.hypot(e.clientX-r.left-p[0],e.clientY-r.top-p[1]):Infinity};}).sort((a,b)=>a.distance-b.distance);if(targets[0]?.distance<100){inspectPapers(targets[0].index);return;}}
    if(dz>0){const t=((scene==='hall'?420:400)-camera.z)/dz;if(t>0&&Math.abs(camera.x+dx*t)<110&&camera.y+dy*t>0&&camera.y+dy*t<300)travel(scene==='hall'?'lab':'hall');}
    if(scene==='hall'&&dz<0){const t=(-1500-camera.z)/dz;if(t>0&&Math.abs(camera.x+dx*t)<220&&camera.y+dy*t>0&&camera.y+dy*t<335){if(state.defeated)travel('archive');else startEncounter();}}
  }
  view.addEventListener('pointerdown',e=>{if(!active||busy||travelling||root.SanctuaryAuth?.visible||e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0)||e.target.closest('button'))return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false};view.setPointerCapture(e.pointerId);});
  view.addEventListener('pointermove',e=>{if(pointer?.id!==e.pointerId)return;if(!pointer.moved&&Math.hypot(e.clientX-pointer.sx,e.clientY-pointer.sy)<7)return;pointer.moved=true;camera.yaw-=(e.clientX-pointer.x)*.004;camera.pitch=Math.max(-.5,Math.min(.5,camera.pitch+(e.clientY-pointer.y)*.003));pointer.x=e.clientX;pointer.y=e.clientY;});
  view.addEventListener('pointerup',e=>{if(pointer?.id!==e.pointerId)return;const click=!pointer.moved;pointer=null;if(click)tap(e);});for(const name of ['pointercancel','lostpointercapture'])view.addEventListener(name,()=>pointer=null);
  root.addEventListener('keydown',e=>{if(active&&!busy&&!travelling&&!root.SanctuaryAuth?.visible&&['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();keys.add(e.code);}});root.addEventListener('keyup',e=>keys.delete(e.code));root.addEventListener('blur',()=>{pointer=null;keys.clear();});
  function tick(now){if(!active)return;const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;if(!root.SanctuaryAuth?.visible){clock+=dt*1000;if(animation){const t=Math.min(1,(clock-animation.start)/animation.duration);animation.update(t);if(t>=1){animation=null;const resolve=finish;finish=null;resolve?.(true);}}if(!busy&&!travelling){if(keys.has('ArrowLeft'))camera.yaw-=dt*1.3;if(keys.has('ArrowRight'))camera.yaw+=dt*1.3;}}draw();frame=requestAnimationFrame(tick);}
  function stop(){closeRecord(false);const wasActive=active;active=false;token++;pointer=null;keys.clear();alarm.pause();metal.pause();activation.pause();secretOpen.pause();animation=null;const resolve=finish;finish=null;resolve?.(false);if(frame!==null)cancelAnimationFrame(frame);frame=null;if(wasActive&&busy)root.SanctuaryRoomDialogue?.close();if(wasActive&&!leaving)root.SanctuaryAudio?.cancelSongTransition?.();busy=false;travelling=false;}
  function resetBeforeEntrance(){
    if(active&&scene==='archive'){
      closeRecord(false);root.SanctuaryEntryTransition?.cancel?.();root.SanctuaryAuth?.close?.();stop();
      recordsRead=0;root.localStorage?.removeItem?.(recordsKey);state.archiveRead=false;save();root.SanctuaryGuardian.open({archive:true});return true;
    }
    if(!active&&!root.SanctuaryGlassLab?.active)return false;
    root.SanctuaryEntryTransition?.cancel?.();root.SanctuaryAuth?.close?.();stop();root.SanctuaryGlassLab?.stop();
    state={defeated:false,intro:false,victorySeen:false,archiveRead:false};save();root.sessionStorage?.removeItem?.('glassbeatSanctuaryGuardianReturnV1');
    root.SanctuaryGlassLab.open({beforeGuardian:true});return true;
  }
  root.addEventListener('pagehide',stop);
  root.SanctuaryGuardian={get active(){return active;},get phase(){return phase;},get defeated(){return state.defeated;},resetBeforeEntrance,stop,open({archive=false,fromArchive=false,returned=false}={}){stop();state=flow.read();loadRecords();archive=archive&&state.defeated&&modelComplete();active=true;leaving=false;busy=false;scene=archive?'archive':'hall';phase='idle';veil=0;clock=0;door=state.defeated&&state.victorySeen?1:0;camera.x=0;camera.y=166;camera.z=fromArchive?-1230:210;camera.yaw=fromArchive?Math.PI:0;camera.pitch=0;robot.x=280;robot.z=-260;robot.yaw=-Math.PI/2;robot.wake=0;robot.step=0;build();root.showView('guardian');updateHint();last=performance.now();draw();frame=requestAnimationFrame(tick);if(archive)archiveIntro(token);else if(state.defeated&&!state.victorySeen)victory(token);}};
  document.addEventListener('DOMContentLoaded',()=>{const marker=flow.consumeReturn(),requested=new URLSearchParams(root.location.search).get('return');if(marker||requested==='guardian'||requested==='guardian-failed')root.SanctuaryGuardian.open({returned:true});});
})(globalThis);
