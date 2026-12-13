const test=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');
function setup({charts=[{difficulty:'BASIC'},{difficulty:'EXPERT'},{difficulty:'FRACTURE'}],ok=true}={}){
 const nodes={},store=new Map(),timers=new Map(),frames=new Map(),events=[];let now=0,id=0,fetches=0;
 for(const name of ['midbossView','midbossLaunchError']){const classes=new Set();nodes[name]={hidden:false,textContent:'',classList:{add(...xs){xs.forEach(x=>classes.add(x))},remove(...xs){xs.forEach(x=>classes.delete(x))},contains:x=>classes.has(x)}};}
 const c={document:{getElementById:id=>nodes[id]},window:{matchMedia:()=>({matches:false}),addEventListener(){}},performance:{now:()=>now},fetch:async()=>{fetches++;return{ok,json:async()=>({charts})}},localStorage:{getItem:()=>JSON.stringify({userOffsets:{song52:-12}})},sessionStorage:{setItem:(k,v)=>store.set(k,v)},location:{href:''},console,SanctuaryMidbossRoom:{setApproach(){},beginLaunch(){events.push('begin')},launchProgress:p=>events.push(p),cancelLaunch(){events.push('cancel')}},SanctuaryAudio:{beginSongTransition:()=>events.push('sound'),cancelSongTransition(){}},setTimeout(fn,delay){timers.set(++id,{fn,at:now+delay});return id},clearTimeout:id=>timers.delete(id),requestAnimationFrame(fn){frames.set(++id,fn);return id},cancelAnimationFrame:id=>frames.delete(id)};
 vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-midboss-launch.js'),'utf8'),c);
 return{api:c.SanctuaryMidbossLaunch,c,nodes,store,events,get fetches(){return fetches},async flush(){for(let i=0;i<8;i++)await Promise.resolve()},advance(target){while(true){const next=[...timers].filter(([,t])=>t.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;now=next[1].at;timers.delete(next[0]);next[1].fn();}now=target;for(const [id,fn]of [...frames]){frames.delete(id);fn(now)}}};
}
test('the launch goes directly to song52 as soon as the room is dark',async()=>{
 const t=setup(),done=t.api.launch({difficulty:'fracture'});await t.flush();assert(t.nodes.midbossView.classList.contains('midboss-launching'));
 t.advance(2309);assert.equal(t.c.location.href,'');t.advance(2310);assert((await done).navigating);
 const url=new URL(t.c.location.href,'http://localhost/');assert.equal(url.searchParams.get('song'),'song52');assert.equal(url.searchParams.get('difficulty'),'2');assert.equal(url.searchParams.get('userOffset'),'-12');assert.equal(url.searchParams.get('room'),'noesis');
 assert.equal(JSON.parse(t.store.get('glassbeatSanctuaryMidbossReturnV1')).completed,false);assert(t.events.includes('sound'));
});
test('a missing FRACTURE falls back to EXPERT and repeated launch requests do not duplicate navigation',async()=>{
 const t=setup({charts:[{difficulty:'BASIC'},{difficulty:'EXPERT'}]}),done=t.api.launch({difficulty:'fracture'});
 assert((await t.api.launch()).busy);await t.flush();t.advance(3000);await done;assert.equal(t.fetches,1);assert(t.c.location.href.includes('difficulty=1'));
});
test('reset during the light sequence cancels navigation and restores the room',async()=>{
 const t=setup(),done=t.api.launch({difficulty:'expert'});await t.flush();t.advance(1500);t.api.cancel();t.advance(6000);
 assert((await done).cancelled);assert.equal(t.c.location.href,'');assert(!t.nodes.midbossView.classList.contains('midboss-launching'));assert(t.events.includes('cancel'));assert.equal(t.store.size,0);
});
test('metadata failures leave a visible retry error and never start the effect',async()=>{
 const t=setup({ok:false});await assert.rejects(t.api.launch());assert(!t.api.active);assert.equal(t.nodes.midbossLaunchError.hidden,false);assert.equal(t.c.location.href,'');
});

test('the transition no longer contains a jacket or an intermediate music title',()=>{
 const html=fs.readFileSync(require.resolve('../sanctuary.html'),'utf8');
 assert(!html.includes('midbossLaunchJacket'));
 const ui=html.slice(html.indexOf('<div id="midbossMusic"'),html.indexOf('<div class="midboss-launch-shade"'));
 assert(!ui.includes('Noesis'));assert(ui.includes('挑戦する'));
});

test('Noesis rise finishes before the launch and start sound',async()=>{
 const t=setup();let finish;
 t.c.SanctuaryAudio.playNoesisUp=()=>{t.events.push('up');return new Promise(resolve=>finish=resolve)};
 const done=t.api.launch();await t.flush();t.advance(4000);
 assert(t.events.includes('up'));assert(!t.events.includes('begin'));assert(!t.events.includes('sound'));assert.equal(t.c.location.href,'');
 finish();await t.flush();assert(t.events.includes('begin'));t.advance(5050);assert(t.events.includes('sound'));t.advance(6310);assert((await done).navigating);
});

test('cancelling during Noesis rise prevents the launch after it ends',async()=>{
 const t=setup();let finish;t.c.SanctuaryAudio.playNoesisUp=()=>new Promise(resolve=>finish=resolve);
 const done=t.api.launch();await t.flush();t.api.cancel();finish();await t.flush();t.advance(6000);
 assert((await done).cancelled);assert(!t.events.includes('begin'));assert(!t.events.includes('sound'));assert.equal(t.c.location.href,'');
});
