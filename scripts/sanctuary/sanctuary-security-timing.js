(function(root){
  root.SanctuarySecurityTiming={create({render,onComplete,onHit=()=>{},onMiss=()=>{}}){
    const centers=[.4,.67,.2],periods=[2300,1950,1700],offsets=[0,.65,.3],width=.12;
    let row=0,start=0,phase='idle',until=0,locked=[],positions=[0,0,0],cycles=[...offsets],last=0,speed=1;
    function draw(){render({row,phase,positions:[...positions],centers,width});}
    function update(now){
      if(phase==='idle'||phase==='complete')return;
      if(phase==='miss'&&now>=until){row=0;locked=[];start=now;last=now;cycles=[...offsets];speed=1;phase='running';}
      if(phase==='hit'&&now>=until){row++;phase='running';}
      for(let i=0;i<3;i++){cycles[i]+=Math.max(0,now-last)/periods[i]*speed;const t=cycles[i]%2;positions[i]=locked[i]??(t<=1?t:2-t);}
      last=now;draw();
    }
    return{
      start(now){row=0;locked=[];start=now;last=now;cycles=[...offsets];speed=1;phase='running';update(now);},
      stop(){phase='idle';},update,
      press(now){
        update(now);if(phase!=='running')return;
        if(Math.abs(positions[row]-centers[row])<=width/2){
          locked[row]=positions[row];speed*=1.35;onHit(row+1);
          if(row===2){phase='complete';draw();onComplete();}
          else{phase='hit';until=now+250;draw();}
        }else{phase='miss';until=now+700;draw();onMiss();}
      },get phase(){return phase;},get row(){return row;}
    };
  }};
})(globalThis);
