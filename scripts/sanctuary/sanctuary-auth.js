(function(root){
  const key='glassbeatSanctuaryAuthV1',code='6157';
  const digits={6:['01110','10000','10000','11110','10001','10001','01110'],1:['00100','01100','00100','00100','00100','00100','01110'],5:['11111','10000','10000','11110','00001','10001','01110'],7:['11111','00001','00010','00100','01000','01000','01000']};
  const result=code.split('').flatMap((d,i)=>[...(i?['00000']:[]),...digits[d]]).map(row=>[...row].map(Number));
  // A transparent cell survives the overlay only when both plates have a hole there.
  const padded=Array.from({length:37},(_,y)=>Array.from({length:11},(_,x)=>result[y-3]?.[x-3]||0));
  const plates=[0,1].map(index=>padded.map((row,y)=>row.map((value,x)=>value||((x*7+y*11+(x*y)%5)%2===index?1:0))));
  const registration={desk:{x:-8,y:8},device:{x:10,y:-8}};
  let state={keys:[],unlocked:false},drag=null,positions={};
  const dialog=document.getElementById('sanctuaryAuth'),body=document.getElementById('authBody'),title=document.getElementById('authTitle'),feedback=document.getElementById('authFeedback');
  const read=()=>{try{state=JSON.parse(root.localStorage?.getItem(key)||'null')||{keys:[],unlocked:false};if(!Array.isArray(state.keys))state.keys=[];}catch(error){state={keys:[],unlocked:false};}};
  const inventoryButton=document.getElementById('sanctuaryKeys');
  function syncButton(){const hidden=state.unlocked||!state.keys.some(id=>id==='desk'||id==='device');for(const id of ['sanctuaryKeys','securityKeys','performanceLabKeys']){const button=document.getElementById(id);if(button)button.hidden=hidden;}}
  function save(){root.localStorage?.setItem(key,JSON.stringify(state));syncButton();}
  if(inventoryButton)inventoryButton.addEventListener('click',showKeys);
  read();syncButton();
  function plateSVG(id){
    const grid=plates[id==='desk'?0:1],name=id==='desk'?'認証キーⅠ':'認証キーⅡ',p=positions[id],offset=registration[id];
    const star=Array.from({length:10},(_,i)=>{const angle=-Math.PI/2+i*Math.PI/5,r=i%2?4:9;return (130+offset.x+Math.cos(angle)*r)+','+(25+offset.y+Math.sin(angle)*r);}).join(' ');
    let holes='<polygon data-registration-star="'+id+'" points="'+star+'" fill="#000"/>';
    grid.forEach((row,y)=>row.forEach((hole,x)=>{if(hole)holes+='<rect x="'+(20+x*20+offset.x)+'" y="'+(50+y*20+offset.y)+'" width="18" height="18" fill="#000"/>';}));
    return '<g data-auth-plate="'+id+'" transform="translate('+p.x+' '+p.y+')" tabindex="0" role="img" aria-label="'+name+'"><defs><mask id="authMask-'+id+'" maskUnits="userSpaceOnUse" x="0" y="0" width="260" height="820"><rect x="4" y="4" width="252" height="812" rx="8" fill="#fff"/>'+holes+'</mask></defs><rect x="4" y="4" width="252" height="812" rx="8" fill="#172e37" mask="url(#authMask-'+id+')"/><rect x="4" y="4" width="252" height="812" rx="8" fill="none" stroke="#8ea69b" stroke-width="2"/><text x="130" y="809" text-anchor="middle" font-size="8" fill="#c3d6c4">'+name+'</text></g>';
  }
  function show(){feedback.textContent='';drag=null;if(!dialog.open)dialog.showModal();}
  function showKeys(){
    read();syncButton();if(state.unlocked)return;
    read();syncButton();if(!state.keys.length)return;title.textContent='';
    const ids=['desk','device'].filter(id=>state.keys.includes(id));
    positions={};ids.forEach((id,i)=>positions[id]={x:ids.length===1?270:70+i*370,y:40});
    body.innerHTML='<svg id="authWorkspace" viewBox="0 0 800 940" aria-label="入手した認証キー"><defs><radialGradient id="authBacklight"><stop offset="0" stop-color="#e1f5cf"/><stop offset="1" stop-color="#91b4a5"/></radialGradient></defs><rect width="800" height="940" rx="12" fill="url(#authBacklight)"/>'+ids.map(plateSVG).join('')+'</svg>';
    show();
  }
  function workspacePoint(event){
    const stage=document.getElementById('authWorkspace');if(!stage)return null;
    const rect=stage.getBoundingClientRect(),scale=Math.min(rect.width/800,rect.height/940);
    if(!scale)return null;
    return {x:(event.clientX-rect.left-(rect.width-800*scale)/2)/scale,y:(event.clientY-rect.top-(rect.height-940*scale)/2)/scale};
  }
  function movePlate(node,id,x,y){
    const p=positions[id];p.x=Math.max(0,Math.min(540,x));p.y=Math.max(0,Math.min(120,y));node.setAttribute('transform','translate('+p.x+' '+p.y+')');
  }
  body.addEventListener('pointerdown',event=>{
    if(event.isPrimary===false||(event.pointerType==='mouse'&&event.button!==0))return;
    const node=event.target.closest('[data-auth-plate]'),point=workspacePoint(event);if(!node||!point)return;
    const id=node.dataset.authPlate,p=positions[id];if(!p)return;
    event.preventDefault();node.parentNode.appendChild(node);body.setPointerCapture(event.pointerId);
    drag={node,id,pointer:event.pointerId,dx:point.x-p.x,dy:point.y-p.y};
  });
  body.addEventListener('pointermove',event=>{
    if(!drag||drag.pointer!==event.pointerId)return;const p=workspacePoint(event);if(p)movePlate(drag.node,drag.id,p.x-drag.dx,p.y-drag.dy);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])body.addEventListener(type,event=>{if(drag?.pointer===event.pointerId)drag=null;});
  body.addEventListener('keydown',event=>{
    const node=event.target.closest('[data-auth-plate]');if(!node||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();const id=node.dataset.authPlate,p=positions[id],step=event.shiftKey?1:10;
    movePlate(node,id,p.x+(event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0),p.y+(event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0));
  });
  function authenticate(value){
    read();
    if(!/^[0-9]{4}$/.test(value))return {ok:false,message:'4桁の数字を入力してください。'};
    if(state.keys.length<2)return {ok:false,message:'認証キーがもう1枚必要だ。'};
    if(value!==code)return {ok:false,message:'認証番号が一致しない。'};
    state.unlocked=true;save();return {ok:true,message:'認証が解除された。'};
  }
  document.getElementById('authClose').addEventListener('click',()=>dialog.close());
  root.SanctuaryAuth={
    get visible(){return dialog.open;},get unlocked(){read();return state.unlocked;},has(id){read();return state.keys.includes(id);},
    collect(id){if(!['desk','device'].includes(id))return false;read();if(state.keys.includes(id))return false;state.keys.push(id);save();return true;},
    showKeys,authenticate,close(){drag=null;if(dialog.open)dialog.close();},
    reset(){state={keys:[],unlocked:false};save();this.close();},
    // The second key is ready for its later room placement; no temporary pickup is exposed.
    get patterns(){return {a:plates[0].map(r=>[...r]),b:plates[1].map(r=>[...r]),combined:result.map(r=>[...r])};}
  };
})(globalThis);
