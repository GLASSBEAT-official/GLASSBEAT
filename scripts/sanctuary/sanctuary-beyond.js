(function(root){
  const model=root.SanctuarySpace,view=document.getElementById('beyondView');
  const pedestal=document.getElementById('beyondPedestal'),passage=document.getElementById('beyondPassage'),floor=document.getElementById('beyondArchitecture');
  const arrival=document.getElementById('beyondArrival'),leftPassage=document.getElementById('beyondLeftPassage');
  const routeKey='glassbeatSanctuaryRightRouteV1';
  let rightRouteReady=false,introPending=false,introToken=0,revisitQuiet=false;
  try{rightRouteReady=localStorage.getItem(routeKey)==='ready';}catch(error){console.warn(error);}
  function updateRoutes(){
    const leftReady=root.SanctuaryMidboss?.completed===true;
    leftPassage.setAttribute('aria-disabled',leftReady?'false':'true');leftPassage.setAttribute('tabindex',leftReady?'0':'-1');
    passage.setAttribute('aria-disabled',rightRouteReady&&!introPending?'false':'true');passage.setAttribute('tabindex',rightRouteReady&&!introPending?'0':'-1');
  }
  async function finishIntro(){
    if(rightRouteReady){introPending=false;updateRoutes();return;}
    const token=++introToken;
    const completed=await root.SanctuaryRoomDialogue.say(1,['「まずは右に行ってみよう。」']);
    if(token!==introToken||!completed)return;
    rightRouteReady=true;introPending=false;
    try{localStorage.setItem(routeKey,'ready');}catch(error){console.warn(error);}
    updateRoutes();
  }
  let occluders=[],introCamera=null,trapBusy=false,arrowProgress=-1,arrowFrame=null,arrowResolve=null,impactAge=1;
  const arrowOrigin=[-995,175,-295],arrowTarget=[1030,1,-120];
  function trapArt(){
    // The opening sits at the column/wall seam and its bore follows the arrow axis.
    const axis=arrowTarget.map((v,i)=>v-arrowOrigin[i]),axisLength=Math.hypot(...axis),uAxis=axis.map(v=>v/axisLength);
    const sideAxis=[-uAxis[2],0,uAxis[0]],sideLength=Math.hypot(...sideAxis),sideUnit=sideAxis.map(v=>v/sideLength);
    const up=[-uAxis[1]*sideUnit[2],uAxis[0]*sideUnit[2]-uAxis[2]*sideUnit[0],uAxis[1]*sideUnit[0]];
    const ring=(r,y)=>Array.from({length:24},(_,i)=>{const angle=i*Math.PI/12;return arrowOrigin.map((v,j)=>v+sideUnit[j]*Math.cos(angle)*r+up[j]*Math.sin(angle)*y);});
    let art='<g class="beyond-arrow-hole" data-placement="column-wall-seam">'+path(ring(9,12),'#405252','#83938c',.9)+path(ring(5,8),'#010508','#15242b',1)+'</g>';
    if(arrowProgress<0)return art;
    const t=Math.min(1,arrowProgress),tip=arrowOrigin.map((v,i)=>v+(arrowTarget[i]-v)*t),direction=arrowTarget.map((v,i)=>v-arrowOrigin[i]),length=Math.hypot(...direction),u=direction.map(v=>v/length),tail=tip.map((v,i)=>v-u[i]*140);
    art+='<g class="beyond-trap-arrow" data-state="'+(t<1?'flying':'embedded')+'">';
    art+=line([tail,tip],'#251a12',4,1)+line([tail.map((v,i)=>v+(i===1?1:0)),tip],'#c7b18a',1.5,1);
    const side=[-u[2],0,u[0]],head=tip.map((v,i)=>v-u[i]*17);
    art+=path([tip,head.map((v,i)=>v+side[i]*5),head.map((v,i)=>v-side[i]*5)],'#b3c1bc','#33474b');
    const feather=tail.map((v,i)=>v+u[i]*24);
    art+=path([tail.map((v,i)=>v+side[i]*8),feather,tail.map((v,i)=>v-side[i]*8)],'#a18c71','#4d4c43');
    if(t<1)art+=line([tail.map((v,i)=>v-u[i]*65),tail],'#c9e4e2',2,.2);
    if(t>=1&&impactAge<1)for(let i=0;i<14;i++){
      const a=i*2.4,r=impactAge*(16+i%4*10),x=arrowTarget[0]+Math.cos(a)*r,z=arrowTarget[2]+Math.sin(a)*r,y=1+Math.sin(impactAge*Math.PI)*(5+i%5*3),size=(1-impactAge)*3;
      art+=path([[x-size,y,z],[x,y+size,z],[x+size,y,z]],'#bbb59a','none',(1-impactAge)*.5);
    }
    return art+'</g>';
  }
  function cancelArrow(){if(arrowFrame!==null)cancelAnimationFrame(arrowFrame);arrowFrame=null;arrowResolve?.(false);arrowResolve=null;view.classList.remove('beyond-arrow-impact');}
  function aimArrowHole(){
    cancelArrow();const start=performance.now(),fromYaw=yaw,fromPitch=model.camera.pitch,fromFocal=model.camera.focal;
    const dx=arrowOrigin[0]-model.camera.x,dz=model.camera.z-arrowOrigin[2],targetYaw=Math.atan2(dx,dz)*180/Math.PI,targetPitch=Math.atan2(model.camera.y-arrowOrigin[1],Math.hypot(dx,dz));
    return new Promise(resolve=>{arrowResolve=resolve;
      function frame(now){
        if(!visible){cancelArrow();return;}
        const t=Math.min(1,Math.max(0,(now-start)/(reduced?120:1500))),ease=t*t*(3-2*t);
        yaw=fromYaw+(targetYaw-fromYaw)*ease;model.camera.pitch=fromPitch+(targetPitch-fromPitch)*ease;model.camera.focal=fromFocal+(760-fromFocal)*ease;renderStone();
        if(t<1)arrowFrame=requestAnimationFrame(frame);else{arrowFrame=null;arrowResolve=null;resolve(true);}
      }
      arrowFrame=requestAnimationFrame(frame);
    });
  }
  function advanceAfterTrap(){
    cancelArrow();const start=performance.now(),from={x:model.camera.x,z:model.camera.z,pitch:model.camera.pitch,yaw};
    const targetZ=from.z-80,targetPitch=Math.atan2(model.camera.y-115,targetZ-model.pedestal[2]);
    const turn=((0-from.yaw+540)%360)-180;
    return new Promise(resolve=>{arrowResolve=resolve;
      function frame(now){
        if(!visible){cancelArrow();return;}
        const t=Math.min(1,Math.max(0,(now-start)/(reduced?120:850))),ease=t*t*(3-2*t);
        model.camera.x=from.x*(1-ease);model.camera.z=from.z-80*ease;model.camera.pitch=from.pitch+(targetPitch-from.pitch)*ease;yaw=from.yaw+turn*ease;renderStone();
        if(t<1)arrowFrame=requestAnimationFrame(frame);else{arrowFrame=null;arrowResolve=null;resolve(true);}
      }
      arrowFrame=requestAnimationFrame(frame);
    });
  }
  function fireArrow(){
    cancelArrow();arrowProgress=-1;impactAge=0;
    root.SanctuaryAudio?.fireArrow?.();
    const start=performance.now();let hit=false;
    const aimDuration=0,flightDuration=650,endTime=aimDuration+flightDuration+650;
    const aimAt=point=>{
      const dx=point[0]-model.camera.x,dz=model.camera.z-point[2];
      yaw=Math.atan2(dx,dz)*180/Math.PI;
      model.camera.pitch=Math.atan2(model.camera.y-point[1],Math.hypot(dx,dz));
    };
    return new Promise(resolve=>{arrowResolve=resolve;
      function frame(now){
        if(!visible){cancelArrow();return;}
        const elapsed=Math.max(0,now-start),flightTime=elapsed-aimDuration;
        {
          arrowProgress=Math.min(1,flightTime/flightDuration);impactAge=Math.max(0,Math.min(1,(flightTime-flightDuration)/650));
          const tip=arrowOrigin.map((v,i)=>v+(arrowTarget[i]-v)*arrowProgress);
          if(arrowProgress<1){aimAt(tip);model.camera.focal=760;}
          else{
            if(!hit){hit=true;view.classList.add('beyond-arrow-impact');}
            const pull=impactAge*impactAge*(3-2*impactAge);
            model.camera.x=60*pull;model.camera.z=200+110*pull;model.camera.focal=760-140*pull;aimAt(arrowTarget);
          }
        }
        renderStone();
        if(elapsed<endTime)arrowFrame=requestAnimationFrame(frame);
        else{arrowFrame=null;arrowResolve=null;view.classList.remove('beyond-arrow-impact');resolve(true);}
      }
      arrowFrame=requestAnimationFrame(frame);
    });
  }
  let entered=false,travelling=false,timer=null,yaw=0,pointer=null,suppressClick=false,animation=null,visible=false;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function path(points,fill,stroke,opacity=1){const d=model.polygon(points,yaw);return d?'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".7" opacity="'+opacity+'"/>':'';}
  function line(points,color,width=1,opacity=1){
    const projected=points.map(p=>model.project(p,yaw));if(projected.some(p=>!p))return '';
    return '<path d="'+projected.map((p,i)=>(i?'L':'M')+p.map(v=>v.toFixed(2)).join(' ')).join('')+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" opacity="'+opacity+'"/>';
  }
  function box(width,depth,bottom,top){
    const x=width/2,z=depth/2;
    const faces=[
      {p:[[-x,bottom,-z],[x,bottom,-z],[x,top,-z],[-x,top,-z]],c:'#26373d'},
      {p:[[-x,bottom,z],[-x,bottom,-z],[-x,top,-z],[-x,top,z]],c:'#35464a'},
      {p:[[x,bottom,-z],[x,bottom,z],[x,top,z],[x,top,-z]],c:'#293b42'},
      {p:[[x,bottom,z],[-x,bottom,z],[-x,top,z],[x,top,z]],c:'#3f5153'},
      {p:[[-x,top,z],[-x,top,-z],[x,top,-z],[x,top,z]],c:'#637a75'}];
    faces.sort((a,b)=>b.p.reduce((n,p)=>n+model.cameraPoint(p,yaw)[2],0)-a.p.reduce((n,p)=>n+model.cameraPoint(p,yaw)[2],0));
    return faces.map(face=>path(face.p.map(p=>[p[0]+model.pedestal[0],p[1],p[2]+model.pedestal[2]]),face.c,'#78938b88')).join('');
  }
  function occlusionMask(id,axis,limit,sense){
    const cuts=occluders.map(face=>model.clipAxis(face.points,axis,limit-sense*.05,sense)).filter(p=>p.length>=3).map(points=>model.polygon(points,yaw)).filter(Boolean);
    return '<defs><mask id="'+id+'" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="700" style="mask-type:luminance"><rect width="1000" height="700" fill="white"/>'+cuts.map(d=>'<path d="'+d+'" fill="black"/>').join('')+'</mask></defs>';
  }
  function clearLineOfSight(event,origin,axis){
    if(!event||event.detail===0||event.clientX===undefined)return true;
    const svg=view.querySelector('.beyond-scene-art'),matrix=svg.getScreenCTM();if(!matrix)return false;
    const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    const ray=model.screenRay(p.x,p.y,yaw),position=[model.camera.x,model.camera.y,model.camera.z];
    const t=(origin[axis]-position[axis])/ray[axis];if(!Number.isFinite(t)||t<=0)return false;
    return model.pointVisible(position.map((v,i)=>v+ray[i]*t),occluders);
  }
  function renderArrival(){
    const [x,,z]=model.arrival,arch=[];
    arch.push([x-125,0,z],[x-125,220,z]);
    for(let i=0;i<=32;i++){const a=Math.PI-i*Math.PI/32;arch.push([x+Math.cos(a)*125,220+Math.sin(a)*140,z]);}
    arch.push([x+125,0,z]);
    const d=model.polygon(arch,yaw);
    arrival.innerHTML=occlusionMask('arrivalVisibility',2,z,1)+'<g mask="url(#arrivalVisibility)">'+(d?'<path d="'+d+'" fill="#02070d"/>'+line(arch,'#526f77',7,.6)+line(arch,'#b4e3ec',1,.55)+'<path class="passage-guidance-glow" d="'+d+'" fill="none" pointer-events="none"/>':'')+'<g id="arrivalParticles" class="entrance-particles" pointer-events="none"></g></g>';
    arrival.style.visibility=d?'visible':'hidden';
  }
  function entranceInvitation(sign){
    const completed=root.SanctuaryMidboss?.completed===true;
    if((sign<0&&!completed)||(sign>0&&completed))return '';
    const [x,,z]=sign>0?model.entrance:model.leftEntrance,center=model.project([x,185,z],yaw);
    if(!center)return '';
    const d=model.polygon([[x,275,z],[x,185,z+90],[x,95,z],[x,185,z-90]],yaw);
    if(!d)return '';
    return '<g class="passage-invitation" style="--invitation-x:'+center[0].toFixed(2)+'px;--invitation-y:'+center[1].toFixed(2)+'px" pointer-events="none"><path d="'+d+'"/><path d="'+d+'"/></g>';
  }
  function drawPassage(node,sign){
    const outline=model.passageOutline(sign),opening=model.polygon(outline,yaw);
    const surround=model.polygon(model.passageOutline(sign,true),yaw);
    // 描画されたアーチ開口と同じ輪郭・投影結果だけをタップ対象にする。
    node.innerHTML=occlusionMask('passageVisibility'+sign,0,sign*model.room.extent,sign)+'<g mask="url(#passageVisibility'+sign+')">'+(opening?'<path class="passage-opening-frame" d="'+surround+opening+'" fill="#293e46" fill-rule="evenodd" stroke="#678382" stroke-width=".7" pointer-events="none"/><path class="passage-aperture-target" data-passage-target="'+sign+'" d="'+opening+'" fill="#01050a" stroke="#9eced3" stroke-opacity=".4" stroke-width=".7"/>':'')+(opening?'<path class="passage-guidance-glow" d="'+opening+'" fill="none" pointer-events="none"/>':'')+entranceInvitation(sign)+'<g id="'+(sign>0?'passageParticles':'leftPassageParticles')+'" class="entrance-particles" pointer-events="none"></g></g>';
    node.style.visibility=opening?'visible':'hidden';
  }
  function renderStone(){
    let art=model.floors.map(points=>path(points,'#182932','#233e47')).join('');
    for(let x=-model.room.extent;x<=model.room.extent;x+=150){const front=Math.abs(x)>340?model.room.branchFront:-600,back=Math.abs(x)>340?model.room.branchBack:300;art+=line([[x,.3,front],[x,.3,back]],'#597780',.6,.22);}
    for(let z=-600;z<=300;z+=150){const extent=z<model.room.branchFront||z>model.room.branchBack?340:model.room.extent;art+=line([[-extent,.3,z],[extent,.3,z]],'#597780',.6,.22);}
    for(let z=300;z<=1550;z+=150)art+=line([[-170,.3,z],[170,.3,z]],'#597780',.6,.22);
    for(const x of [-95,95])art+=line([[x,1,1450],[x,1,-300]],'#9bcbd2',.8,.23);
    const ornaments=[];
    function stoneBlock(x,z,width,depth,bottom,top){
      const l=x-width/2,r=x+width/2,f=z-depth/2,b=z+depth/2;
      ornaments.push(
        {points:[[l,bottom,f],[r,bottom,f],[r,top,f],[l,top,f]],fill:'#344b4d'},
        {points:[[r,bottom,b],[l,bottom,b],[l,top,b],[r,top,b]],fill:'#2c4248'},
        {points:[[l,bottom,b],[l,bottom,f],[l,top,f],[l,top,b]],fill:'#233941'},
        {points:[[r,bottom,f],[r,bottom,b],[r,top,b],[r,top,f]],fill:'#40575a'},
        {points:[[l,top,f],[r,top,f],[r,top,b],[l,top,b]],fill:'#4e6462'}
      );
    }
    for(const x of [-300,300]){
      stoneBlock(x,-581,42,32,0,400);stoneBlock(x,-581,64,48,0,21);stoneBlock(x,-581,63,47,374,392);
    }
    for(const sign of [-1,1])for(const distance of model.ribPositions)for(const z of [model.room.branchFront+17,model.room.branchBack-17]){
      stoneBlock(sign*distance,z,28,26,0,260);stoneBlock(sign*distance,z,46,39,0,18);stoneBlock(sign*distance,z,47,39,240,260);
    }
    for(const z of [560,940,1320]){
      for(const sign of [-1,1]){stoneBlock(sign*153,z,18,42,0,400);stoneBlock(sign*153,z,28,64,0,19);stoneBlock(sign*153,z,28,64,376,398);}
      stoneBlock(0,z,340,22,382,400);
    }
    occluders=[...model.walls,...model.ceilings,...model.ribs,...ornaments];
    const sorted=[...occluders].sort((a,b)=>b.points.reduce((n,p)=>n+model.cameraPoint(p,yaw)[2],0)-a.points.reduce((n,p)=>n+model.cameraPoint(p,yaw)[2],0));
    art+=sorted.map(face=>path(face.points,face.fill,'#607d7d22')).join('');
    for(const wall of model.walls.filter(w=>w.points.every(p=>p[2]===-600))){
      const minX=Math.min(...wall.points.map(p=>p[0])),maxX=Math.max(...wall.points.map(p=>p[0])),height=Math.max(...wall.points.map(p=>p[1]));
      for(let y=0;y<=height;y+=80){
        art+=line([[minX,y,-599],[maxX,y,-599]],'#071721',1,.5);
        for(let x=Math.ceil(minX/180)*180+(y/80%2)*90;x<maxX;x+=180)art+=line([[x,y,-599],[x,Math.min(y+80,height),-599]],'#071721',1,.5);
      }
    }
    // 扉の間と同じ、重なる尖頭アーチ・細い縁取り・ひし形の彫刻。
    for(const width of [142,161,182]){
      const points=[[-width,30,-596],[-width,230,-596]];
      for(let i=0;i<=40;i++){const u=i/40;points.push([-width+2*width*u,230+Math.pow(1-Math.abs(2*u-1),.65)*153,-596]);}
      points.push([width,30,-596]);art+=line(points,'#a7b8a1',1,.45);
    }
    art+=line([[0,325,-594],[16,345,-594],[0,365,-594],[-16,345,-594],[0,325,-594]],'#c0bea1',1,.65);
    for(const sign of [-1,1]){
      const curve=Array.from({length:36},(_,i)=>{const t=i/35;return[sign*(30+55*Math.sin(t*Math.PI)),75+t*150,-594];});
      art+=line(curve,'#94b7b2',.8,.38);
    }
    for(const x of [-300,300])for(const dx of [-9,0,9])art+=line([[x+dx,32,-562],[x+dx,366,-562]],'#a2b2a3',.7,.25);
    // 中央天井の額縁とひし形。左右は立体のアーチ天井と反復するリブ。
    for(const inset of [34,53])art+=line([[-340+inset,399,-600+inset],[340-inset,399,-600+inset],[340-inset,399,300-inset],[-340+inset,399,300-inset],[-340+inset,399,-600+inset]],'#8b9f92',.8,.34);
    art+=line([[0,398,-310],[95,398,-150],[0,398,10],[-95,398,-150],[0,398,-310]],'#b1ba9b',1,.38);
    for(const x of [-240,240,-950,950]){
      const y=180,z=Math.abs(x)>340?model.room.branchFront+40:-560;
      const halo=Array.from({length:48},(_,i)=>{const a=i*Math.PI*2/48;return[x+Math.cos(a)*105,y+Math.sin(a)*120,z]});
      art+=path(halo,'url(#junctionLampLight)','none',.45);
      art+='<g class="junction-crystal">'+path([[x,y+26,z+2],[x+8,y,z+2],[x,y-23,z+2],[x-8,y,z+2]],'#a9e5ef','#d8faff',.85)+'</g>';
      art+=path([[x-15,y-28,z],[x+15,y-28,z],[x+15,y-34,z+9],[x-15,y-34,z+9]],'#49636a','#809c9b',.7);
    }
    art+=line([[-75,1,-240],[0,1,-315],[75,1,-240],[0,1,-165],[-75,1,-240]],'#a4bca4',1,.3);
    for(const z of [560,940,1320]){
      for(const sign of [-1,1]){
        const x=sign*147,arch=[[x,65,z-105],[x,255,z-105]];
        for(let i=0;i<=32;i++){const u=i/32;arch.push([x,255+Math.pow(1-Math.abs(2*u-1),.65)*95,z-105+u*210]);}
        arch.push([x,65,z+105]);art+=line(arch,'#8baba6',.8,.34);
        const crystalX=sign*145,crystalY=195;
        art+='<g class="junction-crystal">'+path([[crystalX,crystalY+19,z],[crystalX,crystalY,z+6],[crystalX,crystalY-19,z],[crystalX,crystalY,z-6]],'#a9e5ef','#d8faff',.8)+'</g>';
      }
      art+=line([[0,1,z-40],[38,1,z],[0,1,z+40],[-38,1,z],[0,1,z-40]],'#9fb5a0',.8,.25);
      art+=line([[-125,379,z-10],[125,379,z-10]],'#9bb4aa',.8,.32);
    }
    floor.innerHTML=art+trapArt();
    pedestal.innerHTML=box(142,112,0,17)+box(100,80,17,100)+box(140,110,100,116)+'<g id="pedestalThreads" fill="none"></g>';
    drawPassage(passage,1);drawPassage(leftPassage,-1);renderArrival();
    pedestal.style.visibility=model.project([0,60,model.pedestal[2]],yaw)?'visible':'hidden';
    renderThreads(0);renderParticles(0);
  }
  function renderThreads(time){
    const group=document.getElementById('pedestalThreads');if(!group)return;
    if(revisitQuiet){group.innerHTML='';return;}
    const colors=['#bfefff','#a4dce9','#ddc58e','#c5a0d9'];
    group.innerHTML=Array.from({length:28},(_,i)=>{
      const points=[],phase=i*2.399,t=time*.00025;
      for(let j=0;j<=25;j++){
        const u=j/25,spread=10+u*45;
        points.push([Math.sin(phase+u*3+t)*spread,116+u*(105+(i%7)*13),model.pedestal[2]+Math.cos(phase+u*2+t)*spread*.65]);
      }
      return line(points,colors[i%4],.8,.5+(i%4)*.1);
    }).join('');
  }
  function renderParticles(time){
    for(const [id,origin]of [['passageParticles',model.entrance],['leftPassageParticles',model.leftEntrance],['arrivalParticles',model.arrival]]){
      const group=document.getElementById(id);if(!group)continue;
      group.innerHTML=Array.from({length:24},(_,i)=>{
        const phase=(time*.00013+i*.6180339)%1,angle=i*2.399;
        const point=[origin[0]+Math.cos(angle)*4,5+phase*150,origin[2]+Math.sin(angle)*(id==='arrivalParticles'?110:model.room.openingWidth*.4)];
        const projected=model.project(point,yaw);if(!projected)return '';
        const depth=model.cameraPoint(point,yaw)[2],r=Math.max(.35,Math.min(1.6,620/depth));
        return '<circle cx="'+projected[0].toFixed(2)+'" cy="'+projected[1].toFixed(2)+'" r="'+r.toFixed(2)+'" fill="#b5e9f1" opacity="'+(Math.sin(phase*Math.PI)*.6).toFixed(2)+'"/>';
      }).join('');
    }
  }
  function tick(time){
    if(!visible||view.hidden){animation=null;return;}
    if(introCamera){
      const t=Math.min(1,Math.max(0,(time-introCamera.start)/introCamera.duration)),ease=t*t*(3-2*t);
      model.camera.pitch=introCamera.from+(introCamera.to-introCamera.from)*ease;
      renderStone();
      if(t>=1)introCamera=null;
    }else if(!entered&&!travelling){renderThreads(time);renderParticles(time);}
    animation=requestAnimationFrame(tick);
  }
  function look(delta,tilt=0){if(entered||travelling||introPending||trapBusy)return;yaw=(yaw+delta)%360;model.camera.pitch=Math.max(-22*Math.PI/180,Math.min(25*Math.PI/180,model.camera.pitch+tilt*Math.PI/180));renderStone();}
  view.addEventListener('pointerdown',event=>{
    if(entered||travelling||introPending||event.isPrimary===false||(event.pointerType==='mouse'&&event.button!==0)||event.target.closest('button'))return;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY,start:event.clientX,startY:event.clientY,moved:false};suppressClick=false;
  });
  view.addEventListener('pointermove',event=>{
    if(!pointer||pointer.id!==event.pointerId)return;
    if(!pointer.moved&&Math.hypot(event.clientX-pointer.start,event.clientY-pointer.startY)<7)return;
    pointer.moved=true;suppressClick=true;view.setPointerCapture(event.pointerId);
    look(-(event.clientX-pointer.x)*.12,(event.clientY-pointer.y)*.08);pointer.x=event.clientX;pointer.y=event.clientY;
  });
  function finishLook(event){if(pointer?.id!==event.pointerId)return;if(view.hasPointerCapture(event.pointerId))view.releasePointerCapture(event.pointerId);pointer=null;}
  view.addEventListener('pointerup',finishLook);view.addEventListener('pointercancel',finishLook);
  view.addEventListener('click',event=>{if(suppressClick){event.preventDefault();event.stopImmediatePropagation();suppressClick=false;}},true);
  view.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();look(event.key==='ArrowLeft'?-15:15);}});
  function activate(node,fn){node.addEventListener('click',event=>fn(event));node.addEventListener('keydown',event=>{if(event.key==='Enter'||event.code==='Space'){event.preventDefault();fn();}});}
  activate(arrival,event=>{if(!clearLineOfSight(event,model.arrival,2))return;travelTo(model.arrival,()=>{root.SanctuaryBeyond.stop();returnHall();});});
  activate(pedestal,()=>{if(!entered&&!trapBusy)view.classList.toggle('examining-pedestal');});
  function travelTo(origin,onArrive){
    if(trapBusy)return;
    if(entered||travelling||introPending||!visible||root.SanctuaryEntryTransition.active)return;
    const startYaw=yaw,startPitch=model.camera.pitch,startX=model.camera.x,startZ=model.camera.z;
    const [targetX,,targetZ]=origin;
    const targetYaw=Math.atan2(targetX-startX,startZ-targetZ)*180/Math.PI;
    const turn=((targetYaw-startYaw)%360+540)%360-180;
    const distance=Math.hypot(targetX-startX,targetZ-startZ),remaining=80;
    const endX=targetX-(targetX-startX)/distance*remaining,endZ=targetZ-(targetZ-startZ)/distance*remaining;
    const controlX=targetX===0?0:Math.sign(targetX)*model.room.branchStart,controlZ=targetX===0?(startZ+endZ)/2:targetZ;
    travelling=true;pointer=null;view.classList.remove('examining-pedestal');
    root.SanctuaryEntryTransition.run({
      turn(t){yaw=startYaw+turn*t;model.camera.pitch=startPitch+(3*Math.PI/180-startPitch)*t;renderStone();},
      move(t){
        model.camera.x=(1-t)*(1-t)*startX+2*(1-t)*t*controlX+t*t*endX;
        model.camera.z=(1-t)*(1-t)*startZ+2*(1-t)*t*controlZ+t*t*endZ;
        const heading=Math.atan2(targetX-model.camera.x,model.camera.z-targetZ)*180/Math.PI;
        yaw=startYaw+turn+(((heading-(startYaw+turn))%360+540)%360-180);
        renderStone();
      },
      onArrive(){travelling=false;onArrive();}
    });
  }
  function enterPassage(origin){
    if(introPending||!rightRouteReady||(origin!==model.entrance&&!root.SanctuaryMidboss?.completed))return;
    travelTo(origin,()=>{
      if(origin===model.entrance&&root.SanctuaryMidboss){root.SanctuaryMidboss.open();return;}
      if(origin===model.leftEntrance&&root.SanctuaryMural){root.SanctuaryMural.open({fromCorridor:true});return;}
      entered=true;view.classList.add('at-passage-threshold');
      
    });
  }
  activate(passage,event=>{if(clearLineOfSight(event,model.entrance,0))enterPassage(model.entrance);});
  activate(leftPassage,event=>{if(clearLineOfSight(event,model.leftEntrance,0))enterPassage(model.leftEntrance);});
  root.SanctuaryBeyond={
    aimArrowHole,fireArrow,advanceAfterTrap,setTrapBusy(value){trapBusy=value;},
    show({storyPending=false}={}){introPending=storyPending;clearTimeout(timer);entered=false;travelling=false;yaw=0;model.camera.x=0;model.camera.z=200;model.camera.focal=620;model.camera.pitch=12*Math.PI/180;pointer=null;suppressClick=false;visible=true;
      view.classList.remove('entering-passage','at-passage-threshold','examining-pedestal');
      updateRoutes();
      introCamera=storyPending&&!reduced?{start:performance.now(),duration:2000,from:model.camera.pitch,to:7*Math.PI/180}:null;
      if(storyPending&&reduced)model.camera.pitch=7*Math.PI/180;
      try{revisitQuiet=JSON.parse(localStorage.getItem('rhythmGame')||'{}').storyRead?.chapter6_episode9===true;}catch(error){revisitQuiet=false;}
      showView('beyond');renderStone();if(!animation&&!reduced)animation=requestAnimationFrame(tick);
      if(revisitQuiet&&root.SanctuaryRevisit)root.SanctuaryRevisit.pedestal();
      else if(!storyPending&&!rightRouteReady)finishIntro();
    },
    freezeIntroCamera(){if(introCamera){model.camera.pitch=introCamera.to;introCamera=null;renderStone();}},
    finishIntro,
    abortIntro(){introPending=false;updateRoutes();},
    resetIntro(){introCamera=null;introToken++;rightRouteReady=false;introPending=false;try{localStorage.removeItem(routeKey);}catch(error){console.warn(error);}updateRoutes();},
    stop(){cancelArrow();trapBusy=false;root.SanctuaryRevisit?.stop();introCamera=null;visible=false;pointer=null;if(animation)cancelAnimationFrame(animation);animation=null;},
    returnFromPassage(){if(!entered)return false;clearTimeout(timer);entered=false;yaw=0;model.camera.x=0;model.camera.z=200;model.camera.pitch=12*Math.PI/180;look(0);view.classList.remove('entering-passage','at-passage-threshold');return true;}
  };
})(globalThis);
