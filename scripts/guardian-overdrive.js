(function(root){
  let layer=null,lights=null,rails=[],rays=[],last=-Infinity,viewport='',target=null,missUntil=[0,0,0,0,0];
  function reset(){for(let i=0;i<5;i++){const pane=root.document.getElementById('guardianLaneWarp'+i);if(pane)pane.style.background='';}layer?.remove();layer=null;lights=null;rails=[];rays=[];last=-Infinity;viewport='';target=null;missUntil.fill(0);}
  function miss(lanes,now){if(!layer)return;for(const lane of lanes)if(Number.isInteger(lane)&&lane>=0&&lane<5)missUntil[lane]=now+1500;}
  function update(now,start,end,beat){
    if(now<start)return;
    if(!layer){
      layer=root.document.createElement('div');layer.id='guardianOverdrive';layer.setAttribute('aria-hidden','true');
      const machine=root.document.createElement('div');machine.className='guardian-overdrive-machine';machine.style.backgroundImage=root.getComputedStyle(root.document.body).backgroundImage;layer.appendChild(machine);
      lights=root.document.createElement('div');lights.className='guardian-overdrive-lights';layer.appendChild(lights);
      for(const side of ['left','right'])for(let row=0;row<2;row++){const line=root.document.createElement('i');line.className='guardian-overdrive-rail '+side;layer.appendChild(line);rails.push(line);}
      for(let i=0;i<14;i++){const ray=root.document.createElement('i');ray.className='guardian-capture-ray';layer.appendChild(ray);rays.push(ray);}
      const field=root.document.getElementById('game');root.document.body.insertBefore(layer,field);
    }
    if(now>=last&&now-last<40)return;last=now;
    const w=root.innerWidth,h=root.innerHeight,key=w+':'+h;
    if(key!==viewport){viewport=key;const game=root.document.getElementById('game')?.getBoundingClientRect();const judge=root.document.getElementById('judgeline')?.getBoundingClientRect();target={x:game?game.left+game.width/2:w/2,y:judge?judge.top:h*.8,left:game?.left??w/2-250,width:game?.width??500};rails.forEach((rail,i)=>{rail.style.width=Math.max(0,(i<2?target.left:w-target.left-target.width)+10)+'px';});}
    const age=now-start,ending=Math.max(0,Math.min(1,(now-end)/650));
    layer.style.opacity=String(Math.min(1,age/70));
    const recovery=age<180?0:Math.min(1,(age-180)/450);
    lights.style.opacity=String(recovery*(1-ending));lights.style.transform='scaleX('+(1-ending).toFixed(3)+')';
    rails.forEach((rail,i)=>{rail.style.opacity=String(Math.min(1,Math.max(0,(age-250)/450))*(1-ending));const travel=Math.sin(Math.max(0,age-250)/1700+(i%2)*Math.PI*.75+(i<2?0:Math.PI))*h*.2;rail.style.transform='translate3d(0,'+travel.toFixed(2)+'px,0) scaleX('+Math.min(1,Math.max(0,(age-200-i*100)/500)).toFixed(3)+')';});
    for(let i=0;i<rays.length;i++){
      const phase=((age-650)/1800+i/rays.length)%1,sx=i%2?w+30:-30,sy=h*(.12+(i%7)*.12),dx=target.x-sx,dy=target.y-sy;
      rays[i].style.transform='translate3d('+(sx+dx*phase).toFixed(2)+'px,'+(sy+dy*phase).toFixed(2)+'px,0) rotate('+Math.atan2(dy,dx)+'rad)';
      rays[i].style.opacity=String(age>650&&phase>=0&&now<end?Math.sin(phase*Math.PI)*.6:0);
    }
    for(let i=0;i<5;i++){const pane=root.document.getElementById('guardianLaneWarp'+i);if(pane)pane.style.background=now<missUntil[i]?'linear-gradient(to bottom,rgba(255,20,52,.32),rgba(190,0,35,.06) 65%,transparent)':'';}
    if(now>=end+650){rays.forEach(ray=>ray.style.opacity='0');}
  }
  root.GuardianOverdrive={update,miss,reset};
})(globalThis);
