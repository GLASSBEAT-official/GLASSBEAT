(function(root){
  const $=id=>document.getElementById(id),view=$('recordView'),scene=$('recordScene');
  const readKey='glassbeatSanctuaryRecordReadV1';
  let recordRead=false,storyRevisit=false;
  function isStoryRevisit(){
    try{return JSON.parse(root.localStorage?.getItem('rhythmGame')||'{}').storyRead?.chapter6_episode9===true;}
    catch(error){console.warn('Sanctuary revisit state could not load:',error);return false;}
  }
  function hasReadRecord(){
    try{return recordRead||root.localStorage?.getItem(readKey)==='complete';}catch(error){console.warn(error);return recordRead;}
  }
  function markRecordRead(){recordRead=true;try{root.localStorage?.setItem(readKey,'complete');}catch(error){console.warn('Record read progress could not save:',error);}}
  const stoneLaunch=.30,stoneImpact=.43;
  const secretKey='glassbeatSanctuaryRecordSecretV1';
  let secretOpen=0,secretMoving=false;
  let shakeX=0,shakeY=0,lookPitch=0,canLook=false,pointer=null,suppressExit=false;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const crack=new Audio('sounds/crack2.mp3');crack.preload='auto';crack.volume=.65;
  let active=false,index=-1,frame=null,token=0,finish=null,ownsDialogue=false,clock=0,cracked=false;
  let pose={x:0,z:650,y:240,yaw:0,focal:650},light=0,fracture=0,page=0,previousPage=0,pageFade=1,stoneFlight=-1;
  const poses={wide:{x:0,z:650,y:240,yaw:0,focal:650},core:{x:0,z:150,y:235,yaw:0,focal:730},side:{x:-35,z:350,y:240,yaw:-34,focal:730},wall:{x:0,z:40,y:300,yaw:0,focal:850},broken:{x:70,z:80,y:235,yaw:-7,focal:760},throwLook:{x:0,z:100,y:250,yaw:-43,focal:700},strike:{x:40,z:380,y:255,yaw:-12,focal:710},pullback:{x:0,z:760,y:275,yaw:0,focal:630}};
  // 発話と内心のみを共通UIへ。投石は見せるが、投げ手の姿は見せない。
  const steps=[
    {speaker:0,text:'ここにも結晶が……。でも、中には誰もいないみたい。',camera:'wide'},
    {speaker:1,text:'内側に細い線が刻まれてる。あの石の輪も、ただの飾りじゃなさそうだね。',camera:'core'},
    {speaker:2,text:'床を見て！足跡がある。誰か来てるのかも。',camera:'side'},
    {speaker:0,text:'教団の人とかじゃないよね……？'},
    {speaker:2,text:'少し見てくるわね。二人は、そちらを調べていて。'},
    {speaker:1,text:'わかった。何かあったら呼んでね。',camera:'core'},
    {speaker:0,text:'この台、扉と同じ模様だ。さっきの歌で、何か起こったりしないかな？'},
    {camera:'wall',light:1,page:1,duration:2400},
    {speaker:0,text:'わあ……！　壁に絵が映ってる！'},
    {speaker:1,text:'「世界は、ひとつの楽曲である。」通路の壁画と、同じ言葉だ。'},
    {speaker:0,text:'本当に、世界そのものが歌ってことなのかな。'},
    {page:2,duration:1800},
    {speaker:1,text:'「すべての命は、それぞれの音を奏でる」……。見て。みんな、違う形の音を持ってる。'},
    {speaker:0,text:'笑ってる人も、泣いてる人もいるね。その音が、ひとつの五線につながってる。'},
    {page:3,duration:1800},
    {speaker:0,text:'「ときに音は乱れ、硝子の眠りに閉ざされる。」……ガラス化のことだよね。'},
    {speaker:1,text:'揺れた音ごと、人が結晶に包まれてる。さっきの通路の絵も、こういう意味だったのかな。'},
    {page:4,duration:2200},
    {speaker:1,text:'今度は、周りの人の音が、結晶の中の音に重なってる……。'},
    {speaker:0,text:'「響き合う音は、やがて硝子をほどき」……。砕くんじゃなくて、ほどく？'},
    {speaker:1,text:'ほかの音と響き合うことに、意味があるみたいだね。無理やり砕くのとは違うんだと思う。'},
    {page:5,duration:2000},
    {speaker:0,text:'「不揃いな音を重ねながら、次の一節へ」……。違う音が、そのまま一緒に進んでる。'},
    {speaker:1,text:'はじまりの歌と同じね。'},
    {page:6,duration:2000},
    {speaker:1,text:'「ただし、すべての音が失われ、響き合うことを忘れたとき――」……？'},
    {speaker:0,text:'そのとき、どうなるの……？　続きがあるみたい。次を見てみよう。'},
    {duration:450},
    // 通路と結晶を同じ構図に収め、石の飛来と衝突を見せる。
    {camera:'strike',light:0,fracture:1,throwStone:true,duration:3200},
    {speaker:0,text:'わっ……！？　今、何か飛んできた！'},
    {speaker:1,text:'石だ。ブレイカ、下がって！　あの通路から飛んできた！'},
    {speaker:0,text:'誰かが投げたの？　絵が、消えちゃった……。'},
    {speaker:1,text:'こんなところへ、石が自然に飛んでくるはずない。誰かが、この装置を壊したんだ。まだ近くにいるかもしれない。'},
    {speaker:0,text:'次は、私たちを狙ってくるかもってこと？'},
    {speaker:1,text:'わからない。でも、通路の正面には立たないで。こっちの柱の陰へ。'},
    {speaker:2,text:'二人とも、大丈夫？'},
    {speaker:0,text:'イザベル！　そっちから石が飛んできたんだ。誰か見なかった？',camera:'side'},
    {speaker:2,text:'石が……？　私はもっと奥で、装置の裏側を見ていたから、誰が投げたのかは見ていないわ。'},
    {speaker:1,thought:true,text:'あの通路に入っていったのは、イザベルだけ。でも、前から人の出入りはあったみたいだし……。'},
    {speaker:1,text:'奥に、ほかの人が通れる道はあった？'},
    {speaker:2,text:'そうね。裏側にも通路があったわ。奥までは確かめていないけど。'},
    {speaker:1,text:'なら、別の誰かが入り込んでいてもおかしくない。……引き返す？'},
    {speaker:0,text:'でも、もっと奥に進めば、今の続きがあるかもしれない。そうだよね、イザベル！'},
    {speaker:2,text:'……ええ、そうね。'},
    {speaker:1,thought:true,text:'あの通路にいたのはイザベルだけ。でも、ほかに誰もいなかったとは限らない。今は、先へ進むしかないか。'},
    {speaker:0,text:'まだ続きがあったのに……。もう、映らないのかな。',camera:'wall'},
    {speaker:1,text:'結晶の破片が散らばってるから、調べ直すのは今は危ない。ここから見えたことだけでも、覚えておこう。気を付けて進むよ。',camera:'wide'},
    {speaker:0,text:'うん。二人とも、そばにいてね。'}

  ];
  function camera(p){
    const a=pose.yaw*Math.PI/180,dx=p[0]-pose.x,dz=p[2]-pose.z;
    const depth=dx*Math.sin(a)-dz*Math.cos(a),height=p[1]-pose.y,b=lookPitch*Math.PI/180;
    return[dx*Math.cos(a)+dz*Math.sin(a),height*Math.cos(b)+depth*Math.sin(b),depth*Math.cos(b)-height*Math.sin(b)];
  }
  function screen(p){return[500+p[0]*pose.focal/p[2]+shakeX,320-p[1]*pose.focal/p[2]+shakeY];}
  function poly(points,fill,stroke='none',extra=''){
    const input=points.map(camera),out=[];
    for(let i=0;i<input.length;i++){
      const a=input[i],b=input[(i+1)%input.length],inside=a[2]>=20,next=b[2]>=20;
      if(inside)out.push(a);
      if(inside!==next){const t=(20-a[2])/(b[2]-a[2]);out.push(a.map((v,j)=>v+(b[j]-v)*t));}
    }
    if(out.length<3)return '';
    return '<path d="'+out.map((p,i)=>(i?'L':'M')+screen(p).map(v=>v.toFixed(2)).join(' ')).join('')+'Z" fill="'+fill+'" stroke="'+stroke+'" '+extra+'/>';
  }
  function line(points,color='#9db3a0',width=1,opacity=.5){
    let d='';
    for(let i=1;i<points.length;i++){
      let a=camera(points[i-1]),b=camera(points[i]);if(a[2]<20&&b[2]<20)continue;
      if(a[2]<20||b[2]<20){const t=(20-a[2])/(b[2]-a[2]),p=a.map((v,j)=>v+(b[j]-v)*t);if(a[2]<20)a=p;else b=p;}
      d+='M'+screen(a).map(v=>v.toFixed(2)).join(' ')+'L'+screen(b).map(v=>v.toFixed(2)).join(' ');
    }
    return d?'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" opacity="'+opacity+'"/>':'';
  }
  function wallLine(points,color='#c4d2a8',width=1.2,opacity=.8){return line(points.map(([x,y])=>[x,y,-1192]),color,width,opacity);}
  function wallFill(points,color,stroke='#b3c6a0'){return poly(points.map(([x,y])=>[x,y,-1191]),color,stroke,'stroke-width=".7"');}
  function wallLoop(x,y,rx,ry,color='#b6d4ba',width=1){return wallLine(Array.from({length:49},(_,i)=>{const a=i*Math.PI/24;return[x+Math.cos(a)*rx,y+Math.sin(a)*ry]}),color,width);}
  function figure(x,y,scale=1){
    const points=p=>p.map(([u,v])=>[x+u*scale,y+v*scale]);
    let art=wallFill(points([[-8,70],[-11,83],[-5,94],[5,94],[12,85],[10,74],[4,68]]),'#b5c6a777');
    art+=wallFill(points([[-7,68],[-18,55],[-17,37],[-26,2],[26,2],[15,38],[17,55],[6,68]]),'#9ab7a144');
    art+=wallLine(points([[-15,55],[-32,43],[-40,60],[-41,73]]),'#d6dcc0',1.7);
    art+=wallLine(points([[15,55],[32,43],[42,61],[42,75]]),'#d6dcc0',1.7);
    for(const u of [-12,0,12])art+=wallLine(points([[u*.5,43],[u,8]]),'#afc7a4',.8);
    art+=wallLine(points([[-23,9],[22,9]]));art+=wallLoop(x,y+82*scale,20*scale,23*scale);
    return art;
  }
  const inscriptions=[[],
    ['世界は、ひとつの楽曲である。'],
    ['すべての命は、それぞれの音を奏でる。','喜びも、悲しみも、ひとつとして同じ音はない。'],
    ['ときに音は乱れ、硝子の眠りに閉ざされる。'],
    ['されど、音は孤独にあらず。','響き合う音は、やがて硝子をほどき、','再び世界へ還る。'],
    ['かくして世界は、不揃いな音を重ねながら、','次の一節へと進みゆく。'],
    ['ただし、すべての音が失われ、','響き合うことを忘れたとき――']
  ];
  function projection(which,opacity){
    if(!which||opacity<=0)return '';
    let art='<g class="record-projection-page" data-page="'+which+'" opacity="'+opacity+'">';
    // 祭壇と連続する、幾重もの帯・五線・顔料の模様。石壁の継ぎ目は透けて見える。
    art+=wallFill([[-490,170],[490,170],[490,520],[-490,520]],'#95c4a506','#9fb98a44');
    for(const y of [185,201,486,502])art+=wallLine([[-480,y],[480,y]],'#adba8e',1,.55);
    for(let x=-474;x<470;x+=36){
      art+=wallLine([[x,510],[x+9,517],[x+18,510],[x+27,517],[x+36,510]],'#c1b98c',.8,.65);
      art+=wallFill([[x+12,179],[x+17,184],[x+22,179],[x+17,174]],'#c1d4a55a');
    }
    if(which!==6)for(let i=0;i<5;i++)art+=wallLine([[-460,267+i*24],[460,267+i*24]],'#b4c79c',1,.7);
    if(which<=2){
      for(let i=0;i<5;i++){
        const x=-330+i*165;art+=figure(x,275+(i%2)*12,.95);
        const u=x+65;
        art+=wallFill([[u-18,324],[u-7,348],[u+15,342],[u+26,359],[u+27,369],[u+34,366],[u+32,351],[u+18,328],[u,319]],'#aec8b355');
        art+=wallLine([[u+15,327],[u+17,313],[u+25,313]],'#c9d8b7');
        art+=wallLine([[u+50,249],[u+48,291],[u+54,326]],'#b6cfb0');
        for(const side of [-1,1])for(let n=0;n<3;n++)art+=wallLine([[u+49,260+n*18],[u+side*18+49,270+n*18],[u+side*24+49,280+n*18]],'#b6cfb0');
      }
      art+=wallLoop(0,350,420,104,'#95bda0',1);
      if(which===2)for(let i=0;i<5;i++){
        const x=-330+i*165;
        art+=wallLine([[x-34,410],[x-15,416+i%2*5],[x,405-i%3*4],[x+18,412],[x+34,407]],i%2?'#d8bb9b':'#b7d9c2',1.5,.9);
      }
    }else if(which===3||which===4){
      for(const x of [-300,0,300]){
        art+=figure(x,255,1.15);
        if(which===3){
          art+=wallFill([[x,229],[x-57,275],[x-51,356],[x,397],[x+51,356],[x+57,275]],'#9ad2d713','#a4d4ce');
          art+=wallLine([[x,229],[x-24,282],[x-23,344],[x,397],[x+23,344],[x+24,282],[x,229]],'#abd4ce',1);
          for(let n=0;n<3;n++)art+=wallLine([[x-19,289+n*10],[x-8,295+n*10],[x+3,287+n*10],[x+17,292+n*10]],'#d5c2a0',1.2);
        }else{
          art+=figure(x-90,260,.75)+figure(x+90,260,.75);
          // 結晶の囲いがほどけ、人と音が同時に周囲の旋律へ戻る。
          art+=wallLine([[x-55,277],[x-64,297],[x-53,318]],'#9fc2bf',1,.45);
          art+=wallLine([[x+55,277],[x+64,297],[x+53,318]],'#9fc2bf',1,.45);
          for(const side of [-1,1])for(let n=0;n<3;n++){
            const u=x+side*(27+n*15),y=300+n*16;
            art+=wallLine([[u,y],[u+side*12,y+7],[u+side*24,y-1],[u+side*38,y+5]],'#d5c8a5',1.1,.8);
          }
          art+=wallLoop(x,315,104,70,'#c4d3aa',.8);
        }
      }
    }else if(which===5){
      for(let i=0;i<6;i++){
        const x=-370+i*145,y=250+(i%3)*12;art+=figure(x,y,.9);
        art+=wallLine([[x-28,y+110],[x-7,y+116-i%2*10],[x+11,y+106+i%3*5],[x+40,y+111]],i%2?'#d3bf9f':'#bfd9b2',1.4,.85);
      }
      for(let i=0;i<5;i++)art+=wallLine([[-450,244+i*25],[0,254+i*25],[430,284+i*25]],'#cfdbb0',1.2,.7);
      art+=wallLine([[400,410],[438,394],[416,376]],'#d8d4b2',2,.8);
    }else if(which===6){
      // 音を失い孤立する図。結末は描かず、続きへ視線を誘導する。
      for(const x of [-320,0,320]){
        art+=figure(x,255,.9);
        for(let i=0;i<5;i++)art+=wallLine([[x-63,270+i*21],[x-27,270+i*21]],'#98ada0',1,.35);
        art+=wallLoop(x+50,355,6,4,'#8ca99f',.8);
      }
      art+=wallLine([[390,390],[425,390],[441,375]],'#b7c8ac',1,.6);
    }
    // 細かな音符と剥落のような欠けを足す。映像パネルにはしない。
    for(let i=0;i<(which===6?3:22);i++){
      const x=-440+i*41,y=272+(i%4)*24;
      art+=wallLoop(x,y,4.5,2.5,'#d4d8b5');art+=wallLine([[x+4,y],[x+4,y+18],[x+11,y+14]],'#d4d8b5',.8);
    }
    const rows=inscriptions[which]||[];
    rows.forEach((text,i)=>{
      const center=camera([0,477-i*21,-1190]);if(center[2]<=20)return;
      const [x,y]=screen(center);
      art+='<text class="record-inscription" x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+(which===6?'#e5d6b4':'#d8e5bc')+'" font-family="DotGothic16, monospace" letter-spacing="1.4" font-size="'+(20*pose.focal/center[2])+'">'+text+'</text>';
    });
    for(let i=0;i<20;i++){const x=-460+(i*137)%920,y=210+(i*47)%215;art+=wallLine([[x,y],[x+5,y+3],[x+3,y+8]],'#243e34',1.2,.35);}
    return art+'</g>';
  }
  function crystal(){
    let art='',top=[0,366,-650],bottom=[0,125,-650];
    const belt=Array.from({length:6},(_,i)=>{const a=i*Math.PI/3;return[Math.cos(a)*64,246, -650+Math.sin(a)*43]});
    const faces=[];
    for(let i=0;i<6;i++){faces.push([top,belt[i],belt[(i+1)%6]]);faces.push([bottom,belt[(i+1)%6],belt[i]]);}
    if(fracture>0){
      const originals=faces.splice(0);
      for(const points of originals){const center=points[0].map((_,j)=>points.reduce((n,p)=>n+p[j],0)/3);for(let i=0;i<3;i++)faces.push([points[i],points[(i+1)%3],center]);}
    }
    const drop=Math.max(0,Math.min(1,(fracture-.24)/.76));
    const fragments=faces.map((points,i)=>{
      const center=points[0].map((_,j)=>points.reduce((n,p)=>n+p[j],0)/3),az=drop*(i%2?1:-1)*(.3+i%4*.2),ax=drop*(.8+i%3*.35);
      const rotated=points.map(p=>{const x=p[0]-center[0],y=p[1]-center[1],z=p[2]-center[2],rx=x*Math.cos(az)-y*Math.sin(az),ry=x*Math.sin(az)+y*Math.cos(az);return[rx,ry*Math.cos(ax)-z*Math.sin(ax),ry*Math.sin(ax)+z*Math.cos(ax)];});
      const ground=90-Math.min(...rotated.map(p=>p[1]));
      const cy=Math.max(ground,center[1]+(90-center[1])*drop*drop+Math.sin(drop*Math.PI)*(12+i%4*6));
      const moved=rotated.map(p=>[center[0]+p[0]+Math.sin(i*2.4)*drop*(24+i%8*8),cy+p[1],center[2]+p[2]+Math.cos(i*2.4)*drop*60]);
      const depth=camera(moved[0].map((_,j)=>moved.reduce((n,p)=>n+p[j],0)/3))[2];return{points:moved,depth,i};
    }).sort((a,b)=>b.depth-a.depth);
    art+='<g class="'+(drop>0?'record-crystal-fragments':'record-crystal')+'">';
    for(const f of fragments){
      const colors=drop>0?['#9cbabe38','#d6e2dc4a','#a9c4c13b','#a6b9c43b','#d3dbce45','#87acb141']:['#7bb6bd55','#caefe378','#8bc9c55c','#8aa3bd61','#c7e5cd65','#559aa963'];
      art+=poly(f.points,colors[f.i%6],fracture>.2?'#d0ddd08a':'#b8e4db9c','stroke-width=".8"');
    }
    art+='</g>';
    if(drop===0){
      art+='<g class="record-core-etching" opacity="'+(1-fracture)+'">';
      for(let i=0;i<10;i++){
        const y=185+i*12,w=13+Math.sin(i*.8)*6;
        art+=line([[-w,y,-607],[0,y+6,-607],[w,y,-607]],'#d8e8bd',.8,.5+light*.3);
      }
      art+=line([[0,348,-635],[18,275,-607],[0,248,-606],[-14,213,-607],[0,145,-636]],'#c6ebd2',1,.7);
      art+='</g>';
    }
    if(fracture>0&&fracture<.65){
      const reveal=Math.min(1,fracture/.25);
      art+='<g class="record-core-cracks" opacity="'+Math.min(1,fracture*7)+'">';
      const cracks=[
        [[-35,235],[-13,248],[-18,271],[3,294],[-5,326],[0,357]],
        [[-13,248],[13,250],[24,272],[45,285]],[[3,294],[28,312],[24,330]],
        [[-35,235],[-24,216],[-30,192],[-8,169],[0,133]],
        [[-24,216],[0,220],[12,202],[36,193]],[[-35,235],[-48,258],[-42,279]]
      ];
      for(const path of cracks){
        const end=reveal*(path.length-1),count=Math.floor(end),points=path.slice(0,count+1);
        if(count<path.length-1){const a=path[count],b=path[count+1];points.push(a.map((v,j)=>v+(b[j]-v)*(end-count)));}
        const world=points.map(([x,y])=>[x,y,-605]);art+=line(world,'#0b2028',1.9,.8)+line(world,'#d8e2d7',.6,.75);
      }
      art+='</g>';
    }
    return art;
  }
  function thrownStone(){
    if(stoneFlight<0)return '';
    const hit=stoneImpact;
    let position;
    if(stoneFlight<hit){
      const t=Math.max(0,(stoneFlight-stoneLaunch)/(hit-stoneLaunch));
      position=[-630+595*t,220+15*t+Math.sin(t*Math.PI)*42,-300-310*t];
    }else{
      const t=Math.min(1,(stoneFlight-hit)/(1-hit));
      position=[-35+145*t,235-145*t+Math.sin(t*Math.PI)*45,-610+90*t];
    }
    const angle=stoneFlight*9,vertices=[[-16,-10,-11],[14,-11,-12],[17,8,-7],[3,16,7],[-15,6,11],[11,-7,11]].map(([x,y,z])=>[position[0]+x*Math.cos(angle)-y*Math.sin(angle),position[1]+x*Math.sin(angle)+y*Math.cos(angle),position[2]+z]);
    const faces=[[0,1,2],[0,2,3],[0,3,4],[1,5,2],[2,5,3],[3,5,4],[0,4,5],[0,5,1]].map((indices,i)=>({points:indices.map(j=>vertices[j]),i}));
    faces.sort((a,b)=>camera(b.points[0])[2]-camera(a.points[0])[2]);
    let art='<g class="record-thrown-stone" data-flight="'+stoneFlight+'" data-impact="'+(stoneFlight>=hit)+'">';
    if(stoneFlight<hit&&!reduced){
      for(let i=1;i<=3;i++){
        const q=Math.max(0,(stoneFlight-stoneLaunch)/(hit-stoneLaunch)-i*.055);
        art+=line([[-630+595*q,220+15*q+Math.sin(q*Math.PI)*42,-300-310*q],position],'#c3c1b0',2-i*.35,.22/i);
      }
    }
    for(const f of faces)art+=poly(f.points,['#6b7068','#8a8977','#555f5c','#a09b83'][f.i%4],'#b2af9544','stroke-width=".5"');
    return art+'</g>';
  }
  function impactEffects(){
    if(stoneFlight<stoneImpact)return '';
    const t=(stoneFlight-stoneImpact)/(1-stoneImpact),fade=Math.max(0,1-t/.8);
    if(fade===0)return '';
    let art='<g class="record-impact-debris" opacity="'+fade+'">';
    if(t<.24){
      const opacity=Math.sin(Math.PI*t/.24)*.36;
      art+='<g class="record-impact-dust" opacity="'+opacity+'" style="filter:blur(1px)">';
      for(let i=0;i<7;i++){
        const x=-35+Math.sin(i*2.4)*(8+t*65),y=235+Math.cos(i*2.4)*(7+t*40),r=3+t*28;
        art+=poly(Array.from({length:13},(_,j)=>[x+Math.cos(j*Math.PI/6)*r,y+Math.sin(j*Math.PI/6)*r*.7,-587]),'#aebcb955');
      }
      art+='</g>';
    }
    for(let i=0;i<38;i++){
      const a=i*2.4,speed=80+i%6*23,x=-35+Math.cos(a)*speed*t,y=Math.max(92,235+Math.sin(a)*speed*t-240*t*t),z=-600+Math.sin(i*1.7)*90*t;
      const size=1.5+i%4;
      art+=poly([[x,y+size,z],[x+size,y-size,z+2],[x-size,y,z-2]],i%3?'#c3d6d06b':'#e1e5d985');
    }
    for(let i=0;i<12;i++){
      const x=-70+i*12,y=92+Math.sin(i*1.8)*10+t*17,size=(2+t*8)*(1-t);
      art+=poly([[x-size,y,-570],[x,y+size,-570],[x+size,y,-570]],'#b3c7bc25');
    }
    return art+'</g>';
  }
  function secretPassageArt(){
    if(!storyRevisit||secretOpen<=0)return '';
    const x=650,near=-210,far=-490,top=340;
    let art='<g class="record-secret-interior">';
    art+=poly([[1260,0,near],[1260,top,near],[1260,top,far],[1260,0,far]],'#030b12');
    for(const z of [near,far])art+=poly([[x,0,z],[1260,0,z],[1260,top,z],[x,top,z]],z===near?'#20333c':'#2a3b40');
    art+=poly([[x,0,near],[x,0,far],[1260,0,far],[1260,0,near]],'#17292e');
    art+=poly([[x,top,near],[1260,top,near],[1260,top,far],[x,top,far]],'#0b1822');
    for(const depth of [760,900,1040,1180])art+=line([[depth,1,near],[depth,1,far]],'#79988e',1,.22);
    return art+'</g>';
  }
  function secretWallArt(){
    if(!storyRevisit)return '';
    const x=648,near=-210,far=-490,top=340;
    const wall=(points,color,stroke='none',extra='')=>poly(points.map(([y,z])=>[x,y,z]),color,stroke,extra);
    let art='<g class="record-secret-wall" data-open="'+secretOpen+'">';
    const edge=near+(far-near)*secretOpen;
    // At rest the original wall (including its ribs) is left untouched.
    if(secretOpen>0&&secretOpen<1){
      art+=poly([[x,0,edge],[x,top,edge],[x+22,top,edge],[x+22,0,edge]],'#10222b');
    }
    if(canLook&&secretOpen===0&&!secretMoving){
      const center=camera([x,185,-350]);
      if(center[2]>=15){
        const [sx,sy]=screen(center);
        const diamond=[[275,-350],[185,-260],[95,-350],[185,-440]];
        const outline=wall(diamond,'none');
        art+='<g class="beyond-passage" aria-disabled="false"><g class="passage-invitation" style="--invitation-x:'+sx.toFixed(2)+'px;--invitation-y:'+sy.toFixed(2)+'px" pointer-events="none">'+outline+outline+'</g></g>';
        art+=wall([[90,-250],[280,-250],[280,-450],[90,-450]],'transparent','none','data-record-secret="true" role="button" tabindex="0" aria-label="足跡の先の壁を押す"');
      }
    }
    if(canLook&&secretOpen===1)art+=wall([[0,near],[top,near],[top,far],[0,far]],'transparent','none','data-record-storage="true" role="button" tabindex="0" aria-label="物資保管室へ進む"');
    return art+'</g>';
  }
  async function secretOpenedConversation(current){
    ownsDialogue=true;
    try{
      for(const [speaker,text] of [
        [0,'わっ！　こんなところにも通路があったんだ！'],
        [2,'足跡を残した人も、ここを通ったんでしょうね。'],
        [1,'この先は私たちも知らない。慎重に進もう。']
      ]){
        if(!active||current!==token)return;
        if(!await root.SanctuaryRoomDialogue.say(speaker,['「'+text+'」'])||!active||current!==token)return;
      }
      beginExploration();
    }finally{if(current===token)ownsDialogue=false;}
  }
  function openSecretWall(){
    if(!active||!canLook||ownsDialogue||secretMoving||secretOpen>=1||!storyRevisit)return;
    canLook=false;pointer=null;secretMoving=true;
    const current=token,start=performance.now(),fromYaw=pose.yaw,fromPitch=lookPitch;
    const target=Math.atan2(650-pose.x,pose.z+350)*180/Math.PI;
    const turn=((target-fromYaw)%360+540)%360-180;
    root.SanctuaryAudio?.solvePuzzle?.();
    function tick(now){
      if(!active||current!==token)return;
      const t=Math.min(1,(now-start)/(reduced?240:2400)),focus=Math.min(1,t*3),ease=focus*focus*(3-2*focus);
      pose.yaw=fromYaw+turn*ease;lookPitch=fromPitch*(1-ease);
      const slide=Math.max(0,(t-.2)/.8);secretOpen=slide*slide*(3-2*slide);
      if(!reduced){shakeX=Math.sin(t*210)*Math.sin(slide*Math.PI)*1.2;shakeY=Math.cos(t*173)*Math.sin(slide*Math.PI)*.7;}
      render();
      if(t<1)frame=requestAnimationFrame(tick);
      else{
        frame=null;secretMoving=false;shakeX=0;shakeY=0;
        try{root.localStorage?.setItem(secretKey,'open');}catch(error){console.warn(error);}
        if(root.SanctuaryRoomDialogue)secretOpenedConversation(current);else beginExploration();
      }
    }
    frame=requestAnimationFrame(tick);
  }
  function render(){
    let art=secretPassageArt()+poly([[-650,0,1100],[650,0,1100],[650,0,-1200],[-650,0,-1200]],'#1b2c32');
    art+=poly([[-650,620,-1200],[650,620,-1200],[650,620,1100],[-650,620,1100]],'#0b1822');
    art+=poly([[-650,0,-1200],[650,0,-1200],[650,620,-1200],[-650,620,-1200]],'#334345');
    for(const side of [-1,1]){
      const x=side*650;
      if(side===1&&storyRevisit&&secretOpen>0){
        const edge=-210-280*secretOpen;
        art+=poly([[x,0,1100],[x,620,1100],[x,620,-210],[x,0,-210]],'#20333c');
        art+=poly([[x,340,-210],[x,620,-210],[x,620,edge],[x,340,edge]],'#20333c');
        art+=poly([[x,0,edge],[x,620,edge],[x,620,-1200],[x,0,-1200]],'#20333c');
      }else art+=poly([[x,0,1100],[x,620,1100],[x,620,-1200],[x,0,-1200]],side<0?'#2a3b40':'#20333c');
      for(const z of [100,-350,-850])art+=line([[x,side===1&&storyRevisit&&secretOpen>0&&z<=-210&&z>=-210-280*secretOpen?340:0,z],[x,540,z],[side*450,620,z],[0,620,z]],'#79988e',2,.35);
    }
    for(let z=1020;z>=-1200;z-=180)art+=line([[-650,1,z],[650,1,z]],'#77948d',1,.2);
    for(let x=-600;x<=600;x+=150)art+=line([[x,1,1100],[x,1,-1200]],'#77948d',1,.15);
    for(let y=70;y<620;y+=90)art+=line([[-650,y,-1199],[650,y,-1199]],'#13242c',1,.5);
    for(let row=0;row<7;row++)for(let col=0;col<10;col++){
      const x=-650+col*140+(row%2)*55,y=38+row*84;
      art+=line([[x,y,-1198],[x+110,y,-1198],[x+110,y+66,-1198]],'#a7b4a2',.65,.1);
    }
    for(const x of [-520,520]){
      art+=poly([[x-17,140,-1196],[x+17,140,-1196],[x+17,560,-1196],[x-17,560,-1196]],'#46564d','#7e948044');
      for(let y=160;y<550;y+=30)art+=line([[x-9,y,-1194],[x,y+9,-1194],[x+9,y,-1194]],'#b5b68b',1,.4);
    }
    for(const y of [140,550])art+=line([[-535,y,-1193],[535,y,-1193]],'#9aa680',2,.5);
    art+='<g class="record-faint-footprints" opacity=".16">';
    for(let i=0;i<13;i++){
      const t=i/12,x=-225-395*t,z=310-580*t,dx=-395,dz=-580,length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length;
      const offset=i%2?10:-10,cx=x-uz*offset,cz=z+ux*offset;
      const print=points=>points.map(([across,along])=>[cx-uz*across+ux*along,1.6,cz+ux*across+uz*along]);
      art+=poly(print([[-4,-11],[4,-11],[5,-5],[4,2],[-4,2],[-5,-5]]),'#b9b6a0');
      art+=poly(print([[-4,5],[4,5],[5,12],[2,16],[-3,15],[-5,10]]),'#b9b6a0');
    }
    art+='</g>';
    if(storyRevisit){
      art+='<g class="record-return-footprints" data-destination="right-wall" opacity=".22">';
      for(let i=0;i<23;i++){
        const t=i/22,x=20+610*t,z=1000-1350*t+100*Math.sin(t*Math.PI);
        const dx=610,dz=-1350+100*Math.PI*Math.cos(t*Math.PI),length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length;
        const offset=i%2?11:-11,cx=x-uz*offset,cz=z+ux*offset;
        const print=points=>points.map(([across,along])=>[cx-uz*across+ux*along,1.8,cz+ux*across+uz*along]);
        art+=poly(print([[-4,-11],[4,-11],[5,-5],[4,2],[-4,2],[-5,-5]]),'#c7bea8');
        art+=poly(print([[-4,5],[4,5],[5,12],[2,16],[-3,15],[-5,10]]),'#c7bea8');
      }
      art+='</g>';
    }
    art+=secretWallArt();
    // 入ってきた後壁の扉。振り返ったときだけ開口部が視野に入る。
    art+=poly([[-650,0,1100],[-145,0,1100],[-145,620,1100],[-650,620,1100]],'#243a42');
    art+=poly([[145,0,1100],[650,0,1100],[650,620,1100],[145,620,1100]],'#243a42');
    const doorway=[[-145,0,1098],[-145,290,1098]];
    for(let i=0;i<=32;i++){const angle=Math.PI-i*Math.PI/32;doorway.push([Math.cos(angle)*145,290+Math.sin(angle)*130,1098]);}
    doorway.push([145,0,1098]);
    for(let i=0;i<32;i++){
      const a=Math.PI-i*Math.PI/32,b=Math.PI-(i+1)*Math.PI/32;
      art+=poly([[Math.cos(a)*145,290+Math.sin(a)*130,1100],[Math.cos(b)*145,290+Math.sin(b)*130,1100],[Math.cos(b)*145,620,1100],[Math.cos(a)*145,620,1100]],'#2a4047');
    }
    art+=poly(doorway,'#040e17','#91b4a4', 'class="record-exit-door" data-record-exit="true" role="button" tabindex="'+(canLook?0:-1)+'" aria-disabled="'+!canLook+'" aria-label="開いた扉から戻る"');
    art+=line(doorway.concat([doorway[0]]),'#b8c7a8',2,.6);
    for(const side of [-1,1]){
      art+=line([[side*160,0,1097],[side*160,295,1097],[side*110,405,1097],[0,442,1097]],'#819e91',3,.45);
      art+=line([[side*90,0,1101],[side*90,250,1101],[0,365,1101]],'#668c85',1,.35);
    }
    // 側面の保守通路と、人の手が入った補修金具。
    art+=poly([[-649,0,-190],[-649,300,-190],[-649,320,-370],[-649,0,-370]],'#040e17','#79958a','class="record-service-passage record-exit-door" data-record-forward="true" role="button" tabindex="'+(canLook?0:-1)+'" aria-disabled="'+!canLook+'" aria-label="脇の通路の奥へ進む"');
    for(const z of [-195,-365])art+=line([[-648,40,z],[-648,280,z]],'#bdac7a',3,.7);
    for(const z of [-500,-920])art+=poly([[-270,0,z],[270,0,z],[270,15,z-35],[-270,15,z-35]],'#050e18','#617e7a');
    // 岩肌に重なる投影。前の頁を残しながら次の図像へ移る。
    art+='<g class="record-wall-projection" opacity="'+light+'">';
    if(previousPage!==page&&pageFade<1)art+=projection(previousPage,1-pageFade);
    art+=projection(page,pageFade);
    art+='</g>';
    // 溝を囲む低い柵。正面から中枢へ渡れないことを見せる。
    for(const side of [-1,1])for(const z of [-500,-920])art+=line([[side*270,0,z],[side*270,75,z],[side*210,75,z]],'#98aa95',3,.6);
    for(const [r,y]of [[175,14],[151,35],[122,80]]){
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
        art+=poly([[Math.cos(a)*r,y,-650+Math.sin(a)*r*.6],[Math.cos(b)*r,y,-650+Math.sin(b)*r*.6],[Math.cos(b)*r,y-18,-650+Math.sin(b)*r*.6],[Math.cos(a)*r,y-18,-650+Math.sin(a)*r*.6]],i%3?'#30494d':'#45615e','#81968b44');
      }
    }
    const rotation=reduced?0:clock*.00008*light*(1-fracture);
    for(const [r,y]of [[108,117],[142,151]]){
      art+=line(Array.from({length:65},(_,i)=>{const a=i*Math.PI/32+rotation;return[Math.cos(a)*r,y,-650+Math.sin(a)*r*.5]}),'#b6b994',2,.7);
      for(let i=0;i<16;i++){const a=i*Math.PI/8+rotation;art+=line([[Math.cos(a)*r,y,-650+Math.sin(a)*r*.5],[Math.cos(a)*(r-9),y,-650+Math.sin(a)*(r-9)*.5]],'#d6d7ab',1,.6);}
    }
    if(light>0){
      art+='<g class="record-light-beam" opacity="'+light+'">';
      for(let i=0;i<7;i++){
        const x=-420+i*140;
        art+=poly([[0,250,-650],[x-45,220,-1190],[x+45,475,-1190]],'#c7edc707');
      }
      art+='</g>';
      for(let i=0;i<32;i++){
        const x=Math.sin(i*2.4)*100,z=-700-i*13,y=165+(i*31+(reduced?0:clock*.009))%220;
        art+=line([[x,y,z],[x+1.1,y+1,z]],'#d5e8bf',1.5,light*(.1+.15*Math.sin(i+clock*.0005)**2));
      }
    }
    art+=crystal();
    art+=thrownStone();
    art+=impactEffects();
    scene.innerHTML=art;
  }
  function idle(current){
    if(frame!==null)cancelAnimationFrame(frame);frame=null;
    if(reduced)return;
    function tick(now){if(!active||current!==token)return;clock=now;render();frame=requestAnimationFrame(tick);}
    frame=requestAnimationFrame(tick);
  }
  function animate(step,current){
    if(frame!==null)cancelAnimationFrame(frame);frame=null;
    const fromPitch=lookPitch,from={...pose},to=poses[step.camera]||pose,fromLight=light,toLight=step.light??light,fromFracture=fracture,toFracture=step.fracture??fracture;
    if(step.page){previousPage=page;page=step.page;pageFade=0;}
    const duration=reduced?120:step.duration||(step.camera?1450:0),start=performance.now();
    return new Promise(resolve=>{
      finish=resolve;
      function tick(now){
        if(!active||current!==token){finish=null;resolve(false);return;}
        clock=now;const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1,ease=t*t*(3-2*t);
        if(step.throwStone&&!reduced){
          let cameraFrom,cameraTo,progress;
          if(t<stoneLaunch){cameraFrom=from;cameraTo=poses.throwLook;progress=Math.min(1,t/.26);}
          else if(t<stoneImpact){cameraFrom=poses.throwLook;cameraTo=poses.strike;progress=Math.min(1,(t-stoneLaunch)/(.41-stoneLaunch));}
          else if(t<.53){cameraFrom=poses.strike;cameraTo=poses.strike;progress=1;}
          else{cameraFrom=poses.strike;cameraTo=poses.pullback;progress=(t-.53)/.47;}
          const cameraEase=progress*progress*(3-2*progress);
          for(const key of Object.keys(from))pose[key]=cameraFrom[key]+(cameraTo[key]-cameraFrom[key])*cameraEase;
        }else{
          const target=step.throwStone?poses.pullback:to;
          for(const key of Object.keys(from))pose[key]=from[key]+(target[key]-from[key])*ease;
        }
        if(step.pitch!==undefined)lookPitch=fromPitch+(step.pitch-fromPitch)*ease;
        if(step.page)pageFade=ease;
        const impact=step.throwStone ? stoneImpact : .28;
        if(step.throwStone)stoneFlight=t>=stoneLaunch?t:-1;
        const destruction=Math.max(0,Math.min(1,(t-impact)/(1-impact)));
        fracture=fromFracture+(toFracture-fromFracture)*(step.fracture?Math.pow(destruction,.6):ease);
        const kick=step.throwStone&&!reduced&&t>=impact?Math.exp(-destruction*16)*(1-Math.exp(-destruction*160)):0;
        shakeX=Math.sin((t-impact)*530)*kick*4;shakeY=Math.cos((t-impact)*670)*kick*2.8;
        light=fromLight+(toLight-fromLight)*(step.fracture?Math.min(1,destruction*1.45):ease);
        if(step.fracture&&t>=impact&&!cracked){cracked=true;crack.play().catch(error=>console.warn(error));}
        render();
        if(t<1)frame=requestAnimationFrame(tick);else{frame=null;finish=null;resolve(true);}
      }
      frame=requestAnimationFrame(tick);
    });
  }
  async function run(current){
    for(index=0;index<steps.length;index++){
      if(!active||current!==token)return;
      const step=steps[index];
      if(!await animate(step,current)||!active||current!==token)return;
      if(step.speaker!==undefined){
        idle(current);ownsDialogue=true;
        const completed=await root.SanctuaryRoomDialogue.say(step.speaker,[step.thought?'（'+step.text+'）':'「'+step.text+'」']);
        if(current===token)ownsDialogue=false;
        if(!completed||!active||current!==token)return;
      }
    }
    markRecordRead();beginExploration();
  }
  function stop(){
    active=false;canLook=false;secretMoving=false;pointer=null;suppressExit=false;lookPitch=0;view.classList?.remove('record-explorable');$('recordHint').textContent='';shakeX=0;shakeY=0;token++;if(frame!==null)cancelAnimationFrame(frame);frame=null;finish?.(false);finish=null;
    if(ownsDialogue){ownsDialogue=false;root.SanctuaryRoomDialogue.close();}
    crack.pause();crack.currentTime=0;
  }
  const revisitReadKey='glassbeatSanctuaryRecordRevisitReadV1';
  async function revisitConversation(current){
    const lines=[
      [0,'やっぱり、結晶は壊れたままだね。'],
      [1,'あの壁画の続き、気になるんだけどなあ。'],
      [0,'あれ？　ねえ、ここにも足跡があるよ。'],
      [1,'昨日はなかった足跡ね。'],
      [2,'私たちが逃げた後に、誰かがここを通ったようね。'],
      [0,'でも、なんでこっちに向かってるんだろう？'],
      [1,'行き止まりに見えるけど……。'],
      [0,'もしかして、この壁の向こうに何かあるんじゃない？']
    ];
    ownsDialogue=true;
    try{
      for(let i=0;i<lines.length;i++){
        if(!active||current!==token)return;
        if(i===2){
          poses.revisitTrail={...poses.wide,yaw:36};
          if(!await animate({camera:'revisitTrail',pitch:23,duration:1100},current)||!active||current!==token)return;
        }
        if(i===6&&!await animate({pitch:0,duration:800},current))return;
        const [speaker,text]=lines[i];
        if(!await root.SanctuaryRoomDialogue.say(speaker,['「'+text+'」'])||!active||current!==token)return;
      }
      try{root.localStorage?.setItem(revisitReadKey,'complete');}catch(error){console.warn(error);}
      beginExploration();
    }finally{if(current===token)ownsDialogue=false;}
  }
  function beginExploration(){
    if(frame!==null)cancelAnimationFrame(frame);frame=null;
    canLook=true;view.classList?.add('record-explorable');
    $('recordHint').textContent='ドラッグで見回す · 入り口の扉で戻る · 脇の通路で先へ';render();
  }
  // SVGは描き直されるため、クリックされたpathではなく画面座標から入口を拾う。
  function portalAt(event){
    if(!Number.isFinite(event.clientX)||!Number.isFinite(event.clientY))return null;
    const rect=scene.getBoundingClientRect(),scale=Math.min(rect.width/1000,rect.height/700);
    if(!scale)return null;
    const sx=(event.clientX-rect.left-(rect.width-1000*scale)/2)/scale;
    const sy=(event.clientY-rect.top-(rect.height-700*scale)/2)/scale;
    if(sx<0||sx>1000||sy<0||sy>700)return null;
    const localX=(sx-500-shakeX)/pose.focal,localY=(320+shakeY-sy)/pose.focal;
    const a=pose.yaw*Math.PI/180,b=lookPitch*Math.PI/180;
    const height=localY*Math.cos(b)-Math.sin(b),depth=localY*Math.sin(b)+Math.cos(b);
    const direction=[localX*Math.cos(a)+depth*Math.sin(a),height,localX*Math.sin(a)-depth*Math.cos(a)];
    const hits=[];
    if(direction[2]>.00001){
      const distance=(1098-pose.z)/direction[2],x=pose.x+direction[0]*distance,y=pose.y+direction[1]*distance;
      if(distance>0&&Math.abs(x)<=145&&y>=0&&y<=290+130*Math.sqrt(1-(x/145)**2))hits.push({kind:'back',distance});
    }
    if(direction[0]<-.00001){
      const distance=(-649-pose.x)/direction[0],z=pose.z+direction[2]*distance,y=pose.y+direction[1]*distance;
      if(distance>0&&z>=-370&&z<=-190&&y>=0&&y<=300+(-190-z)/9)hits.push({kind:'forward',distance});
    }
    if(storyRevisit&&secretOpen===0&&direction[0]>.00001){
      const distance=(648-pose.x)/direction[0],z=pose.z+direction[2]*distance,y=pose.y+direction[1]*distance;
      if(distance>0&&z>=-450&&z<=-250&&y>=90&&y<=280)hits.push({kind:'secret',distance});
    }
    if(storyRevisit&&secretOpen===1&&direction[0]>.00001){
      const distance=(648-pose.x)/direction[0],z=pose.z+direction[2]*distance,y=pose.y+direction[1]*distance;
      if(distance>0&&z>=-490&&z<=-210&&y>=0&&y<=340)hits.push({kind:'storage',distance});
    }
    return hits.sort((a,b)=>a.distance-b.distance)[0]?.kind||null;
  }
  function travelDoor(target,end,onArrive){
    canLook=false;pointer=null;if(frame!==null)cancelAnimationFrame(frame);frame=null;
    const current=token;
    const from={...pose},fromPitch=lookPitch,targetYaw=Math.atan2(target[0]-from.x,from.z-target[1])*180/Math.PI;
    const turn=((targetYaw-from.yaw)%360+540)%360-180;
    const transition={
      turn(t){if(!active)return;pose.yaw=from.yaw+turn*t;lookPitch=fromPitch*(1-t);render();},
      move(t){if(!active)return;pose.x=from.x+(end[0]-from.x)*t;pose.z=from.z+(end[1]-from.z)*t;pose.y=from.y+(185-from.y)*t;render();},
      onArrive(){if(active&&current===token)onArrive();}
    };
    if(root.SanctuaryEntryTransition)root.SanctuaryEntryTransition.run(transition);
    else{transition.turn(1);transition.move(1);transition.onArrive();}
  }
  function enterStorage(){
    if(!active||!canLook||ownsDialogue||secretOpen!==1||root.SanctuaryEntryTransition?.active)return;
    travelDoor([648,-350],[600,-350],()=>{stop();root.SanctuaryStorage?.open();});
  }
  function securityDisabled(){
    try{return JSON.parse(root.localStorage?.getItem('glassbeatSanctuarySecurityV1')||'{}').inspection===true;}
    catch(error){console.warn(error);return false;}
  }
  async function warnActiveSecurity(){
    const current=token;ownsDialogue=true;canLook=false;pointer=null;
    try{
      for(const [speaker,text]of [
        [1,'待って、ブレイカ。まだ警備設備が動いてるよ。'],
        [2,'このまま進めば、昨日のように警報が鳴ってしまうかもしれないわね。'],
        [0,'あっ、そうだったね！']
      ]){
        if(!active||current!==token)return;
        if(!await root.SanctuaryRoomDialogue.say(speaker,['「'+text+'」']))return;
      }
    }finally{if(active&&current===token){ownsDialogue=false;beginExploration();}}
  }
  function enterPassage(){
    if(!active||!canLook||ownsDialogue||root.SanctuaryEntryTransition?.active)return;
    if(storyRevisit&&!securityDisabled()){warnActiveSecurity();return;}
    travelDoor([-649,-280],[-605,-280],()=>{stop();if(storyRevisit&&root.SanctuaryPerformanceLab)root.SanctuaryPerformanceLab.open();else root.SanctuaryDarkPassage.open();});
  }
  function exit(){
    if(!active||!canLook||ownsDialogue||camera([0,200,1100])[2]<20||root.SanctuaryEntryTransition?.active)return;
    travelDoor([0,1100],[0,1040],()=>{stop();root.SanctuaryMural.open();});
  }
  view.addEventListener('pointerdown',event=>{
    if(!active||!canLook||event.isPrimary===false||(event.pointerType==='mouse'&&event.button!==0))return;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY,sx:event.clientX,sy:event.clientY,moved:false};suppressExit=false;
  });
  view.addEventListener('pointermove',event=>{
    if(!canLook||pointer?.id!==event.pointerId)return;
    if(!pointer.moved&&Math.hypot(event.clientX-pointer.sx,event.clientY-pointer.sy)<7)return;
    pointer.moved=true;suppressExit=true;view.setPointerCapture(event.pointerId);
    pose.yaw-=(event.clientX-pointer.x)*.12;lookPitch=Math.max(-25,Math.min(25,lookPitch+(event.clientY-pointer.y)*.08));
    pointer.x=event.clientX;pointer.y=event.clientY;render();
  });
  function release(event){
    if(pointer?.id!==event.pointerId)return;
    const tap=!pointer.moved;if(view.hasPointerCapture(event.pointerId))view.releasePointerCapture(event.pointerId);pointer=null;
    if(tap&&canLook){const portal=portalAt(event);if(portal){suppressExit=true;if(portal==='back')exit();else if(portal==='secret')openSecretWall();else if(portal==='storage')enterStorage();else enterPassage();}}
  }
  view.addEventListener('pointerup',release);
  view.addEventListener('pointercancel',event=>{if(pointer?.id!==event.pointerId)return;if(view.hasPointerCapture(event.pointerId))view.releasePointerCapture(event.pointerId);pointer=null;suppressExit=true;});
  view.addEventListener('click',event=>{
    if(suppressExit){suppressExit=false;return;}
    if(!canLook)return;
    const portal=portalAt(event);
    if(portal==='back')exit();else if(portal==='secret')openSecretWall();else if(portal==='storage')enterStorage();else if(portal==='forward')enterPassage();
    else if(!Number.isFinite(event.clientX)){
      if(event.target.closest('[data-record-storage]')&&secretOpen===1)enterStorage();else if(storyRevisit&&event.target.closest('[data-record-secret]'))openSecretWall();else if(event.target.closest('[data-record-exit]'))exit();else if(event.target.closest('[data-record-forward]'))enterPassage();
    }
  });
  scene.addEventListener('keydown',event=>{
    if(!canLook)return;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();pose.yaw+=event.key==='ArrowLeft'?-12:12;render();}
    else if(event.key==='Enter'||event.code==='Space'){
      if(secretOpen===1&&event.target.closest('[data-record-storage]')){event.preventDefault();enterStorage();}
      else if(storyRevisit&&event.target.closest('[data-record-secret]')){event.preventDefault();openSecretWall();}
      else if(event.target.closest('[data-record-exit]')){event.preventDefault();exit();}
      else if(event.target.closest('[data-record-forward]')){event.preventDefault();enterPassage();}
    }
  });
  function replaySecretWall(){
    if(!active||!storyRevisit||!canLook||ownsDialogue||secretMoving||root.SanctuaryEntryTransition?.active)return false;
    secretOpen=0;
    try{root.localStorage?.setItem(secretKey,'closed');}catch(error){console.warn(error);}
    pose.yaw=Math.atan2(650-pose.x,pose.z+350)*180/Math.PI;lookPitch=0;
    pointer=null;suppressExit=false;render();return true;
  }
  function resetAfterWatch(){
    if(!root.SanctuaryMural?.watchCleared)return false;
    root.SanctuaryEntryTransition?.cancel?.();root.SanctuaryStorage?.stop();root.SanctuarySecurity?.stop();root.SanctuaryPerformanceLab?.stop();root.SanctuaryGlassLab?.stop();root.SanctuaryGuardian?.stop();root.sessionStorage?.removeItem?.('glassbeatSanctuaryGuardianReturnV1');root.SanctuaryAuth?.reset();stop();
    try{
      for(const [key,value]of [
        ['glassbeatSanctuaryGuardianV1',JSON.stringify({defeated:false,intro:false,victorySeen:false,archiveRead:false})],['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:false,stage:0,complete:false})],[revisitReadKey,'pending'],[secretKey,'closed'],['glassbeatSanctuaryFlashlightV1','missing'],['glassbeatSanctuaryPerformanceLabV1',JSON.stringify({intro:false,read:[],complete:false})],['glassbeatSanctuarySecurityV1',JSON.stringify({intro:false,inspection:false})],
        ['glassbeatSanctuaryStorageIntroV1','pending'],
        ['glassbeatSanctuaryStorageInvestigationV1',JSON.stringify({read:[],complete:false})]
      ])root.localStorage?.setItem(key,value);
    }catch(error){console.warn(error);}
    root.SanctuaryAudio?.setNight?.(false);root.SanctuaryMural.open();return true;
  }
  document.addEventListener('keydown',event=>{
    if((!root.Chapter6Access||root.Chapter6Access.debug)&&event.ctrlKey&&event.shiftKey&&event.code==='KeyO'&&!event.repeat){
      const room=root.document.getElementById('roomView');
      if(room&&!room.hidden&&room.dataset?.room==='2'&&root.SanctuaryIsabelPuzzle?.resetPractice?.()){event.preventDefault();return;}
      if(root.SanctuarySecurity?.resetBeforeBetrayal?.()||root.SanctuaryGuardian?.resetBeforeEntrance?.()||root.SanctuaryGlassLab?.resetBeforeModel?.()||resetAfterWatch())event.preventDefault();
    }
  });
  root.SanctuaryRecordRoom={
    get explorable(){return canLook;},get cameraPose(){return {...pose,pitch:lookPitch};},get active(){return active;},get step(){return index;},replaySecretWall,resetAfterWatch,stop,
    open({explore=false}={}){
      if(!root.SanctuaryMural?.checkpointSaved)return false;
      storyRevisit=isStoryRevisit();
      try{secretOpen=root.localStorage?.getItem(secretKey)==='open'?1:0;}catch(error){secretOpen=0;}
      const skipDialogue=explore||hasReadRecord()||storyRevisit;
      stop();active=true;index=-1;cracked=false;clock=0;pose={...poses.wide};light=0;fracture=0;page=0;previousPage=0;pageFade=1;stoneFlight=-1;shakeX=0;shakeY=0;
      if(skipDialogue){index=steps.length;pose={...poses.wide};fracture=1;page=6;previousPage=6;stoneFlight=1;}
      showView('record');render();
      let revisitRead=false;try{revisitRead=root.localStorage?.getItem(revisitReadKey)==='complete';}catch(error){console.warn(error);}
      if(storyRevisit&&!explore&&!revisitRead&&root.SanctuaryRoomDialogue)revisitConversation(token);
      else if(skipDialogue)beginExploration();else run(token);return true;
    }
  };
  document.addEventListener('DOMContentLoaded',()=>{
    if(root.SanctuaryBetrayalEnding?.complete){root.showView('hall');return;}
    const returning=root.location?.search?.includes('return=facility-failed')||root.location?.search?.includes('return=facility-return');
    if(returning&&root.SanctuaryMural?.checkpointSaved)root.SanctuaryRecordRoom.open({explore:true});
    else if(root.SanctuaryMural?.watchCleared&&root.SanctuaryMural?.checkpointSaved)root.SanctuaryMural.open();
    else if(isStoryRevisit()){
      root.showView('hall');
      root.SanctuaryRevisit?.hall();
    }
    else if(root.SanctuaryMural?.checkpointSaved)root.SanctuaryMural.open();
  });
})(globalThis);
