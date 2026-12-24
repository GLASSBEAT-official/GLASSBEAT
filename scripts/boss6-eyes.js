(function(root){
  'use strict';
  const sourceWidth=1672,sourceHeight=941;
  const region={x:500,y:266,width:672,height:270};
  const assetRoot=root.document?.currentScript?.src
    ? new URL('../songs/boss6/eye-layers-v1/',root.document.currentScript.src).href
    : 'songs/boss6/eye-layers-v1/';
  // Keep the original eyelid outlines outside these slightly inset windows.
  const eyes=[
    {cx:837,cy:350,crop:[754,288,165,166],scale:.95,
      mask:'M610 355C690 350 726 273 837 273C948 273 984 350 1068 355C993 360 951 424 837 424C727 424 686 360 610 355Z',
      keys:[[0,0,0],[.07,-26,5],[.19,-26,5],[.25,27,-6],[.38,27,-6],[.44,-16,10],[.58,-16,10],[.64,23,5],[.77,23,5],[.83,-13,-8],[.90,-13,-8],[.98,0,0],[1,0,0]]},
    {cx:681,cy:475,crop:[604,417,117,115],scale:.90,
      mask:'M510 449C578 456 610 422 680 422C729 422 770 470 800 506C747 500 724 526 680 526C616 526 572 464 510 449Z',
      keys:[[0,0,0],[.04,-18,-5],[.15,-18,-5],[.21,20,7],[.33,20,7],[.39,-12,8],[.50,-12,8],[.57,17,-7],[.70,17,-7],[.76,-18,2],[.89,-18,2],[.98,0,0],[1,0,0]]},
    {cx:995,cy:475,crop:[933,426,111,102],scale:.95,
      mask:'M872 506C905 470 945 422 995 422C1065 422 1098 456 1162 449C1100 464 1060 526 995 526C952 526 929 500 872 506Z',
      keys:[[0,0,0],[.035,18,4],[.12,18,4],[.18,-19,-7],[.29,-19,-7],[.35,16,8],[.47,16,8],[.53,-18,3],[.66,-18,3],[.73,13,-8],[.86,13,-8],[.98,0,0],[1,0,0]]}
  ];
  let assets=null,pending=null,canvas=null,context=null,paths=null,viewport='';
  function sampleGaze(index,progress){
    const keys=eyes[index].keys,p=Math.max(0,Math.min(1,progress));
    let i=0;while(i+1<keys.length-1&&keys[i+1][0]<p)i++;
    const a=keys[i],b=keys[i+1],t=Math.max(0,Math.min(1,(p-a[0])/(b[0]-a[0]))),ease=t*t*(3-2*t);
    return [a[1]+(b[1]-a[1])*ease,a[2]+(b[2]-a[2])*ease];
  }
  function preload(){
    if(pending)return pending;
    pending=Promise.all(['background-base.png','iris-upper.png','iris-lower-left.png','iris-lower-right.png'].map(file=>new Promise((resolve,reject)=>{
      const image=new root.Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error(file));image.src=assetRoot+file;
    }))).then(images=>{assets=images;return true;}).catch(error=>{root.console?.warn('boss6 eye assets unavailable; keeping the original background.',error);return false;});
    return pending;
  }
  function ensure(){
    if(canvas)return true;
    if(!assets||typeof root.Path2D!=='function')return false;
    const next=root.document.createElement('canvas');next.id='boss6EyeMotion';next.width=region.width;next.height=region.height;
    next.setAttribute('aria-hidden','true');const ctx=next.getContext('2d');if(!ctx)return false;
    paths=eyes.map(eye=>new root.Path2D(eye.mask));canvas=next;context=ctx;root.document.body.appendChild(canvas);return true;
  }
  function fit(){
    const width=root.innerWidth,height=root.innerHeight,key=width+':'+height;if(key===viewport)return;viewport=key;
    const scale=Math.max(width/sourceWidth,height/sourceHeight);
    const x=(width-sourceWidth*scale)/2,y=(height-sourceHeight*scale)/2;
    Object.assign(canvas.style,{left:(x+region.x*scale)+'px',top:(y+region.y*scale)+'px',width:region.width*scale+'px',height:region.height*scale+'px'});
  }
  function update(currentMs,startMs,endMs,cycleMs=endMs-startMs){
    if(currentMs<startMs||currentMs>=endMs||endMs<=startMs){if(canvas)canvas.style.display='none';return;}
    if(!ensure())return;
    fit();canvas.style.display='block';
    const elapsed=currentMs-startMs;
    const progress=(elapsed%Math.max(1,cycleMs))/Math.max(1,cycleMs);
    const returnToCenter=Math.min(1,(endMs-currentMs)/260);
    canvas.style.opacity=String(Math.min(1,(currentMs-startMs)/120,(endMs-currentMs)/170));
    context.setTransform(1,0,0,1,0,0);context.clearRect(0,0,region.width,region.height);
    context.translate(-region.x,-region.y);
    eyes.forEach((eye,index)=>{
      context.save();
      context.translate(eye.cx,eye.cy);context.scale(.94,.94);context.translate(-eye.cx,-eye.cy);context.clip(paths[index]);
      context.setTransform(1,0,0,1,-region.x,-region.y);
      context.drawImage(assets[0],region.x,region.y,region.width,region.height,region.x,region.y,region.width,region.height);
      const [dx,dy]=sampleGaze(index,progress),[sx,sy,sw,sh]=eye.crop,w=sw*eye.scale,h=sh*eye.scale;
      context.drawImage(assets[index+1],sx,sy,sw,sh,eye.cx+dx*returnToCenter-w/2,eye.cy+dy*returnToCenter-h/2,w,h);
      context.restore();
    });
  }
  function reset(){if(canvas){canvas.style.display='none';context.clearRect(0,0,region.width,region.height);}viewport='';}
  const api={preload,update,reset,sampleGaze,outlinePaths:eyes.map(eye=>({path:eye.mask,cx:eye.cx,cy:eye.cy}))};root.Boss6Eyes=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
