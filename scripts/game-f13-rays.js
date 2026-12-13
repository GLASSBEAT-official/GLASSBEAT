(function(root){
  const lifetime=3400,trainLength=1,spacing=105,rayCount=28;
  let ink=null,canvas=null,ctx=null,bursts=[],fired=new Set(),lastMs=-Infinity,lastFrame=-Infinity,laneCache=null,layoutKey=null,canvasDirty=false;
  function reset(){if(ink)ink.innerHTML='';bursts=[];fired.clear();lastMs=-Infinity;lastFrame=-Infinity;laneCache=null;layoutKey=null;canvasDirty=false;if(ctx)ctx.clearRect(0,0,canvas.width,canvas.height);}
  function ensureCanvas(){if(canvas)return;canvas=root.document.createElement('canvas');canvas.id='f13OrnamentRays';canvas.setAttribute('aria-hidden','true');root.document.body.prepend(canvas);ctx=canvas.getContext('2d');}
  function drawRod(x,y,angle,length,alpha,bright=false){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle-Math.PI/2);ctx.globalAlpha=alpha;
    ctx.lineWidth=1.3;ctx.strokeStyle=bright?'#ef88ba':'#b75086';ctx.beginPath();ctx.moveTo(0,-length/2);ctx.lineTo(0,length/2);
    for(const sign of [-1,1]){const y=sign*length*.32;ctx.moveTo(-4,y);ctx.lineTo(4,y);ctx.moveTo(0,y-sign*5);ctx.lineTo(-3,y);ctx.moveTo(0,y-sign*5);ctx.lineTo(3,y);}
    ctx.moveTo(0,-6);ctx.lineTo(4,0);ctx.lineTo(0,6);ctx.lineTo(-4,0);ctx.closePath();
    ctx.stroke();ctx.strokeStyle=bright?'#ffe0f0':'#efb8da';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(0,-length*.45);ctx.lineTo(0,length*.45);ctx.stroke();ctx.restore();
  }
  function drawInk(currentMs,scene,lane){
    if(!scene||!lane)return;
    const age=currentMs-scene.start;
    if(age<0){if(ink)ink.innerHTML='';return;}
    if(!ink){
      const field=root.document.getElementById('game');if(!field)return;
      ink=root.document.createElementNS('http://www.w3.org/2000/svg','svg');
      ink.id='f13LaneInk';ink.setAttribute('aria-hidden','true');field.appendChild(ink);
    }
    const w=lane.width,h=lane.height;
    ink.setAttribute('viewBox','0 0 '+w+' '+h);
    const radius=Math.min(1,age/1600)*Math.hypot(w/2,h)*1.22;
    let path='';
    // Uneven, rounded lobes evoke ink spreading in water rather than a geometric circle.
    for(let i=0;i<=240;i++){
      const angle=i/240*Math.PI*2;
      const r=radius*(1+.08*Math.sin(angle*9+.4)+.045*Math.sin(angle*17-1)+.025*Math.cos(angle*23));
      path+=(i?'L':'M')+(w/2+Math.cos(angle)*r).toFixed(2)+' '+(Math.sin(angle)*r).toFixed(2);
    }
    ink.innerHTML='<path d="'+path+'Z" fill="#020104"/>';
  }
  function update(currentMs,cues,scene=null){
    if(root.document.body.classList?.contains('resultProfileVisible'))return;
    if(currentMs<lastMs-1)reset();lastMs=currentMs;
    cues.forEach((time,index)=>{if(currentMs>=time&&!fired.has(index)){fired.add(index);if(currentMs-time<lifetime+trainLength*spacing)bursts.push({time,index});}});
    const climaxVisible=scene&&currentMs>=scene.start&&currentMs<scene.end;
    if(!bursts.length&&!climaxVisible){if(ctx&&canvasDirty){ctx.clearRect(0,0,canvas.width,canvas.height);canvasDirty=false;}return;}
    const w=root.innerWidth,h=root.innerHeight;
    const dimensions=w+':'+h;
    if(dimensions!==layoutKey){layoutKey=dimensions;laneCache=root.document.getElementById('game')?.getBoundingClientRect();}
    const lane=laneCache;
    // Restore the ink to its original per-frame update; only the rods are throttled.
    drawInk(currentMs,scene,lane);
    if(currentMs-lastFrame<1000/30)return;lastFrame=currentMs;
    bursts=bursts.filter(b=>currentMs-b.time<lifetime+trainLength*spacing);
    if(!bursts.length){if(ctx&&canvasDirty){ctx.clearRect(0,0,canvas.width,canvas.height);canvasDirty=false;}return;}
    ensureCanvas();const dpr=Math.min(1.25,root.devicePixelRatio||1);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    canvasDirty=true;
    const originX=lane?lane.left+lane.width/2:w/2,originY=lane?lane.top+65:h*.1;
    const bright=!!scene&&currentMs>=scene.start&&currentMs<scene.end;
    const speed=Math.hypot(w,h)*.6/1000,length=Math.max(72,Math.min(120,h*.15));
    bursts=bursts.filter(b=>currentMs-b.time<lifetime+trainLength*spacing);
    for(const burst of bursts)for(let ray=0;ray<rayCount;ray++){
      const angle=ray*Math.PI*2/rayCount+(burst.index%2)*Math.PI/rayCount;
      for(let i=0;i<trainLength;i++){const age=currentMs-burst.time-i*spacing;if(age<0||age>=lifetime)continue;
        const r=28+age*speed,x=originX+Math.cos(angle)*r,y=originY+Math.sin(angle)*r;
        if(x<-100||x>w+100||y<-100||y>h+100)continue;
        const fade=Math.min(1,age/100,(lifetime-age)/650);
        if(bright)for(const trail of [24]){const tail=r-trail;if(tail>0)drawRod(originX+Math.cos(angle)*tail,originY+Math.sin(angle)*tail,angle,length,.12*fade,true);}
        drawRod(x,y,angle,length,(bright?.92:.72)*fade*(1-i*.035),bright);
      }
    }
  }
  root.F13OrnamentRays={update,reset,get activeBursts(){return bursts.length;}};
})(globalThis);
