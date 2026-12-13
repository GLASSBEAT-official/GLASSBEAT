(function(root){
  const view=document.getElementById('muralView'),scene=document.getElementById('muralScene'),watchOverlay=document.getElementById('muralWatchOverlay');
  let holdMode=false,holdFrame=null,holdLast=0,watchCaught=-1,watchShade=0;
  let active=false,z=80,yaw=-65,pitch=0,pointer=null,suppress=false,frame=null,moving=false;
  const watchSafeZ=-2600,watchClearKey='glassbeatSanctuaryWatchClearV1';
  function watchCleared(){try{return root.localStorage?.getItem(watchClearKey)==='complete';}catch(error){console.warn(error);return false;}}
  function saveWatchClear(value){try{root.localStorage?.setItem(watchClearKey,value);}catch(error){console.warn('Watch progress could not save:',error);}}
  let watchExitPlayed=false;
  let introSuspended=false,introWaitResolve=null;
  let talking=false,dialogueToken=0,middleDialoguePlayed=false,gateDialoguePlayed=false,gateReady=false;
  let inscriptionOpacity=0,songPulse=0,finishEffect=null;
  const checkpointKey='glassbeatSanctuaryRecordCheckpointV1';
  function hasCheckpoint(){try{return root.localStorage?.getItem(checkpointKey)==='gate-open';}catch(error){console.warn(error);return false;}}
  function saveCheckpoint(value){try{root.localStorage?.setItem(checkpointKey,value);}catch(error){console.warn('Gate checkpoint could not save:',error);}}
  const seenKey='glassbeatSanctuaryMuralDialoguesV1';
  let seen={};
  try{seen=JSON.parse(root.localStorage?.getItem(seenKey)||'{}')||{};}catch(error){console.warn(error);}
  function markSeen(name){seen[name]=true;try{root.localStorage?.setItem(seenKey,JSON.stringify(seen));}catch(error){console.warn(error);}}
  let puzzleRumbling=false,gateAmbient=0,gateEventStart=0,gateFinal=0,gateMarkFade=0,gateLightOpacity=1,gateWave=null,gateCharge=0,gateOpen=0,gateGlow=0,gateFrame=null,gateAnimationResolve=null;
  function animateGate(duration,update){
    if(gateFrame!==null)cancelAnimationFrame(gateFrame);gateAnimationResolve?.(false);
    return new Promise(resolve=>{
      gateAnimationResolve=resolve;const start=performance.now();
      function step(now){
        if(!active){gateFrame=null;gateAnimationResolve=null;resolve(false);return;}
        const t=Math.min(1,(now-start)/duration);update(t);render();
        if(t<1)gateFrame=requestAnimationFrame(step);else{gateFrame=null;gateAnimationResolve=null;resolve(true);}
      }
      gateFrame=requestAnimationFrame(step);
    });
  }
  const entryDialogue=[
    [0,'わあ、すごい！　ずっと先まで絵が続いてる！'],
    [1,'これ、五線譜？あの遺跡のと同じね。'],
    [2,'そうね。あそこにも壁画があったわ。'],
    [0,'確か、世界が歌から生まれたっていう……。'],
    [1,'『この世界は、ひとつの音楽である。』だったね。'],
    [2,'ええ。あのときは、古い創世神話だと思っていたけれど……。'],
    [0,'ここにも同じような絵があるってことは、何か関係があるのかな？'],
    [1,'そうかもしれないね。見て、鳥も花も、人も、みんな五線の上に描かれてる。'],
    [0,'本当だ。まるで、みんなが音符になってるみたい！']
  ];
  const middleDialogue=[
    [0,'あれ？この人、ガラス化してない？'],
    [1,'そうね、でも、何か変じゃない？'],
    [0,'え？　何が？'],
    [1,'この人、周りの人たちと同じように描かれてる。特別な印もないし、五線もそのまま続いてる。'],
    [2,'そうね。ガラス化しても、まるでなんともないみたい。'],
    [0,'……昔の人は、ガラス化を怖がらなかったのかな？'],
    [1,'不思議ね。今は、みんなガラス化を怖がって、ガラスになった人を助けようとしたり、大げさに騒ぎ立てたりするのに。'],
    [2,'時代によって、同じものでも受け止め方が違うのかもしれないわね。']
  ];
  const watchExitDialogue=[
    [0,'ふう……。もう動いても大丈夫だよね？'],
    [1,'そうね。ここまでは光が届いていないみたい。'],
    [0,'こんなに怖いだるまさんがころんだ、初めてやったよ……。'],
    [2,'随分と厳重な警備だったわね。'],
    [1,'この先に、よほど見られたくないものがあるのかもね。'],
    [0,'よし、先に進もう！']
  ];
  const gateDialogue=[
    [0,'わあ……大きな扉！この奥に、まだ何かあるのかな。'],
    [1,'閉まってるね。真ん中の模様……弦みたい。'],
    [2,'壁画の五線も、ここへ続いているわ。音に関係する仕掛けかもしれないわね。'],
    [null,'inscription'],
    [1,'「歌え」……。歌で開ける扉、ってとこかしら。'],
    [0,'それなら、やってみる！ガラスを砕く歌……！'],
    [null,'shatter'],
    [0,'……あれ？開かない。ちゃんと歌ったのに。'],
    [1,'もしかしたら、歌が違うのかもしれないわね。'],
    [2,'確かに、あの楽譜の歌を歌うという方が自然な気がする。'],
    [1,'砕くためじゃなくて、別の何かを起こすための歌、か。試してみよう。'],
    [0,'うん。今度は、この楽譜の歌……「始マリノ歌」を歌ってみる！']
  ];
  function gateEffect(name,token){
    return new Promise(resolve=>{
      const start=performance.now(),duration=name==='inscription'?3600:2200;
      finishEffect=resolve;
      function step(now){
        if(!active||token!==dialogueToken){finishEffect=null;resolve(false);return;}
        const t=Math.min(1,(now-start)/duration);
        const opacity=Math.min(1,t*4,(1-t)*4);
        if(name==='inscription')inscriptionOpacity=opacity;
        else songPulse=t<1?t:0;
        render();
        if(t<1)frame=requestAnimationFrame(step);
        else{frame=null;finishEffect=null;resolve(true);}
      }
      frame=requestAnimationFrame(step);
    });
  }
  async function playDialogue(lines){
    if(!root.SanctuaryRoomDialogue)return;
    const token=++dialogueToken;talking=true;
    try{
      for(const [speaker,text]of lines){
        if(!active||token!==dialogueToken)return;
        if(speaker===null){if(!await gateEffect(text,token))return;}
        else if(!await root.SanctuaryRoomDialogue.say(speaker,['「'+text+'」']))return;
      }
      if(!active||token!==dialogueToken)return;
      if(lines===entryDialogue||lines===middleDialogue)markSeen(lines===entryDialogue?'entry':'middle');
      if(lines===gateDialogue){gateReady=true;root.SanctuaryGateRhythm?.show();}
    }finally{if(token===dialogueToken)talking=false;}
  }
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function focusThenDialogue(lines,targetYaw,targetPitch=0){
    if(!root.SanctuaryRoomDialogue)return;
    const token=++dialogueToken,start=performance.now(),fromYaw=yaw,fromPitch=pitch;
    const turn=((targetYaw-fromYaw)%360+540)%360-180;
    talking=true;pointer=null;
    function step(now){
      if(!active||token!==dialogueToken)return;
      const t=reduced?1:Math.min(1,(now-start)/1200),ease=t*t*(3-2*t);
      yaw=fromYaw+turn*ease;pitch=fromPitch+(targetPitch-fromPitch)*ease;render();
      if(t<1)frame=requestAnimationFrame(step);
      else{frame=null;playDialogue(lines);}
    }
    if(reduced)step(start);else frame=requestAnimationFrame(step);
  }
  const canEnter=kind=>kind==='back'&&z>=-120;
  function hint(){document.getElementById('muralHint').textContent=holdMode?'長押しでゆっくり進む · 離すと停止 · ドラッグで見回す':z<=-2700?'':'画面をタップして壁画に沿って進む · ドラッグで見回す';}
  const ink='#b8b18b',blue='#99c8cb';
  function camera(p){
    const a=yaw*Math.PI/180,b=pitch*Math.PI/180,dx=p[0],dy=p[1]-175,dz=p[2]-z;
    const x=dx*Math.cos(a)+dz*Math.sin(a),depth=dx*Math.sin(a)-dz*Math.cos(a);
    return[x,dy*Math.cos(b)+depth*Math.sin(b),depth*Math.cos(b)-dy*Math.sin(b)];
  }
  function screen(p){return[500+p[0]*640/p[2],350-p[1]*640/p[2]];}
  function poly(points,fill,stroke='none',extra=''){
    const input=points.map(camera),out=[];
    for(let i=0;i<input.length;i++){
      const a=input[i],b=input[(i+1)%input.length],inside=a[2]>=15,next=b[2]>=15;
      if(inside)out.push(a);
      if(inside!==next){const t=(15-a[2])/(b[2]-a[2]);out.push(a.map((v,j)=>v+(b[j]-v)*t));}
    }
    if(out.length<3)return '';
    return '<path d="'+out.map((p,i)=>(i?'L':'M')+screen(p).map(n=>n.toFixed(2)).join(' ')).join('')+'Z" fill="'+fill+'" stroke="'+stroke+'" '+extra+'/>';
  }
  function line(points,color=ink,width=1,opacity=.65){
    let d='';
    for(let i=1;i<points.length;i++){
      let a=camera(points[i-1]),b=camera(points[i]);if(a[2]<15&&b[2]<15)continue;
      if(a[2]<15||b[2]<15){const t=(15-a[2])/(b[2]-a[2]),p=a.map((v,j)=>v+(b[j]-v)*t);if(a[2]<15)a=p;else b=p;}
      d+='M'+screen(a).map(n=>n.toFixed(2)).join(' ')+'L'+screen(b).map(n=>n.toFixed(2)).join(' ');
    }
    return d?'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" opacity="'+opacity+'"/>':'';
  }
  // 壁画の座標は左壁面上の距離と高さ。すべて通路と同じ透視投影で描く。
  function muralLine(points,color=ink,width=1.5){return line(points.map(([u,v])=>[-183,v,-u]),color,width,.8);}
  function loop(u,v,rx,ry,color=ink){return muralLine(Array.from({length:25},(_,i)=>{const a=i*Math.PI/12;return[u+Math.cos(a)*rx,v+Math.sin(a)*ry]}),color);}
  function pigment(points,fill,stroke=ink){return poly(points.map(([u,v])=>[-182.8,v,-u]),fill,stroke,'stroke-width=".7" opacity=".9"');}
  function watchEye(u,v,scale=1){
    const oval=(rx,ry,color)=>poly(Array.from({length:17},(_,i)=>{
      const a=i*Math.PI/8;return[-182.5,v+Math.sin(a)*ry*scale,-(u+Math.cos(a)*rx*scale)];
    }),color);
    return '<g class="mural-watch-eye">'+oval(5,3.2,'#fd140f')+oval(2.8,1.8,'#ffb09a')+oval(.65,1.7,'#3b0004')+'</g>';
  }
  function person(u,v,scale=1,color=ink){
    const p=points=>muralLine(points.map(([x,y])=>[u+x*scale,v+y*scale]),color,1.6);
    const f=(points,fill)=>pigment(points.map(([x,y])=>[u+x*scale,v+y*scale]),fill,color);
    // 横顔、髪飾り、肩衣と裾の広い祭服。輪郭のある奉唱者として描く。
    let art=f([[-12,65],[-13,78],[-7,87],[5,88],[11,81],[10,74],[16,70],[10,67],[8,60],[-2,58]],'#c0ad83');
    art+=f([[-15,62],[-15,80],[-8,91],[5,92],[12,83],[3,85],[-4,79],[-5,65]],'#667c77');
    art+=f([[-11,60],[-20,51],[-19,36],[-27,2],[24,2],[14,35],[12,55],[3,61]],'#748d85');
    art+=f([[-15,56],[-8,44],[14,34],[17,44],[2,53],[-2,61]],'#bca47a');
    art+=f([[8,53],[18,48],[26,60],[29,72],[33,74],[34,60],[25,39],[14,38]],'#b6a47f');
    art+=f([[-17,50],[-26,41],[-33,50],[-37,66],[-41,65],[-38,44],[-27,31],[-16,36]],'#b6a47f');
    art+=p([[-8,40],[-16,8],[-10,10]])+p([[1,37],[0,7]])+p([[9,30],[15,7]])+p([[-24,6],[21,6]]);
    art+=p([[-14,82],[7,82]])+p([[5,76],[7,76]])+p([[-6,59],[1,54],[8,58]]);
    art+=loop(u,v+75*scale,24*scale,26*scale,'#a89b72');
    art+=watchEye(u+6*scale,v+76*scale,scale);
    return art;
  }
  function plant(u){
    let art=muralLine([[u,112],[u-6,150],[u+2,198],[u,249]],'#94ad8b');
    for(let i=0;i<5;i++){const y=136+i*20;for(const s of [-1,1]){
      art+=pigment([[u,y],[u+s*12,y+5],[u+s*29,y+26],[u+s*31,y+37],[u+s*14,y+28],[u,y]],i%2?'#718878':'#89967a','#a4b08c');
      art+=muralLine([[u,y],[u+s*23,y+27]],'#b8b18b',.7);
    }}
    for(let i=0;i<7;i++){const a=Math.PI*i/6;art+=pigment([[u,245],[u+Math.cos(a)*25,251+Math.sin(a)*18],[u+Math.cos(a)*18,258+Math.sin(a)*20],[u,245]],'#b0a078');}
    art+=muralLine([[u-25,116],[u+25,116]],ink,2);
    return art;
  }
  function animal(u,type,height=0){
    const f=(points,fill)=>pigment(points.map(([x,y])=>[u+x,y+height]),fill);
    const p=points=>muralLine(points.map(([x,y])=>[u+x,y+height]),ink,1);
    if(type%3===1){
      // 翼を折った聖鳥。重なる羽根と長い尾羽を持つ。
      let bird=f([[-42,138],[-22,163],[-23,181],[-10,192],[13,190],[22,202],[24,219],[33,224],[40,220],[43,214],[52,211],[40,209],[35,190],[28,171],[7,153],[-12,149]],'#899d93');
      bird+=f([[-15,177],[-2,185],[18,182],[10,166],[-8,155],[-26,149]],'#657e7a');
      for(let i=0;i<5;i++)bird+=p([[-12+i*5,177],[-24+i*7,153]]);
      bird+=p([[8,154],[7,135],[0,130],[13,130]])+p([[21,162],[25,139],[18,133],[31,133]])+p([[35,217],[37,217]]);
      return bird+watchEye(u+36,217+height);
    }
    let art=f([[-42,169],[-39,182],[-28,190],[-8,192],[15,188],[24,202],[28,216],[37,218],[42,212],[52,207],[50,201],[37,198],[30,181],[18,167],[-9,161],[-31,163]],'#a89a78');
    for(const [x,bend,end]of [[-30,-33,-39],[-18,-10,-5],[13,17,12],[24,33,38]])art+=f([[x,172],[bend,149],[end,130],[end+7,130],[bend+5,150],[x+6,174]],'#a89a78');
    art+=f([[-39,178],[-50,185],[-55,202],[-48,198],[-43,186]],'#a89a78');
    art+=p([[-29,183],[-9,185],[13,180],[21,187]])+p([[39,210],[41,210]]);
    if(type%3===0){
      for(const s of [-1,1])art+=p([[30+s*3,216],[24+s*8,230],[23+s*11,245],[24+s*8,230],[12+s*13,234],[24+s*8,230],[34+s*10,240]]);
      for(let i=0;i<4;i++)art+=loop(u-22+i*10,177+(i%2)*5+height,1.5,2);
    }else art+=f([[28,216],[24,231],[33,222],[35,216]],'#657e7a');
    return art+watchEye(u+40,210+height);
  }
  // 通路の先で左右に広がる前室。扉と封印は同じ透視投影で描く。
  function gateChamber(){
    let art='<g class="mural-gate-chamber">';
    const face=(points,fill,stroke='none')=>poly(points,fill,stroke);
    art+=face([[-390,0,-2700],[390,0,-2700],[390,0,-3650],[-390,0,-3650]],'#26383c');
    art+=face([[-390,480,-2700],[-390,480,-3650],[390,480,-3650],[390,480,-2700]],'#101e28');
    art+=face([[-390,0,-3650],[390,0,-3650],[390,480,-3650],[-390,480,-3650]],'#304248');
    for(const side of [-1,1]){
      const x=side*390;
      art+=face([[x,0,-2700],[x,480,-2700],[x,480,-3650],[x,0,-3650]],side<0?'#34464a':'#20363f');
      art+=face([[side*185,0,-2700],[x,0,-2700],[x,480,-2700],[side*185,480,-2700]],'#304247');
      for(const at of [-2810,-3190,-3570]){
        art+=line([[x,20,at],[x,450,at]],'#9eaf9c',4,.5);
        art+=line([[x,450,at],[side*300,480,at],[0,480,at]],'#9eaf9c',2,.35);
        art+=face([[x,260,at-10],[x,280,at],[x,260,at+10],[x,240,at]],'#b2d4ca');
      }
    }
    for(let at=-2700;at>=-3650;at-=130)art+=line([[-390,1,at],[390,1,at]],'#81998c',1,.25);
    for(const x of [-300,-150,0,150,300])art+=line([[x,1,-2700],[x,1,-3650]],'#81998c',1,.2);
    const arch=(w,base,spring,rise,depth)=>{
      const points=[[-w,base,depth],[-w,spring,depth]];
      for(let i=0;i<=32;i++){const a=Math.PI-i*Math.PI/32;points.push([Math.cos(a)*w,spring+Math.sin(a)*rise,depth]);}
      points.push([w,base,depth]);return points;
    };
    art+='<g class="mural-sealed-gate" role="img" aria-label="歌の共鳴を受ける封印の付いた大扉">';
    art+=face(arch(282,0,292,160,-3638),'#131f29','#91a494');
    art+=face(arch(257,8,290,140,-3634),'#425252','#a7b59d');
    art+=face(arch(232,12,287,122,-3630),'#030e18','#b1b99b');
    // 扉の移動部分を開口部で切り抜き、左右の壁の内部へ収納する。
    art+='<defs><clipPath id="muralGateAperture" clipPathUnits="userSpaceOnUse">'+face(arch(232,12,287,122,-3620),'white')+'</clipPath></defs>';
    art+='<g class="mural-gate-recess" clip-path="url(#muralGateAperture)">';
    art+=face([[-232,12,-3631],[232,12,-3631],[110,75,-4000],[-110,75,-4000]],'#243d43');
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const x=side*(215-i*30),top=385-i*35;
      art+=line([[x,15+i*17,-3631],[x,top,-3631],[0,top+70-i*10,-3631]],'#8cbcb2',1,.13);
    }
    art+='</g><g class="mural-sliding-leaves" clip-path="url(#muralGateAperture)">';
    const shift=points=>points.map(([x,y,z])=>[x+(x<0?-1:1)*gateOpen*250,y,z]);
    const gateLine=(points,...args)=>line(shift(points),...args);
    const gateFace=(points,...args)=>face(shift(points),...args);
    for(const side of [-1,1]){
      const leaf=[[side*.01,12,-3629],[side*232,12,-3629],[side*232,287,-3629]];
      for(let i=0;i<=24;i++){const a=i*Math.PI/48;leaf.push([side*Math.cos(a)*232,287+Math.sin(a)*122,-3629]);}
      leaf.push([side*.01,409,-3629]);art+=gateFace(leaf,'#122a34','#91a99a');
    }
    if(gateOpen===0)art+=gateLine([[0,12,-3625],[0,409,-3625]],'#abc0ad',2,.8);
    for(const side of [-1,1]){
      art+=gateLine([[side*24,45,-3624],[side*197,45,-3624],[side*197,280,-3624],[side*142,350,-3624],[side*24,390,-3624]],'#8da89c',1.5,.6);
    }
    const patternOpacity=Math.min(1,gateAmbient*(.08+gateCharge*.035)+gateGlow*.65)*(1-gateOpen);
    if(patternOpacity>0){
      art+='<g class="mural-door-awakened-pattern" opacity="'+patternOpacity+'" style="filter:drop-shadow(0 0 5px #b5edcf)">';
      for(const side of [-1,1]){
        const stroke=points=>gateLine(points.map(([x,y])=>[side*x,y,-3618]),'#b6e9cc',1.4,.9);
        art+=stroke([[130,221],[154,221],[174,201],[174,95],[143,64],[65,64]]);
        art+=stroke([[130,231],[146,247],[146,314],[112,348],[40,365]]);
        for(let i=0;i<4;i++){
          const y=112+i*31;
          art+=stroke([[174,y-12],[192,y],[174,y+12],[156,y],[174,y-12]]);
          art+=stroke([[146,284+i*12],[118-i*12,284+i*12]]);
        }
        art+=stroke([[75,66],[75,91],[97,113],[117,113],[129,101],[117,89],[105,101]]);
      }
      art+='</g>';
    }
    art+='</g>';
    const circle=(r,color,width=1.5,opacity=.8)=>line(Array.from({length:97},(_,i)=>[Math.cos(i*Math.PI/48)*r,221+Math.sin(i*Math.PI/48)*r,-3605]),color,width,opacity);
    art+='<g class="mural-resonance-seal" opacity="'+(1-gateOpen)+'">';
    art+=face(Array.from({length:65},(_,i)=>[Math.cos(i*Math.PI/32)*112,221+Math.sin(i*Math.PI/32)*112,-3610]),'#102a33','#6f9b98');
    art+=circle(112,'#9aafa0',1)+circle(100,'#c2e4d5',2)+circle(94,'#739c9b',1,.4);
    for(let i=0;i<40;i++){
      const angle=i*Math.PI/20;
      art+=line([[Math.cos(angle)*113,221+Math.sin(angle)*113,-3603],[Math.cos(angle)*(i%8===0?124:118),221+Math.sin(angle)*(i%8===0?124:118),-3603]],'#8aa99e',1,.7);
    }
    // 世界座標では上が +Y。右上から時計回りに並べる。
    const sealPoints=Array.from({length:5},(_,i)=>{
      const angle=Math.PI/4-i*Math.PI*2/5;
      return[Math.cos(angle)*100,221+Math.sin(angle)*100,-3601];
    });
    for(let i=0;i<5;i++){
      const from=sealPoints[i],to=sealPoints[(i+1)%5];
      art+=line([from,to],'#739b91',1,.3);
      if(i<gateCharge){
        const progress=i===gateCharge-1?gateMarkFade:1;
        const tip=from.map((value,j)=>value+(to[j]-value)*progress);
        art+='<g class="mural-seal-link" data-segment="'+i+'" data-progress="'+progress+'" opacity="'+gateLightOpacity+'" style="filter:drop-shadow(0 0 5px #d9ffb8) drop-shadow(0 0 12px #b7ef9b)">'+line([from,tip],'#eaffca',2.5,1)+'</g>';
        if(progress>0&&progress<1){
          const [x,y,z]=tip;
          art+='<g opacity="'+(Math.sin(progress*Math.PI)*gateLightOpacity)+'" style="filter:drop-shadow(0 0 7px #efffd2)">'+face([[x,y+4,z],[x+3,y,z],[x,y-4,z],[x-3,y,z]],'#fffde2')+'</g>';
        }
      }
    }
    for(let i=0;i<5;i++){
      const [x,y]=sealPoints[i];
      const mark=[[x,y+8,-3601],[x+6,y,-3601],[x,y-8,-3601],[x-6,y,-3601]];
      art+=face(mark,'#3a5a60','#90b0a2');
      if(i<gateCharge){
        const opacity=(i===gateCharge-1?gateMarkFade:1)*gateLightOpacity;
        art+='<g class="mural-seal-lit-mark" opacity="'+opacity+'" style="filter:drop-shadow(0 0 5px #efffc7) drop-shadow(0 0 14px #c8ff8c) drop-shadow(0 0 26px #b5f68c)">'+face(mark,'#efffd2','#fffef0')+'</g>';
      }
    }
    art+=circle(18,'#a8c8c4',1.5)+face([[0,234,-3601],[10,221,-3601],[0,208,-3601],[-10,221,-3601]],'#c3e6d6');
    if(gateAmbient>0){
      art+='<g class="mural-song-aura" opacity="'+gateAmbient+'">';
      const charge=gateCharge/5,time=(performance.now()-gateEventStart)/1000;
      art+=circle(128,'#9cd9ce',1,.18+charge*.3)+circle(136,'#d6e8a5',1,.1+charge*.22);
      for(let i=0;i<20;i++){
        const angle=i*Math.PI/10+(reduced?0:time*.08),radius=140+Math.sin(time*1.5+i)*5;
        const x=Math.cos(angle)*radius,y=221+Math.sin(angle)*radius;
        art+=face([[x,y+2,-3597],[x+1.5,y,-3597],[x,y-2,-3597],[x-1.5,y,-3597]],'#c5eee0');
      }
      art+='</g>';
    }
    if(gateWave!==null){
      const fade=Math.min(1,Math.max(0,gateWave)*6)*gateAmbient;
      art+='<g class="mural-timing-wave" opacity="'+fade+'" style="filter:drop-shadow(0 0 5px #a6e4d4)">'+circle(18+82*gateWave,'#d6f9e8',3,1)+circle(14+82*gateWave,'#8cbeb6',1,.45)+'</g>';
    }
    if(gateGlow>0){
      art+='<g class="mural-hit-particles" opacity="'+gateGlow+'" style="filter:drop-shadow(0 0 5px #d6ffb3)">';
      for(let i=0;i<10+gateCharge*10;i++){
        const angle=i*2.39996,radius=100+(1-gateGlow)*(reduced?8:20+gateCharge*10+i%4*12);
        const x=Math.cos(angle)*radius,y=221+Math.sin(angle)*radius,size=1+gateGlow*(1+gateCharge*.45);
        art+=face([[x,y+size,-3596],[x+size*.6,y,-3596],[x,y-size,-3596],[x-size*.6,y,-3596]],'#f5ffe1');
      }
      for(let layer=0;layer<gateCharge;layer++){
        const radius=105+layer*10+(1-gateGlow)*(15+gateCharge*5);
        art+=circle(radius,layer%2?'#dfffb8':'#c3f4e5',layer===0?2:1,gateGlow*(.3+layer*.08));
      }
      if(gateCharge>=3)for(let i=0;i<gateCharge*3;i++){
        const angle=i*Math.PI*2/(gateCharge*3),inner=115+(1-gateGlow)*20,outer=inner+gateGlow*(8+gateCharge*4);
        art+=line([[Math.cos(angle)*inner,221+Math.sin(angle)*inner,-3596],[Math.cos(angle)*outer,221+Math.sin(angle)*outer,-3596]],'#f2ffd5',1.5,.7);
      }
      art+='</g>';
    }
    if(gateGlow>0)art+='<g opacity="'+gateGlow+'">'+circle(100+(1-gateGlow)*25,'#eeffcf',4)+'</g>';
    if(songPulse>0){
      // 砕く歌の輪は封印に反応せず、そのまま外周を素通りする。
      const fade=songPulse>=.8?0:Math.min(1,songPulse*8)*Math.min(1,(.8-songPulse)*4);
      const radius=18+190*songPulse;
      art+='<g class="mural-song-failed" data-radius="'+radius+'" opacity="'+fade+'" style="filter:drop-shadow(0 0 5px #b6d7cf)">';
      art+=circle(radius,'#c8e8dc',2.5,.85)+circle(radius-4,'#9fc6be',1,.35);
      art+='</g>';
    }
    art+='</g>';
    if(gateFinal>0){
      art+='<g class="mural-gate-release" opacity="'+gateFinal+'" style="filter:drop-shadow(0 0 10px #d4ffe3)">'+circle(120+gateOpen*180,'#d8ffe6',3,.7)+circle(110+gateOpen*150,'#f7f6cf',1,.6)+'</g>';
    }
    if(inscriptionOpacity>0){
      const point=camera([0,65,-3603]);
      if(point[2]>=15){const [x,y]=screen(point);art+='<text class="mural-gate-inscription" x="'+x+'" y="'+y+'" text-anchor="middle" fill="#dfefe4" font-size="'+(30*640/point[2])+'" opacity="'+inscriptionOpacity+'" style="letter-spacing:.14em;pointer-events:none">歌え</text>';}
    }
    return art+'</g></g>';
  }
  function render(){
    let art=gateChamber();
    art+=poly([[-185,0,240],[185,0,240],[185,0,-2700],[-185,0,-2700]],'#233038');
    art+=poly([[-185,350,240],[-185,350,-2700],[185,350,-2700],[185,350,240]],'#101e28');
    art+=poly([[185,0,240],[185,350,240],[185,350,-2700],[185,0,-2700]],'#1a303b');
    art+=poly([[-185,0,-2700],[-185,350,-2700],[-185,350,240],[-185,0,240]],'#304247');
    for(let at=200;at>=-2700;at-=140){
      art+=line([[-185,1,at],[185,1,at]],'#6b8484',.8,.28);
      art+=line([[184,0,at],[184,350,at]],'#080f18',1,.4);
    }
    for(const x of [-140,-70,0,70,140])art+=line([[x,1,240],[x,1,-2700]],'#6b8484',.7,.2);
    for(const y of [35,92,287,325])art+=line([[-184,y,180],[-184,y,-2640]],'#9da991',1,.4);
    for(const y of [70,140,210,280])art+=line([[184,y,240],[184,y,-2700]],'#0d1f2a',1,.5);
    // 顔料の残る帯状の壁画。上下の連続文様が図像を一つの祭礼図にまとめる。
    art+=pigment([[110,108],[2590,108],[2590,281],[110,281]],'#3c4946','#8f9478');
    for(let u=120;u<2580;u+=60){
      art+=muralLine([[u,273],[u+15,265],[u+30,273],[u+45,265],[u+60,273]],'#b7a573',.9);
      art+=pigment([[u+24,117],[u+30,124],[u+36,117],[u+30,110]],'#b3a579');
      art+=muralLine([[u,104],[u+60,104]],'#b7a573',1.2);
    }
    // 長い一続きの五線譜と、歌う人々・動植物の行列。
    for(let i=0;i<5;i++)art+=muralLine([[120,153+i*21],[2580,153+i*21]],ink,1);
    // 始端のト音記号は壁面座標上の曲線として描き、透視投影にも追従させる。
    const clef=[];
    const curves=[
      [[143,137],[164,124],[164,151],[151,182]],
      [[151,182],[139,213],[131,241],[143,256]],
      [[143,256],[162,278],[168,245],[150,228]],
      [[150,228],[126,206],[116,194],[125,179]],
      [[125,179],[138,157],[168,168],[164,189]],
      [[164,189],[161,211],[132,207],[139,187]],
      [[139,187],[142,181],[150,183],[152,188]]
    ];
    for(const [a,b,c,d]of curves)for(let i=0;i<=16;i++){
      const t=i/16,q=1-t;clef.push([0,1].map(j=>q*q*q*a[j]+3*q*q*t*b[j]+3*q*t*t*c[j]+t*t*t*d[j]));
    }
    art+='<g aria-label="ト音記号">'+muralLine(clef,ink,2.1)+loop(143,137,4,4)+'</g>';
    for(let i=0;i<10;i++){
      // 五線の線間に合わせた高低で、人物と動物の行列を旋律として並べる。
      const u=190+i*240;
      const personHeight=[121,152.5,100,142,110.5,131.5,152.5,110.5,142,121][i];
      const animalHeight=[21,-10.5,10.5,-21,0,21,-10.5,10.5,-21,0][i];
      if(i!==5)art+=person(u,personHeight,.95);
      art+=animal(u+90,i,animalHeight);art+=plant(u+170);
      art+=muralLine([[u+70,265],[u+80,272],[u+90,265],[u+100,272],[u+110,265]],blue,1);
      art+=loop(u+140,204,6,4);art+=muralLine([[u+146,204],[u+146,232],[u+157,225]]);
    }
    // 行列の中に一人だけ、結晶の輪郭と面に囲まれた人を描く。
    const c=1390;
    art+=poly([[ -182,114,-c],[-182,143,-(c-55)],[-182,246,-(c-48)],[-182,281,-c],[-182,246,-(c+48)],[-182,143,-(c+55)]],'#8ec8d01c',blue);
    art+=person(c,151,1, '#c3ded5');
    art+=muralLine([[c,114],[c-55,143],[c-48,246],[c,281],[c+48,246],[c+55,143],[c,114]],blue,2);
    art+=muralLine([[c-55,143],[c-26,162],[c-25,239],[c,281],[c+25,239],[c+26,162],[c+55,143]],blue,1);
    // 規則的な図像に、剥落した顔料と細い亀裂を少量重ねる。
    for(let i=0;i<95;i++){
      const u=130+(i*137)%2430,y=119+(i*47)%146;
      art+=pigment([[u,y],[u+3+i%5,y+2],[u+7,y+6],[u+2,y+4]],'#46504a','none');
    }
    for(const u of [410,1030,1810,2370])art+=muralLine([[u,279],[u+7,261],[u+3,248],[u+11,231]],'#34403e',.65);
    for(const at of [40,-540,-1140,-1740,-2340]){
      for(const x of [-184,184]){
        art+=line([[x,18,at],[x,335,at]],'#a7b6a2',3,.45);
        art+=line([[x,18,at-18],[x,335,at-18]],'#0a1821',5,.5);
        art+=poly([[x,272,at-7],[x,251,at-15],[x,232,at-7],[x,251,at+1]],'#b4e4de','#d5efe4');
      }
      art+=line([[-184,336,at],[184,336,at]],'#a7b6a2',2,.3);
    }
    function door(at,kind){
      const points=[[-88,0,at],[-88,230,at]];
      for(let i=0;i<=24;i++){const a=Math.PI-i*Math.PI/24;points.push([Math.cos(a)*88,230+Math.sin(a)*80,at]);}points.push([88,0,at]);
      const enabled=canEnter(kind);
      const visible=poly(points,'#030b13',enabled?'#c2dfc6':'#607b7a',`class="mural-door" data-mural-door="${kind}" role="button" tabindex="${enabled?0:-1}" aria-disabled="${!enabled}" aria-label="${kind==='back'?'分岐の台座へ戻る':'通路の奥へ進む'}"`);
      const target=enabled&&kind==='forward'?poly(points.map(([x,y,z])=>[x*1.5,y*1.12,z]),'transparent','none',`class="mural-door" data-mural-door="forward" aria-hidden="true"`):'';
      return visible+target;
    }
    {
      // A ceiling-mounted stone housing watches only the approach side of this threshold.
      const at=-2580;
      art+='<g class="mural-watch-device">';
      art+=poly([[-48,350,at+30],[48,350,at+30],[48,350,at-30],[-48,350,at-30]],'#101e28');
      art+=poly([[-48,350,at+30],[48,350,at+30],[34,318,at+20],[-34,318,at+20]],'#304247','#607773');
      art+=poly([[-48,350,at+30],[-34,318,at+20],[-34,318,at-20],[-48,350,at-30]],'#1a303b');
      art+=poly([[48,350,at+30],[48,350,at-30],[34,318,at-20],[34,318,at+20]],'#233038');
      art+=poly([[-34,318,at+20],[34,318,at+20],[34,318,at-20],[-34,318,at-20]],'#172a32','#516865');
      art+=poly([[-19,335,at+25],[0,345,at+29],[19,335,at+25],[0,323,at+22]],'#090e15','#76887b');
      art+='<g class="mural-watch-eye">'+poly([[-13,334,at+26],[0,340,at+28],[13,334,at+26],[0,328,at+24]],'#ff3021')+'</g></g>';
      // Light spreads from the lens toward the approach, using the corridor's perspective.
      art+='<g class="mural-watch-beam">';
      const source=[0,334,at+29];
      for(let i=0;i<9;i++){
        const distance=200+i*300,depth=at+29+distance;
        const half=Math.min(181,20+distance*.24),low=Math.max(2,334-distance*.4),high=Math.min(348,334+distance*.06);
        art+=poly([source,[-half,low,depth],[half,low,depth]],'#ff382008');
        art+=poly([source,[-half,high,depth],[-half,low,depth]],'#ff201007');
        art+=poly([source,[half,low,depth],[half,high,depth]],'#ff201007');
      }
      art+=poly([source,[-23,309,at+110],[23,309,at+110]],'#ff6e4b55');
      art+=poly([source,[-9,324,at+64],[9,324,at+64]],'#ffccb299');
      art+='</g>';

    }
    art+=door(235,'back');
    if(gateOpen===1&&(!holdMode||watchCleared()||z<=-3000))art+=poly([[-210,12,-3620],[210,12,-3620],[210,300,-3620],[0,410,-3620],[-210,300,-3620]],'transparent','none','class="mural-door" data-record-entry="true" role="button" tabindex="0" aria-label="記録の間へ進む"');
    scene.innerHTML=art;
    watchOverlay.innerHTML=watchTrapArt();
  }
  function watchTrapArt(){
    let art='';
    if(watchCaught>=0){
      const t=watchCaught,flare=Math.sin(Math.min(1,t/.7)*Math.PI)*.5;
      const radius=Math.max(0,850*(1-t)*(1-t));
      art+='<defs><radialGradient id="muralCaughtRed"><stop offset="0" stop-color="#ff3927" stop-opacity=".15"/><stop offset="1" stop-color="#ff170b" stop-opacity=".85"/></radialGradient><radialGradient id="muralCaughtVignette" gradientUnits="userSpaceOnUse" cx="500" cy="350" r="'+Math.max(1,radius)+'"><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="1"/></radialGradient></defs>';
      art+='<g class="mural-watch-caught" data-progress="'+t+'"><rect width="1000" height="700" fill="url(#muralCaughtRed)" opacity="'+flare+'"/><rect width="1000" height="700" fill="url(#muralCaughtVignette)" opacity="'+Math.min(1,t*4)+'"/></g>';
    }
    if(watchShade>0)art+='<rect class="mural-watch-blackout" width="1000" height="700" fill="#000" opacity="'+watchShade+'"/>';
    return art;
  }
  async function watchIntroduction(){
    if(!root.SanctuaryRoomDialogue||seen.watchIntro){startWatch();return;}
    const token=++dialogueToken;talking=true;pointer=null;
    const valid=()=>active&&token===dialogueToken;
    const say=(speaker,text)=>root.SanctuaryRoomDialogue.say(speaker,['「'+text+'」']);
    try{
      if(!await say(0,'ここは昨日と変わってないみたいだね。')||!valid())return;
      introSuspended=true;root.SanctuaryWatch?.heartbeat?.(true);root.SanctuaryAudio?.suspend();view.classList?.add('mural-watch-red');
      const wait=duration=>new Promise(resolve=>{
        introWaitResolve=resolve;const start=performance.now();
        function step(now){
          if(!valid()){resolve(false);return;}
          if(now-start<duration){frame=requestAnimationFrame(step);return;}
          frame=null;introWaitResolve=null;resolve(true);
        }
        frame=requestAnimationFrame(step);
      });
      if(!await wait(350)||!valid())return;
      const lightDuration=wait(1850).then(ok=>{
        if(ok&&valid()){
          view.classList?.remove('mural-watch-red');root.SanctuaryWatch?.heartbeat?.(false);introSuspended=false;root.SanctuaryAudio?.resume();
        }
        return ok;
      });
      const results=await Promise.all([say(1,'二人とも、止まって！'),lightDuration]);
      if(!results.every(Boolean)||!valid())return;
      for(const [speaker,text] of [
        [0,'び、びっくりした……。'],
        [2,'どうやら、一定の間隔で通路を監視しているようね。'],
        [1,'赤い光が消えている間に進めば、気づかれずに通れそうね。'],
        [0,'あっ、だるまさんがころんだみたいだね！'],
        [1,'そうね。ただ、見つかったらさっきみたいに矢が飛んでくるかもしれないよ。'],
        [0,'うっ……気をつけます。']
      ]){if(!valid()||!await say(speaker,text))return;}
      if(valid()){markSeen('watchIntro');startWatch();}
    }finally{if(valid())talking=false;}
  }
  function startWatch(){root.SanctuaryWatch?.start({view,position:()=>z,safeZ:watchSafeZ,blocked:()=>moving||talking||!!root.SanctuaryGateRhythm?.visible||root.SanctuaryEntryTransition.active,onCaught:caughtByWatch});}
  function caughtByWatch(){
    if(!active||moving)return;
    stopHold();moving=true;pointer=null;suppress=true;
    const start=performance.now(),current=dialogueToken,fromYaw=yaw,fromPitch=pitch;let reset=false;
    function step(now){
      if(!active||current!==dialogueToken)return;
      const elapsed=Math.max(0,now-start);
      if(!reset){
        const t=Math.min(1,elapsed/750),shake=reduced?0:(1-t)*.6;
        yaw=fromYaw+Math.sin(elapsed*.043)*shake;
        pitch=fromPitch+Math.sin(elapsed*.057)*shake*.6+t*3;
        watchCaught=t;
      }
      if(elapsed>=850){view.classList?.remove('mural-watch-red');root.SanctuaryWatch?.heartbeat?.(false);}
      watchShade=Math.min(1,Math.max(0,(elapsed-450)/400));
      if(elapsed>=1000&&!reset){reset=true;z=80;yaw=0;pitch=0;watchCaught=-1;root.SanctuaryWatch?.stop();}
      if(elapsed>=1300)watchShade=Math.max(0,1-(elapsed-1300)/500);
      render();
      if(elapsed<1800)frame=requestAnimationFrame(step);
      else{frame=null;watchShade=0;moving=false;hint();render();startWatch();}
    }
    frame=requestAnimationFrame(step);
  }
  function stopHold(){if(holdFrame!==null)cancelAnimationFrame(holdFrame);holdFrame=null;holdLast=0;}
  function startHold(){
    stopHold();const start=performance.now();holdLast=start;
    function step(now){
      if(!active||!pointer||moving||talking||root.SanctuaryGateRhythm?.visible||root.SanctuaryEntryTransition.active){stopHold();return;}
      if(now-start>=220){
        const seconds=Math.min(.05,Math.max(0,(now-Math.max(holdLast,start+220))/1000));
        suppress=true;
        const nextZ=Math.max(-3190,z-120*seconds);
        if(root.SanctuaryWatch?.reportMovement?.(z,nextZ))return;
        z=nextZ;render();hint();
        if(z<=watchSafeZ&&!watchExitPlayed){watchExitPlayed=true;saveWatchClear('complete');stopHold();pointer=null;root.SanctuaryWatch?.stop();playDialogue(watchExitDialogue);return;}
        if(z<=-3190){stopHold();return;}
      }
      holdLast=now;holdFrame=requestAnimationFrame(step);
    }
    holdFrame=requestAnimationFrame(step);
  }
  function stop(){introWaitResolve?.(false);introWaitResolve=null;if(introSuspended){introSuspended=false;view.classList?.remove("mural-watch-red");root.SanctuaryAudio?.resume();}root.SanctuaryWatch?.stop();stopHold();watchCaught=-1;watchShade=0;if(puzzleRumbling)root.SanctuaryAudio?.stopPuzzle?.();puzzleRumbling=false;view.classList?.remove("puzzle-rumble");if(gateFrame!==null)cancelAnimationFrame(gateFrame);gateFrame=null;gateAnimationResolve?.(false);gateAnimationResolve=null;gateAmbient=0;gateFinal=0;gateWave=null;gateCharge=0;gateOpen=0;gateGlow=0;root.SanctuaryGateRhythm?.hide();finishEffect?.(false);finishEffect=null;inscriptionOpacity=0;songPulse=0;gateReady=false;active=false;moving=false;pointer=null;dialogueToken++;if(talking)root.SanctuaryRoomDialogue?.close();talking=false;if(frame!==null)cancelAnimationFrame(frame);frame=null;}
  function travelDoor(targetYaw,targetZ,onArrive){
    const current=dialogueToken;
    const fromYaw=yaw,fromZ=z,fromPitch=pitch,turn=((targetYaw-fromYaw)%360+540)%360-180;
    moving=true;pointer=null;
    root.SanctuaryEntryTransition.run({
      turn(t){if(!active)return;yaw=fromYaw+turn*t;pitch=fromPitch*(1-t);render();},
      move(t){if(!active)return;z=fromZ+(targetZ-fromZ)*t;render();},
      onArrive(){if(!active||current!==dialogueToken)return;moving=false;onArrive();}
    });
  }
  function travel(back){
    if(!active||moving||talking||root.SanctuaryGateRhythm?.visible||root.SanctuaryEntryTransition.active||!canEnter(back?'back':'forward'))return;
    if(holdMode&&root.SanctuaryWatch?.reportMovement?.(z,z+1))return;
    if(back)travelDoor(180,200,()=>root.SanctuaryBeyond.show());
  }
  function enterRecordRoom(){
    if(holdMode&&!watchCleared()&&z>-3000)return;
    if(!active||moving||talking||gateOpen!==1||root.SanctuaryEntryTransition.active)return;
    travelDoor(0,-3570,()=>root.SanctuaryRecordRoom?.open());
  }
  function advance(){
    if(!active||moving||talking||root.SanctuaryGateRhythm?.visible||root.SanctuaryEntryTransition.active)return;
    if(gateOpen===1&&z<=-3000&&Math.cos(yaw*Math.PI/180)>0){enterRecordRoom();return;}
    // 後ろを向いているときは入口側へ。それ以外は壁画の続く奥へ進む。
    const direction=Math.cos(yaw*Math.PI/180)<-.1?1:-1;
    const from=z,to=Math.max(-3190,Math.min(80,z+direction*360));if(from===to)return;
    moving=true;pointer=null;const start=performance.now();
    function step(now){
      if(!active)return;
      const t=reduced?1:Math.min(1,(now-start)/1100),ease=t*t*(3-2*t);
      z=from+(to-from)*ease;render();
      if(t<1)frame=requestAnimationFrame(step);else{
        frame=null;moving=false;hint();
        if(!gateDialoguePlayed&&z<=-3000&&root.SanctuaryRoomDialogue){
          gateDialoguePlayed=true;
          focusThenDialogue(gateDialogue,0,Math.atan2(175-240,Math.abs(-3650-z))*180/Math.PI);
        }
        if(!middleDialoguePlayed&&from>-1250&&z<=-1250){
          middleDialoguePlayed=true;
          const distance=Math.hypot(182,1390+z);
          focusThenDialogue(middleDialogue,Math.atan2(-182,1390+z)*180/Math.PI,Math.atan2(175-197,distance)*180/Math.PI);
        }
      }
    }
    if(reduced)step(start);else frame=requestAnimationFrame(step);
  }
  view.addEventListener('pointerdown',event=>{
    if(!active||moving||talking||root.SanctuaryEntryTransition.active||event.target.closest('button')||event.isPrimary===false||(event.pointerType==='mouse'&&event.button!==0))return;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY,sx:event.clientX,sy:event.clientY,moved:false};suppress=false;
    if(holdMode&&!event.target.closest('[data-record-entry], [data-mural-door]')){view.setPointerCapture(event.pointerId);startHold();}
  });
  view.addEventListener('pointermove',event=>{
    if(pointer?.id!==event.pointerId)return;
    if(!pointer.moved&&Math.hypot(event.clientX-pointer.sx,event.clientY-pointer.sy)<7)return;
    pointer.moved=true;suppress=true;view.setPointerCapture(event.pointerId);
    yaw-=(event.clientX-pointer.x)*.12;pitch=Math.max(-22,Math.min(22,pitch+(event.clientY-pointer.y)*.08));
    pointer.x=event.clientX;pointer.y=event.clientY;render();
  });
  function release(event){if(pointer?.id!==event.pointerId)return;stopHold();if(view.hasPointerCapture(event.pointerId))view.releasePointerCapture(event.pointerId);pointer=null;}
  view.addEventListener('pointerup',release);view.addEventListener('pointercancel',release);view.addEventListener('lostpointercapture',event=>{if(pointer?.id===event.pointerId){stopHold();pointer=null;}});
  window.addEventListener?.('blur',()=>{stopHold();pointer=null;});
  view.addEventListener('click',event=>{
    if(suppress){suppress=false;return;}if(event.target.closest('button'))return;
    if(event.target.closest('[data-record-entry]')){enterRecordRoom();return;}
    const door=event.target.closest('[data-mural-door]');
    if(door&&canEnter(door.dataset.muralDoor))travel(door.dataset.muralDoor==='back');else if(!holdMode)advance();
  });
  scene.addEventListener('keydown',event=>{if(event.key!=='Enter'&&event.code!=='Space')return;if(event.target.closest('[data-record-entry]')){event.preventDefault();enterRecordRoom();return;}const door=event.target.closest('[data-mural-door]');if(door){event.preventDefault();travel(door.dataset.muralDoor==='back');}});
  root.SanctuaryMural={
    get watchCleared(){return watchCleared();},
    get checkpointSaved(){return hasCheckpoint();},
    setPuzzleRumble(value){puzzleRumbling=value;view.classList?.toggle("puzzle-rumble",value);},
    resetGateEvent(){
      if(watchCleared())saveWatchClear('pending');
      if(!gateDialoguePlayed&&!gateReady&&gateOpen===0&&!hasCheckpoint())return false;
      const resumeFromRecord=!!(root.SanctuaryRecordRoom?.active||root.SanctuaryDarkPassage?.active);root.SanctuaryDarkPassage?.stop();root.SanctuaryRecordRoom?.stop();saveCheckpoint('closed');
      const wasActive=active||resumeFromRecord;stop();active=wasActive;
      if(resumeFromRecord){z=-3190;yaw=0;pitch=-6;showView('mural');}gateDialoguePlayed=false;
      if(active){
        render();
        if(z<=-3000){gateDialoguePlayed=true;focusThenDialogue(gateDialogue,0,Math.atan2(175-240,Math.abs(-3650-z))*180/Math.PI);}
      }
      return true;
    },
    faceGate(){yaw=0;pitch=Math.atan2(175-221,Math.abs(-3650-z))*180/Math.PI;render();},
    setGateWave(progress){gateWave=progress;if(root.SanctuaryGateRhythm?.active)gateAmbient=Math.min(1,Math.max(0,(performance.now()-gateEventStart)/650));render();},
    resetGateSong(){if(gateOpen>0)return;gateAmbient=0;gateFinal=0;gateEventStart=performance.now();gateMarkFade=0;gateLightOpacity=1;gateWave=null;gateCharge=0;gateGlow=0;songPulse=0;render();},
    resonateGate(count){gateCharge=Math.min(5,count);gateMarkFade=0;gateLightOpacity=1;animateGate(1000,t=>{
      const fade=Math.min(1,t*1000/650);gateMarkFade=fade*fade*(3-2*fade);
      gateGlow=t===1?0:Math.min(1,t/.18)*Math.min(1,(1-t)/.65);
    });},
    failGateSong(){
      if(gateFrame!==null)cancelAnimationFrame(gateFrame);gateFrame=null;
      gateAnimationResolve?.(false);gateAnimationResolve=null;
      gateWave=null;gateGlow=0;gateCharge=0;gateMarkFade=0;gateAmbient=0;songPulse=0;render();
      return Promise.resolve();
    },
    async openGate(){let openingSoundPlayed=false;gateCharge=5;gateGlow=0;const opened=await animateGate(reduced?650:2600,t=>{gateGlow=t<.45?Math.sin(Math.PI*t/.45):0;if(t>=.25&&!openingSoundPlayed){openingSoundPlayed=true;root.SanctuaryAudio?.solvePuzzle();}gateAmbient=1-t;gateFinal=t===1?0:Math.sin(Math.PI*t);gateMarkFade=Math.min(1,t*4);const opening=Math.max(0,(t-.25)/.75);gateOpen=opening*opening*(3-2*opening);});if(opened){gateReady=false;saveCheckpoint('gate-open');hint();document.getElementById('muralHint').textContent='開いた扉をタップして進む';}return opened;},
    get position(){return z;},get gateOpened(){return gateOpen===1;},get gateReady(){return gateReady;},open({fromCorridor=false}={}){try{holdMode=JSON.parse(root.localStorage?.getItem('rhythmGame')||'{}').storyRead?.chapter6_episode9===true;}catch(error){holdMode=false;}const resume=hasCheckpoint();if(!root.SanctuaryMidboss?.completed&&!resume)return false;stop();active=true;watchExitPlayed=watchCleared();const atGate=resume&&!fromCorridor;z=atGate?-3190:80;yaw=atGate||fromCorridor?0:-65;pitch=atGate?-6:0;if(resume)gateOpen=1;suppress=false;middleDialoguePlayed=seen.middle===true;gateDialoguePlayed=resume;gateReady=false;showView('mural');hint();if(atGate)document.getElementById('muralHint').textContent='開いた扉をタップして進む';render();if(holdMode&&!atGate&&!watchCleared())watchIntroduction();if(!resume&&!seen.entry)focusThenDialogue(entryDialogue,fromCorridor?0:-25,-1);return true;},stop};
})(globalThis);
