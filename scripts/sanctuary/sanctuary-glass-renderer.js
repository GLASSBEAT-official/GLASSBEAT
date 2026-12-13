/* Depth-tested room rendering. The exploration and dialogue stay in sanctuary-glass-lab.js. */
(function(root){
  'use strict';
  function create(overlay){
    if(!document.createElement||!overlay.parentNode)return null;
    const canvas=document.createElement('canvas');canvas.id=overlay.id==='glassLabScene'?'glassLabDepthScene':overlay.id+'Depth';canvas.className='sanctuary-depth-scene';canvas.setAttribute('aria-hidden','true');
    const gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,preserveDrawingBuffer:false});
    if(!gl)return createSoftware(overlay);
    overlay.parentNode.insertBefore(canvas,overlay);
    const vertex=`attribute vec3 aPosition;attribute vec4 aColor;attribute vec2 aUV;
      uniform vec3 uEye;uniform vec4 uBasis;uniform vec2 uScale;uniform float uRadius;
      varying vec4 vColor;varying vec2 vUV;varying float vDepth;
      void main(){vec3 d=aPosition-uEye;float depth=d.x*uBasis.y-d.z*uBasis.x;
        vec3 q=vec3(d.x*uBasis.x+d.z*uBasis.y,d.y*uBasis.z+depth*uBasis.w,depth*uBasis.z-d.y*uBasis.w);
        gl_Position=vec4(q.xy*uScale,1.00481155*q.z-24.0577386,q.z);
        gl_PointSize=clamp(uRadius/max(q.z,12.0),1.0,96.0);vColor=aColor;vUV=aUV;vDepth=q.z;}`;
    const fragment=`precision mediump float;varying vec4 vColor;varying vec2 vUV;varying float vDepth;
      uniform sampler2D uTexture;uniform float uMode;uniform float uLight;
      void main(){vec4 c=vColor;
        if(uMode>1.5){float r=length(gl_PointCoord-vec2(.5))*2.0;if(r>1.0)discard;c.a*=exp(-r*r*5.0);c.rgb+=vec3(pow(max(0.0,1.0-r*2.8),2.0)*.45);}
        else if(uMode>.5){c*=texture2D(uTexture,vUV);if(c.a<.01)discard;}
        float fog=clamp((vDepth-550.0)/2800.0,0.0,.52);
        c.rgb=mix(c.rgb*mix(.42,1.0,uLight),vec3(.035,.055,.06),fog);gl_FragColor=c;}`;
    function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
    const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;gl.useProgram(program);
    const uniforms=Object.fromEntries(['uEye','uBasis','uScale','uRadius','uMode','uLight','uTexture'].map(k=>[k,gl.getUniformLocation(program,k)]));
    const attributes=Object.fromEntries(['aPosition','aColor','aUV'].map(k=>[k,gl.getAttribLocation(program,k)]));
    const staticBuffer=gl.createBuffer(),effectBuffer=gl.createBuffer(),textures=new Map();let count=0,focal=1,roomLight=1;
    function bind(buffer){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [name,size,offset]of [['aPosition',3,0],['aColor',4,12],['aUV',2,28]]){gl.enableVertexAttribArray(attributes[name]);gl.vertexAttribPointer(attributes[name],size,gl.FLOAT,false,36,offset);}}
    function color(value){if(value[0]==='#'){const h=value.slice(1),v=h.length<5?h.split('').map(c=>c+c).join(''):h;return[parseInt(v.slice(0,2),16)/255,parseInt(v.slice(2,4),16)/255,parseInt(v.slice(4,6),16)/255,v.length===8?parseInt(v.slice(6,8),16)/255:1];}const m=value.match(/[\d.]+/g).map(Number);return[m[0]/255,m[1]/255,m[2]/255,m[3]??1];}
    function vertices(faces){
      const values=[];for(const face of faces){const p=face.points,c=color(face.color),a=p[0],b=p[1],d=p[2],u=b.map((v,i)=>v-a[i]),v=d.map((n,i)=>n-a[i]);const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...normal)||1;
        const shade=.60+.40*(Math.abs(normal[0])*.45+Math.abs(normal[1])*.98+Math.abs(normal[2])*.72)/length;
        const lit=[c[0]*shade,c[1]*shade,c[2]*shade,c[3]];
        for(let i=1;i<p.length-1;i++)for(const point of [p[0],p[i],p[i+1]])values.push(...point,...lit,0,0);
      }
      return new Float32Array(values);
    }
    function upload(faces){const values=vertices(faces);count=values.length/9;gl.bindBuffer(gl.ARRAY_BUFFER,staticBuffer);gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW);
    }
    function begin(camera,w,h,dpr,light){
      const width=Math.round(w*dpr),height=Math.round(h*dpr);if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      gl.viewport(0,0,width,height);gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.clearColor(.025,.04,.045,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      focal=Math.min(w*.8,h*1.05);roomLight=light;gl.uniform3f(uniforms.uEye,camera.x,camera.y,camera.z);gl.uniform4f(uniforms.uBasis,Math.cos(camera.yaw),Math.sin(camera.yaw),Math.cos(camera.pitch),Math.sin(camera.pitch));gl.uniform2f(uniforms.uScale,2*focal/w,2*focal/h);gl.uniform1f(uniforms.uMode,0);gl.uniform1f(uniforms.uRadius,1);gl.uniform1f(uniforms.uLight,light);
      bind(staticBuffer);gl.drawArrays(gl.TRIANGLES,0,count);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    }
    function draw(points,value,type,mode=0,uv=null,opacity=1){
      const c=color(value);c[3]*=opacity;const values=[];points.forEach((p,i)=>values.push(...p,...c,...(uv?.[i]||[0,0])));
      bind(effectBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.DYNAMIC_DRAW);gl.uniform1f(uniforms.uMode,mode);gl.uniform1f(uniforms.uLight,mode===0?Math.max(.65,roomLight):1);gl.drawArrays(type,0,points.length);
    }
    function text(value,p,size,tint,reverse,opacity){
      let texture=textures.get(value);if(!texture){
        const image=document.createElement('canvas'),pen=image.getContext('2d');pen.font='64px "DotGothic16", sans-serif';image.width=Math.ceil(pen.measureText(value).width)+24;image.height=96;pen.font='64px "DotGothic16", sans-serif';pen.fillStyle='#fff';pen.textAlign='center';pen.textBaseline='middle';pen.fillText(value,image.width/2,46);
        const handle=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,handle);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);texture={handle,width:image.width/64,height:image.height/64};textures.set(value,texture);
      }
      const x=texture.width*size/2*(reverse?-1:1),y=texture.height*size/2,a=[p[0]-x,p[1]-y,p[2]],b=[p[0]+x,p[1]-y,p[2]],c=[p[0]+x,p[1]+y,p[2]],d=[p[0]-x,p[1]+y,p[2]];
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture.handle);gl.uniform1i(uniforms.uTexture,0);draw([a,b,c,a,c,d],tint,gl.TRIANGLES,1,[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]],opacity);
    }
    function solid(faces){
      const data=vertices(faces);bind(effectBuffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.uniform1f(uniforms.uMode,0);gl.uniform1f(uniforms.uLight,roomLight);gl.depthMask(true);gl.disable(gl.BLEND);gl.drawArrays(gl.TRIANGLES,0,data.length/9);gl.enable(gl.BLEND);gl.depthMask(false);
    }
    return{upload,begin,solid,text,line(points,tint){draw(points,tint,gl.LINE_STRIP);},polygon(points,tint){const triangles=[];for(let i=1;i<points.length-1;i++)triangles.push(points[0],points[i],points[i+1]);draw(triangles,tint,gl.TRIANGLES);},ball(point,r,tint,opacity){gl.uniform1f(uniforms.uRadius,r*7*focal*(canvas.width/overlay.clientWidth||1));draw([point],tint,gl.POINTS,2,null,opacity);},get depthTested(){return true;}};
  }

  function createSoftware(canvas){
    const ctx=canvas.getContext('2d');let camera={x:0,y:0,z:0,yaw:0,pitch:0},width=1,height=1,focal=1,ratio=1,tree=null,combined=null,solidKey='',light=1;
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

    const triangles=faces=>faces.flatMap(f=>f.points.slice(1,-1).map((p,i)=>({...f,points:[f.points[0],p,f.points[i+2]]}))).filter(planeOf);
    function insert(node,list){if(!list.length)return node;if(!node)return partition(list);const same=[],front=[],back=[];for(const f of list){const kind=classify(f,node.plane);if(kind===0)same.push(f);else if(kind===1)front.push(f);else if(kind===-1)back.push(f);else{const plus=[],minus=[];for(let i=0;i<f.points.length;i++){const a=f.points[i],b=f.points[(i+1)%f.points.length],da=distance(a,node.plane),db=distance(b,node.plane);if(da>=-.01)plus.push(a);if(da<=.01)minus.push(a);if(da*db<0&&Math.abs(da)>.01&&Math.abs(db)>.01){const t=da/(da-db),p=a.map((v,j)=>v+(b[j]-v)*t);plus.push(p);minus.push(p);}}if(plus.length>=3)front.push({...f,points:plus});if(minus.length>=3)back.push({...f,points:minus});}}return{plane:node.plane,same:[...node.same,...same],front:insert(node.front,front),back:insert(node.back,back)};}
    function transform(p){const dx=p[0]-camera.x,dz=p[2]-camera.z,dy=p[1]-camera.y,depth=dx*Math.sin(camera.yaw)-dz*Math.cos(camera.yaw);return[dx*Math.cos(camera.yaw)+dz*Math.sin(camera.yaw),dy*Math.cos(camera.pitch)+depth*Math.sin(camera.pitch),depth*Math.cos(camera.pitch)-dy*Math.sin(camera.pitch)];}
    function project(p){const q=transform(p);return q[2]<12?null:[width/2+q[0]*focal/q[2],height/2-q[1]*focal/q[2]];}
    function polygon(points,color){const q=points.map(transform),out=[];for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];if(a[2]>=12)out.push(a);if((a[2]>=12)!==(b[2]>=12)){const t=(12-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,12]);}}if(out.length<3)return;ctx.beginPath();out.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](width/2+p[0]*focal/p[2],height/2-p[1]*focal/p[2]));ctx.closePath();ctx.fillStyle=color;ctx.fill();}
    function render(node){ctx.setTransform(ratio,0,0,ratio,0,0);ctx.fillStyle='#09171b';ctx.fillRect(0,0,width,height);const faces=[];ordered(node,faces);for(const f of faces)polygon(f.points,f.color);if(light<1){ctx.fillStyle='rgba(0,8,12,'+(1-light)*.5+')';ctx.fillRect(0,0,width,height);}}
    return{depthTested:false,software:true,upload(faces){tree=partition(triangles(faces));solidKey='';combined=null;},begin(eye,w,h,dpr,gain){camera=eye;width=w;height=h;ratio=dpr;light=gain;focal=Math.min(w*.8,h*1.05);render(tree);},solid(faces){const key=faces.map(f=>f.points[0].join(',')).join(';');if(key!==solidKey||!combined){solidKey=key;combined=insert(tree,triangles(faces));}render(combined);},polygon,line(points,color){ctx.beginPath();let started=false;for(const p of points){const q=project(p);if(!q){started=false;continue;}ctx[started?'lineTo':'moveTo'](...q);started=true;}ctx.strokeStyle=color;ctx.lineWidth=1;ctx.stroke();},ball(p,r,color,opacity=1){const q=project(p);if(!q)return;ctx.save();ctx.globalAlpha=opacity;ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=10;ctx.beginPath();ctx.arc(q[0],q[1],r*focal/transform(p)[2],0,Math.PI*2);ctx.fill();ctx.restore();},text(value,p,size,color,reverse=false,opacity=1){const a=project(p),b=project([p[0]+(reverse?-1:1),p[1],p[2]]),c=project([p[0],p[1]-1,p[2]]);if(!a||!b||!c)return;ctx.save();ctx.globalAlpha=opacity;ctx.transform(b[0]-a[0],b[1]-a[1],c[0]-a[0],c[1]-a[1],a[0],a[1]);ctx.font=size+'px "DotGothic16",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(value,0,0);ctx.restore();}};
  }
  root.SanctuaryGlassRenderer={create,createSoftware};
})(globalThis);
