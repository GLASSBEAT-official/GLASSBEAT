(function(root){
  const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
  function poseAt(progress){return{position:[58-38*progress,205-15*progress,850-370*progress],target:[0,110,0],focal:620};}
  function cameraPoint(point,pose){const forward=unit(sub(pose.target,pose.position)),right=unit(cross(forward,[0,1,0])),up=cross(right,forward),d=sub(point,pose.position);return[dot(d,right),dot(d,up),dot(d,forward)];}
  function screen(p,pose){return[500+p[0]*pose.focal/p[2],330-p[1]*pose.focal/p[2]];}
  function project(point,pose){const p=cameraPoint(point,pose);return p[2]>25?screen(p,pose):null;}
  function polygon(points,pose){const input=points.map(p=>cameraPoint(p,pose)),out=[];
    for(let i=0;i<input.length;i++){const a=input[i],b=input[(i+1)%input.length],inside=a[2]>=25,next=b[2]>=25;if(inside)out.push(a);if(inside!==next){const t=(25-a[2])/(b[2]-a[2]);out.push(a.map((v,j)=>v+(b[j]-v)*t));}}
    return out.length<3?'':out.map((p,i)=>(i?'L':'M')+screen(p,pose).map(v=>v.toFixed(2)).join(' ')).join('')+'Z';
  }
  function cuboid(x,z,width,depth,bottom,top,colors=['#31484c','#20353e','#3e5659','#2b424a','#657a72']){
    const l=x-width/2,r=x+width/2,f=z-depth/2,b=z+depth/2;
    return[
      {points:[[l,bottom,f],[r,bottom,f],[r,top,f],[l,top,f]],fill:colors[0]},
      {points:[[l,bottom,b],[l,bottom,f],[l,top,f],[l,top,b]],fill:colors[1]},
      {points:[[r,bottom,b],[l,bottom,b],[l,top,b],[r,top,b]],fill:colors[2]},
      {points:[[r,bottom,f],[r,bottom,b],[r,top,b],[r,top,f]],fill:colors[3]},
      {points:[[l,top,f],[r,top,f],[r,top,b],[l,top,b]],fill:colors[4]}
    ].map(face=>({...face,object:true}));
  }
  const room={left:-430,right:430,front:-560,back:980,height:500};
  const meshes=[
    {points:[[-430,0,-560],[430,0,-560],[430,0,980],[-430,0,980]],fill:'#142630'},
    {points:[[-430,0,-560],[-430,500,-560],[430,500,-560],[430,0,-560]],fill:'#263e46'},
    {points:[[-430,0,980],[-430,500,980],[-430,500,-560],[-430,0,-560]],fill:'#1b303b'},
    {points:[[430,0,-560],[430,500,-560],[430,500,980],[430,0,980]],fill:'#142b37'},
    {points:[[-430,500,-560],[-430,500,980],[430,500,980],[430,500,-560]],fill:'#142733'},
    ...cuboid(0,0,158,124,0,18),...cuboid(0,0,108,84,18,103),...cuboid(0,0,150,118,103,120)
  ];
  meshes.push({points:[[-430,0,980],[-125,0,980],[-125,500,980],[-430,500,980]],fill:'#1b303a'},{points:[[125,0,980],[430,0,980],[430,500,980],[125,500,980]],fill:'#1b303a'});
  for(let i=0;i<24;i++){const a=Math.PI-i*Math.PI/24,b=Math.PI-(i+1)*Math.PI/24;const x1=Math.cos(a)*125,x2=Math.cos(b)*125;meshes.push({points:[[x1,255+Math.sin(a)*150,980],[x2,255+Math.sin(b)*150,980],[x2,500,980],[x1,500,980]],fill:'#243b44'});}
  for(const x of [-340,340])meshes.push(...cuboid(x,-537,37,43,0,500),...cuboid(x,-537,61,61,0,22),...cuboid(x,-537,61,61,474,497));
  for(const x of [-340,340])meshes.push(...cuboid(x,957,37,43,0,500),...cuboid(x,957,61,61,0,22),...cuboid(x,957,61,61,474,497));
  for(const z of [-250,220,690]){
    for(const x of [-407,407])meshes.push(...cuboid(x,z,31,42,0,500),...cuboid(x,z,49,62,0,22),...cuboid(x,z,49,62,472,498));
    meshes.push(...cuboid(0,z,860,23,477,500));
  }
  const api={poseAt,cameraPoint,project,polygon,cuboid,room,meshes};
  if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
  const architecture=document.getElementById('midbossArchitecture'),score=document.getElementById('midbossScore');
  const beams=document.getElementById('midbossLines'),particles=document.getElementById('midbossParticles');
  let progress=0,lift=0,pose=poseAt(0),frame=null,exit=null,launchPose=null;
  function path(points,fill,stroke='#81968a55',opacity=1){const d=polygon(points,pose);return d?'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".8" opacity="'+opacity+'"/>':'';}
  function line(points,color,width=1,opacity=1){const p=points.map(v=>project(v,pose));if(p.some(v=>!v))return '';return '<path d="'+p.map((v,i)=>(i?'L':'M')+v.map(n=>n.toFixed(2)).join(' ')).join('')+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" opacity="'+opacity+'"/>';}
  function render(){
    let art=path(meshes[0].points,meshes[0].fill);
    for(let x=-420;x<=420;x+=120)art+=line([[x,1,-550],[x,1,970]],'#617f80',.7,.24);
    for(let z=-550;z<980;z+=120)art+=line([[-425,1,z],[425,1,z]],'#617f80',.7,.24);
    const shadow=Array.from({length:48},(_,i)=>{const a=i*Math.PI*2/48;return[Math.cos(a)*115,.5,Math.sin(a)*87]});art+=path(shadow,'#02080b','none',.45);
    art+=meshes.slice(1).filter(face=>!face.object).sort((a,b)=>b.points.reduce((n,p)=>n+cameraPoint(p,pose)[2],0)-a.points.reduce((n,p)=>n+cameraPoint(p,pose)[2],0)).map(face=>path(face.points,face.fill)).join('');
    for(let y=0;y<=500;y+=80){art+=line([[-425,y,-558],[425,y,-558]],'#0b202b',1,.55);for(let x=-420+(y/80%2)*80;x<425;x+=160)art+=line([[x,y,-558],[x,Math.min(500,y+80),-558]],'#0b202b',1,.55);}
    for(const width of [210,229,249]){const arch=[[-width,30,-554],[-width,275,-554]];for(let i=0;i<=40;i++){const u=i/40;arch.push([-width+u*width*2,275+Math.pow(1-Math.abs(2*u-1),.65)*185,-554]);}arch.push([width,30,-554]);art+=line(arch,'#a0b49d',1,.48);}
    art+=line([[0,364,-551],[24,394,-551],[0,424,-551],[-24,394,-551],[0,364,-551]],'#b4b7a1',1,.55);
    for(const sign of [-1,1]){const curve=Array.from({length:40},(_,i)=>{const t=i/39;return[sign*(70+65*Math.sin(t*Math.PI)),90+t*210,-552]});art+=line(curve,'#9bbdb6',.9,.37);}
    for(const sign of [-1,1])for(const z of [-250,220,690]){
      const x=sign*426,arch=[[x,65,z-115],[x,285,z-115]];for(let i=0;i<=32;i++){const u=i/32;arch.push([x,285+Math.pow(1-Math.abs(2*u-1),.7)*125,z-115+u*230]);}arch.push([x,65,z+115]);art+=line(arch,'#88a39d',.8,.35);
    }
    for(const x of [-290,290]){
      const halo=Array.from({length:40},(_,i)=>{const a=i*Math.PI*2/40;return[x+Math.cos(a)*110,220+Math.sin(a)*150,-550]});
      art+=path(halo,'url(#midbossCrystalHalo)','none',.7);
      art+='<g class="midboss-crystals">'+path([[x,250,-545],[x+9,220,-540],[x,192,-535],[x-9,220,-540]],'#b1f1f8','#dcfcff')+'</g>';
    }
    for(const inset of [42,60])art+=line([[-430+inset,498,-560+inset],[430-inset,498,-560+inset],[430-inset,498,980-inset],[-430+inset,498,980-inset],[-430+inset,498,-560+inset]],'#8ca79e',.8,.32);
    art+=line([[0,497,-320],[130,497,-100],[0,497,120],[-130,497,-100],[0,497,-320]],'#afb6a0',1,.4);
    const exitArch=[[-125,0,975],[-125,255,975]];for(let i=0;i<=32;i++){const a=Math.PI-i*Math.PI/32;exitArch.push([Math.cos(a)*125,255+Math.sin(a)*150,975]);}exitArch.push([125,0,975]);art+=path(exitArch,'#020810','#789a93').replace('<path ', '<path class="midboss-exit-target" pointer-events="all" ');
    // 入口側にも、正面と同じ石積み・重ねアーチ・水晶灯を施す。
    for(let y=0;y<=500;y+=80)for(const sign of [-1,1]){
      art+=line([[sign*145,y,976],[sign*425,y,976]],'#0b202b',1,.55);
      for(const x of [210,370])art+=line([[sign*x,y,976],[sign*x,Math.min(500,y+80),976]],'#0b202b',1,.55);
    }
    for(const width of [141,158,177]){
      const arch=[[-width,20,972],[-width,255,972]];
      for(let i=0;i<=40;i++){const a=Math.PI-i*Math.PI/40;arch.push([Math.cos(a)*width,255+Math.sin(a)*(150+(width-125)*.65),972]);}
      arch.push([width,20,972]);art+=line(arch,'#a0b49d',1,.48);
    }
    art+=line([[0,437,970],[17,458,970],[0,479,970],[-17,458,970],[0,437,970]],'#b4b7a1',1,.55);
    for(const x of [-270,270]){
      const halo=Array.from({length:40},(_,i)=>{const a=i*Math.PI*2/40;return[x+Math.cos(a)*105,230+Math.sin(a)*145,970]});
      art+=path(halo,'url(#midbossCrystalHalo)','none',.7);
      art+='<g class="midboss-crystals">'+path([[x,260,963],[x+9,230,958],[x,202,953],[x-9,230,958]],'#b1f1f8','#dcfcff')+'</g>';
      art+=line([[x-30,110,970],[x-30,340,970],[x,375,970],[x+30,340,970],[x+30,110,970]],'#9bbdb6',.9,.37);
    }
    // 台座から伝わる球状の光を、床・壁・天井との交線として投影する。
    let waves='';
    for(let band=0;band<12;band++){
      const distance=160+band*80,strokes=[];
      for(const [axis,plane]of [[1,1],[1,498],[2,-552],[0,-425],[0,425]]){
        const center=[0,120,0],offset=plane-center[axis];if(Math.abs(offset)>=distance)continue;
        const radius=Math.sqrt(distance*distance-offset*offset),axes=[0,1,2].filter(i=>i!==axis);let chain=[];
        function flush(){if(chain.length>1)strokes.push(line(chain,'#b9eaf5',1.5,.55));chain=[];}
        for(let i=0;i<=80;i++){
          const angle=i*Math.PI*2/80,point=[...center];point[axis]=plane;point[axes[0]]+=Math.cos(angle)*radius;point[axes[1]]+=Math.sin(angle)*radius;
          if(point[0]<-426||point[0]>426||point[1]<0||point[1]>499||point[2]<-554||point[2]>974||!project(point,pose)){flush();continue;}chain.push(point);
        }
        flush();
      }
      waves+='<g style="--wave-delay:'+(band*.1).toFixed(2)+'s">'+strokes.join('')+'</g>';
    }
    art+='<g class="midboss-light-waves" pointer-events="none">'+waves+'</g>';
    art+=meshes.filter(face=>face.object).sort((a,b)=>b.points.reduce((n,p)=>n+cameraPoint(p,pose)[2],0)-a.points.reduce((n,p)=>n+cameraPoint(p,pose)[2],0)).map(face=>path(face.points,face.fill)).join('');
    architecture.innerHTML=art;
    const y=(x)=>123+Math.abs(x)*.08+lift*100,zOffset=-lift*25;
    let book=path([[-66,120+lift*100,-43+zOffset],[66,120+lift*100,-43+zOffset],[66,120+lift*100,40+zOffset],[-66,120+lift*100,40+zOffset]],'#35463e','#b3a67e');
    for(const side of [-1,1])book+=path([[side*3,y(3),-36+zOffset],[side*59,y(59),-36+zOffset],[side*59,y(59),34+zOffset],[side*3,y(3),34+zOffset]],side<0?'#c9bd93':'#b8ad87','#827b5f');
    for(const side of [-1,1])for(let n=0;n<5;n++)book+=line([[side*12,y(12)+.3,-22+n*10+zOffset],[side*51,y(51)+.3,-22+n*10+zOffset]],'#626958',.7,.8);
    for(const side of [-1,1])for(let n=0;n<3;n++){const x=side*(21+n*12),z=-16+n*13+zOffset;book+=line([[x,y(x)+.8,z+5],[x,y(x)+.8,z-8],[x+side*5,y(x)+.8,z-4],[x+side*4,y(x)+.8,z+1]],'#4e5b4d',1.4,.9);}
    score.innerHTML=book;
    const residual=document.getElementById('midbossResidualLines');
    if(residual){
      const remnants=[
        [[-31,123,7],[-39,145,6],[-13,161,1],[-28,180,5],[-7,183,7]],
        [[27,123,-9],[42,147,-12],[23,174,-10],[46,183,-8]],
        [[3,123,4],[9,158,2],[-5,189,2],[17,211,3],[45,212,4],[89,212,5],[140,212,5],[175,212,5]]
      ];
      residual.innerHTML=remnants.map((points,i)=>'<g class="'+(i===2?'midboss-stuck-line':'midboss-broken-line')+'">'+line(points,i===2?'#c4dfea':'#8da9bd',i===2?1.4:.9,i===2?.75:.38)+'</g>').join('');
    }
    beams.innerHTML=Array.from({length:5},(_,i)=>{
      const points=Array.from({length:75},(_,j)=>{const t=j/74,r=Math.sin(t*Math.PI)*(210+i*25),a=t*Math.PI*2+i*1.2;return[Math.cos(a)*r,118+Math.sin(t*Math.PI)*(145+i*32),Math.sin(a)*r*.9]});
      return line(points,'#b9f0f7',1.8,.85);
    }).join('');
    const launchBeam=document.getElementById('midbossLaunchBeam'),launchStaff=document.getElementById('midbossLaunchStaff');
    if(launchBeam)launchBeam.innerHTML=line([[0,123,0],[0,485,0]],'#e3fbff',5,.95)+line([[0,123,0],[0,485,0]],'#80d9f7',17,.22);
    if(launchStaff){
      let staff='';
      for(let row=0;row<5;row++){
        let chain=[];
        function flush(){if(chain.length>1)staff+=line(chain,'#c0f3ff',2,.9);chain=[];}
        for(let i=0;i<=90;i++){
          const t=i/90,point=[(row-2)*(14+t*100),455-t*210+Math.sin(t*Math.PI)*35,-40+t*1100];
          if(!project(point,pose)){flush();continue;}chain.push(point);
        }
        flush();
      }
      launchStaff.innerHTML=staff;
    }
    particles.innerHTML=Array.from({length:42},(_,i)=>{
      const a=i*2.399,r=25+i%8*13,p=project([Math.cos(a)*r,123,Math.sin(a)*r],pose),q=project([Math.cos(a)*(r+40),220+i%7*23,Math.sin(a)*(r+40)],pose);
      if(!p||!q)return '';return '<circle cx="'+p[0].toFixed(2)+'" cy="'+p[1].toFixed(2)+'" r="'+(1+i%3*.4)+'" style="--midboss-px:'+(q[0]-p[0]).toFixed(2)+'px;--midboss-py:'+(q[1]-p[1]).toFixed(2)+'px;--midboss-delay:'+(-i*.19)+'s"/>';
    }).join('');
  }
  function stop(){if(frame!==null)cancelAnimationFrame(frame);frame=null;}
  function animate(duration,update){stop();if(duration<=0){update(1);render();return;}const start=performance.now();function step(now){const t=Math.min(1,(now-start)/duration);update(t*t*(3-2*t));render();frame=t<1?requestAnimationFrame(step):null;}frame=requestAnimationFrame(step);}
  root.SanctuaryMidbossRoom={
    reset(){stop();progress=0;lift=0;pose=poseAt(0);render();},
    setApproach(value){stop();progress=value;pose=poseAt(progress);render();},
    approach(duration){const from=progress;animate(duration,t=>{progress=from+(1-from)*t;pose=poseAt(progress);});},
    takeScore(duration){animate(duration,t=>{lift=t;});},
    beginLaunch(){stop();launchPose={position:[...pose.position],target:[...pose.target],focal:pose.focal};},
    launchProgress(t){
      if(!launchPose)return;
      const tilt=Math.max(0,Math.min(1,(t-.36)/.22)),rush=Math.pow(Math.max(0,Math.min(1,(t-.48)/.35)),2);
      pose={position:launchPose.position.map((v,i)=>v+([0,305,-90][i]-v)*rush),target:[0,110+tilt*265,-180*rush],focal:620};render();
    },
    cancelLaunch(){if(launchPose){pose=launchPose;launchPose=null;render();}},
    look(yawDelta,pitchDelta){
      stop();const direction=sub(pose.target,pose.position),length=Math.hypot(...direction);
      const yaw=Math.atan2(direction[0],-direction[2])+yawDelta*Math.PI/180;
      const pitch=Math.max(-25*Math.PI/180,Math.min(25*Math.PI/180,Math.asin(-direction[1]/length)+pitchDelta*Math.PI/180));
      pose.target=add(pose.position,[Math.sin(yaw)*Math.cos(pitch)*600,-Math.sin(pitch)*600,-Math.cos(yaw)*Math.cos(pitch)*600]);render();
    },
    beginExit(){stop();const direction=sub(pose.target,pose.position),startYaw=Math.atan2(direction[0],-direction[2])*180/Math.PI;exit={position:[...pose.position],startYaw,startPitch:Math.atan2(-direction[1],Math.hypot(direction[0],direction[2])),turn:((180-startYaw)%360+540)%360-180};},
    exitTurn(t){if(!exit)return;const a=(exit.startYaw+exit.turn*t)*Math.PI/180;const pitch=exit.startPitch+(Math.atan2(90,600)-exit.startPitch)*t;pose.target=add(pose.position,[Math.sin(a)*Math.cos(pitch)*600,-Math.sin(pitch)*600,-Math.cos(a)*Math.cos(pitch)*600]);render();},
    exitMove(t){if(!exit)return;pose.position=exit.position.map((v,i)=>v+([0,190,850][i]-v)*t);pose.target=[0,175,980];render();},stop
  };
})(globalThis);
