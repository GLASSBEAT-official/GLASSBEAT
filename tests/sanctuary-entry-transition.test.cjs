const test=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');
function setup(reduced=false){
 let now=0,id=0;const timers=new Map(),frames=new Map(),events=[];
 const classes=()=>{const set=new Set();return{add:x=>set.add(x),remove:x=>set.delete(x),contains:x=>set.has(x)}};
 const veil={classList:classes()},body={classList:classes()};
 const c={document:{getElementById:()=>veil,body},window:{matchMedia:()=>({matches:reduced}),addEventListener(){}},performance:{now:()=>now},SanctuaryAudio:{enterDoor:()=>events.push('sound')},setTimeout(fn,delay){timers.set(++id,{fn,at:now+delay});return id},clearTimeout:id=>timers.delete(id),requestAnimationFrame(fn){frames.set(++id,fn);return id},cancelAnimationFrame:id=>frames.delete(id)};
 vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-entry-transition.js'),'utf8'),c);
 return{api:c.SanctuaryEntryTransition,veil,body,events,frames,timers,advance(target){
  while(true){const entry=[...timers].filter(([,t])=>t.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];if(!entry)break;now=entry[1].at;timers.delete(entry[0]);entry[1].fn();}
  now=target;for(const [id,fn]of [...frames]){frames.delete(id);fn(now);}
 }};
}
test('every entry turns first, then advances and darkens before changing scenes',()=>{
 const t=setup(),turns=[],moves=[],arrivals=[];
 assert(t.api.run({turn:p=>turns.push(p),move:p=>moves.push(p),onArrive:()=>arrivals.push('done')}));
 assert.equal(t.api.run({}),false);assert.equal(moves.length,0);t.advance(380);assert.equal(turns.at(-1),1);
 t.advance(400);assert(t.veil.classList.contains('covered'));assert.equal(moves.at(-1),0);assert.equal(arrivals.length,0);
 t.advance(900);assert(moves.at(-1)>0&&moves.at(-1)<1);
 t.advance(1500);assert.equal(moves.at(-1),1);assert.deepEqual(arrivals,['done']);assert(!t.api.active);assert(!t.veil.classList.contains('covered'));
 assert.equal(t.events.filter(x=>x==='sound').length,1);
});
test('reset cancels a move and cannot invoke its old destination',()=>{
 const t=setup();let arrived=false;t.api.run({move(){},onArrive(){arrived=true}});t.advance(400);t.api.cancel();t.advance(2000);
 assert(!arrived);assert.equal(t.frames.size,0);assert.equal(t.timers.size,0);assert(!t.api.active);
});
test('reduced motion retains the same destination and a short dark transition',()=>{
 const t=setup(true),moves=[];let arrived=false;t.api.run({move:p=>moves.push(p),onArrive(){arrived=true},sound:false});
 assert.deepEqual(moves,[1]);assert(t.veil.classList.contains('covered'));t.advance(250);assert(arrived);assert.equal(t.events.length,0);
});
