(function(root){
  let locked=false,blockedUntil=0;
  const keys=new Set(),pointers=new Set();
  const now=()=>root.performance.now();
  const blocked=()=>locked||now()<blockedUntil;
  const discard=event=>{event.preventDefault();event.stopImmediatePropagation();};
  root.document.addEventListener('keydown',event=>{
    if(!['Enter','Space'].includes(event.code))return;
    if(blocked()||keys.has(event.code)){keys.add(event.code);discard(event);return;}
    if(event.repeat&&root.document.body.classList.contains('readingMode'))discard(event);
  },true);
  root.document.addEventListener('keyup',event=>{
    if(keys.delete(event.code)){blockedUntil=Math.max(blockedUntil,now()+180);discard(event);}
  },true);
  root.document.addEventListener('pointerdown',event=>{
    if(blocked()){pointers.add(event.pointerId);discard(event);}
  },true);
  for(const type of ['pointerup','pointercancel'])root.document.addEventListener(type,event=>{
    if(pointers.delete(event.pointerId)){blockedUntil=Math.max(blockedUntil,now()+180);discard(event);}
  },true);
  root.document.addEventListener('click',event=>{
    if(blocked()||(event.timeStamp>0&&event.timeStamp<blockedUntil))discard(event);
  },true);
  root.StoryInputGuard={begin(){locked=true;},end(){locked=false;blockedUntil=now()+180;}};
})(globalThis);
