(function(root){
  const camera={x:0,y:200,z:200,pitch:12*Math.PI/180,focal:620};
  function cameraPoint(point,yaw=0){
    const angle=yaw*Math.PI/180,dx=point[0]-camera.x,dy=point[1]-camera.y,dz=point[2]-camera.z;
    const x=Math.cos(angle)*dx+Math.sin(angle)*dz;
    const forward=Math.sin(angle)*dx-Math.cos(angle)*dz;
    return [x,Math.cos(camera.pitch)*dy+Math.sin(camera.pitch)*forward,Math.cos(camera.pitch)*forward-Math.sin(camera.pitch)*dy];
  }
  function screen(p){return[500+p[0]*camera.focal/p[2],330-p[1]*camera.focal/p[2]];}
  function project(point,yaw=0){const p=cameraPoint(point,yaw);return p[2]>25?screen(p):null;}
  function polygon(points,yaw=0){
    const input=points.map(p=>cameraPoint(p,yaw)),clipped=[];
    for(let i=0;i<input.length;i++){
      const a=input[i],b=input[(i+1)%input.length],insideA=a[2]>=25,insideB=b[2]>=25;
      if(insideA)clipped.push(a);
      if(insideA!==insideB){const t=(25-a[2])/(b[2]-a[2]);clipped.push(a.map((v,j)=>v+(b[j]-v)*t));}
    }
    return clipped.length<3?'':clipped.map((p,i)=>(i?'L':'M')+screen(p).map(v=>v.toFixed(2)).join(' ')).join('')+'Z';
  }
  function circle(x,z,r,y=0){return Array.from({length:80},(_,i)=>{const a=i*Math.PI*2/80;return[x+Math.cos(a)*r,y,z+Math.sin(a)*r]});}
  // 前方は壁で閉じ、左右へ伸びる横廊下に後方の進入路が接続する。
  const room={front:-600,back:300,extent:1450,halfStem:170,height:400,stemEnd:1550,vaultSpring:260,vaultRise:140,branchFront:-300,branchBack:300,branchStart:340,openingWidth:600};
  const floors=[
    [[-340,0,-600],[340,0,-600],[340,0,300],[-340,0,300]],
    [[-room.extent,0,room.branchFront],[-340,0,room.branchFront],[-340,0,room.branchBack],[-room.extent,0,room.branchBack]],
    [[340,0,room.branchFront],[room.extent,0,room.branchFront],[room.extent,0,room.branchBack],[340,0,room.branchBack]],
    [[-170,0,300],[170,0,300],[170,0,1550],[-170,0,1550]]
  ];
  const walls=[];
  function wall(x1,x2,z,height,fill){walls.push({points:[[x1,0,z],[x2,0,z],[x2,height,z],[x1,height,z]],fill});}
  wall(-340,340,-600,400,'#263b41');
  for(const sign of [-1,1]){
    wall(sign*340,sign*room.extent,room.branchFront,260,'#21343d');
    wall(sign*340,sign*room.extent,room.branchBack,260,'#172b34');
    for(const [near,far]of [[room.front,room.branchFront],[room.branchBack,room.back]])if(far>near)walls.push({points:[[sign*340,0,near],[sign*340,0,far],[sign*340,400,far],[sign*340,400,near]],fill:'#2c4249'});
    wall(sign*170,sign*340,300,400,'#1b3039');
    walls.push({points:[[sign*170,0,300],[sign*170,0,1550],[sign*170,400,1550],[sign*170,400,300]],fill:'#1c3038'});
  }
  function vaultPoint(x,angle){return[x,260+Math.sin(angle)*140,(room.branchFront+room.branchBack)/2+Math.cos(angle)*(room.branchBack-room.branchFront)/2];}
  const ceilings=[
    {points:[[-340,400,-600],[340,400,-600],[340,400,300],[-340,400,300]],fill:'#172a33'},
    {points:[[-170,400,300],[170,400,300],[170,400,1550],[-170,400,1550]],fill:'#12242d'}
  ];
  const ribs=[],ribPositions=[350,680,1010,1340];
  for(const sign of [-1,1]){
    for(let segment=0;segment<28;segment++){
      const a=segment*Math.PI/28,b=(segment+1)*Math.PI/28;
      ceilings.push({points:[vaultPoint(sign*340,a),vaultPoint(sign*room.extent,a),vaultPoint(sign*room.extent,b),vaultPoint(sign*340,b)],fill:segment<14?'#182b35':'#1e333d'});
      const edgeA=vaultPoint(sign*340,a),edgeB=vaultPoint(sign*340,b);
      walls.push({points:[edgeA,edgeB,[sign*340,400,edgeB[2]],[sign*340,400,edgeA[2]]],fill:'#293e45'});
    }
    for(const x of ribPositions)for(let segment=0;segment<28;segment++){
      const a=segment*Math.PI/28,b=(segment+1)*Math.PI/28;
      ribs.push({points:[vaultPoint(sign*(x-9),a),vaultPoint(sign*(x+9),a),vaultPoint(sign*(x+9),b),vaultPoint(sign*(x-9),b)],fill:'#3c5357'});
    }
  }
  function passageOutline(sign,outer=false){
    const x=sign*room.extent,center=(room.branchFront+room.branchBack)/2;
    const halfWidth=outer?(room.branchBack-room.branchFront)/2:room.openingWidth/2;
    const points=[[x,0,center-halfWidth],[x,room.vaultSpring,center-halfWidth]];
    for(let i=0;i<=40;i++){
      const angle=Math.PI-i*Math.PI/40;
      points.push([x,room.vaultSpring+Math.sin(angle)*room.vaultRise,center+Math.cos(angle)*halfWidth]);
    }
    points.push([x,0,center+halfWidth]);
    return points;
  }
  function clipAxis(points,axis,limit,sense){
    const output=[];
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length],da=sense*(a[axis]-limit),db=sense*(b[axis]-limit);
      if(da<=0)output.push(a);
      if((da<=0)!==(db<=0)){const t=da/(da-db);output.push(a.map((v,j)=>v+(b[j]-v)*t));}
    }
    return output;
  }
  function screenRay(x,y,yaw){
    const angle=yaw*Math.PI/180,u=(x-500)/camera.focal,v=(330-y)/camera.focal;
    const vertical=Math.cos(camera.pitch)*v-Math.sin(camera.pitch),forward=Math.sin(camera.pitch)*v+Math.cos(camera.pitch);
    return[Math.cos(angle)*u+Math.sin(angle)*forward,vertical,Math.sin(angle)*u-Math.cos(angle)*forward];
  }
  function pointVisible(point,faces){
    const origin=[camera.x,camera.y,camera.z],direction=point.map((v,i)=>v-origin[i]);
    const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    for(const face of faces){const p=face.points;
      for(let i=1;i<p.length-1;i++){
        const e1=sub(p[i],p[0]),e2=sub(p[i+1],p[0]),h=cross(direction,e2),det=dot(e1,h);
        if(Math.abs(det)<1e-8)continue;
        const inverse=1/det,s=sub(origin,p[0]),u=inverse*dot(s,h);if(u<0||u>1)continue;
        const q=cross(s,e1),v=inverse*dot(direction,q);if(v<0||u+v>1)continue;
        const t=inverse*dot(e2,q);if(t>.00001&&t<.9999)return false;
      }
    }
    return true;
  }
  const api={clipAxis,screenRay,pointVisible,passageOutline,camera,cameraPoint,project,polygon,circle,room,floors,walls,ceilings,ribs,ribPositions,vaultPoint,pedestal:[0,0,-460],entrance:[room.extent,0,(room.branchFront+room.branchBack)/2],leftEntrance:[-room.extent,0,(room.branchFront+room.branchBack)/2],arrival:[0,0,1450]};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SanctuarySpace=api;
})(globalThis);
