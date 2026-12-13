const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(store=new Map(),depth=true){
 const nodes={},frames=new Map(),events={},spoken=[],audio=[];let next=null,id=0,now=0;
 const ctx=new Proxy({measureText(text){return{width:text.length*64};},createRadialGradient(){return{addColorStop(){}}},moveTo(x,y){assert(Number.isFinite(x)&&Number.isFinite(y));},lineTo(x,y){assert(Number.isFinite(x)&&Number.isFinite(y));},transform(...values){assert(values.every(Number.isFinite));},arc(x,y,r){assert(Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(r)&&r>=0);}},{get(o,k){return o[k]||(()=>{});},set(o,k,v){o[k]=v;return true;}});
 for(const name of ['glassLabView','glassLabScene','glassLabGuide','glassLabHint','glassLabLeaveModel','glassLabDialogueLeaveModel','roomDialogue'])nodes[name]={clientWidth:1280,clientHeight:720,innerHTML:'',addEventListener(k,f){this[k]=f;},getContext(){return ctx;},getBoundingClientRect(){return{left:0,top:0,width:1280,height:720};},setPointerCapture(){}};
 class Audio{constructor(src){this.src=src;audio.push(this);}play(){this.played=(this.played||0)+1;return Promise.resolve();}pause(){this.paused=true;}}
 const say=(who,lines)=>{spoken.push({who,text:lines[0]});return new Promise(resolve=>next=resolve);};
 const c={console,Audio,audioEvents:[],SanctuaryAudio:{setBgmDucked(active,gain=1){(c.gains??=[]).push(active?gain:1);},suspend(){c.audioEvents.push('suspend');},resume(){c.audioEvents.push('resume');}},SanctuaryGlassRenderer:{create(){return{upload(faces){c.labMesh=faces;assert(faces.length>500);assert(faces.every(f=>f.points.every(p=>p.every(Number.isFinite))));},begin(camera){assert(Object.values(camera).every(Number.isFinite));},polygon(){},line(){},text(){},ball(){}};}},document:{getElementById:id=>nodes[id]},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},addEventListener(k,f){events[k]=f;},performance:{now:()=>now},requestAnimationFrame(f){frames.set(++id,f);return id;},cancelAnimationFrame(id){frames.delete(id);},showView(name){assert.equal(name,'glassLab');},SanctuaryRoomDialogue:{say,saySystem:say,close(){const r=next;next=null;r?.(false);}},SanctuaryAuth:{visible:false},SanctuaryEntryTransition:{run(o){o.turn?.(1);o.move?.(1);o.onArrive();}},SanctuarySecurity:{open(o){c.returned=o.from;}}};
 if(!depth)c.SanctuaryGlassRenderer=undefined;vm.createContext(c);const source=fs.readFileSync('scripts/sanctuary/sanctuary-glass-lab.js','utf8').replace('  root.SanctuaryGlassLab=', '  root.harness={tap,project,recordPages,get fermataWave(){return fermataWave;},get recordText(){return recordText;},runRecord,exit,get busy(){return busy},get phase(){return phase},get clock(){return clock},get pending(){return waiters.size},fallbackOrder(){const out=[];ordered(fallbackTree,out);return out;},setYaw(yaw){camera.yaw=yaw},draw};root.SanctuaryGlassLab=');vm.runInContext(source,c);
 const flush=async()=>{for(let i=0;i<10;i++)await Promise.resolve();};
 return{c,nodes,frames,spoken,audio,store,async step(){now+=50;for(const [id,f]of [...frames]){frames.delete(id);f(now);}await flush();},async next(){const r=next;next=null;r?.(true);await flush();},async finish(){for(let i=0;i<1600&&c.harness.busy;i++){if(next)await this.next();else await this.step();}assert(!c.harness.busy,'sequence must finish');}};
}

test('three records use the existing dialogue, automatically break glass and save stage progress',async()=>{
 const t=setup();t.c.SanctuaryGlassLab.open();assert(t.spoken[0].text.includes('研究室'));await t.finish();assert.equal(t.c.SanctuaryGlassLab.stage,0);assert(t.nodes.glassLabGuide.innerHTML.includes('aria-disabled="false"'));
 t.c.harness.runRecord();await t.finish();assert.equal(t.c.SanctuaryGlassLab.stage,1);assert(t.spoken.some(s=>s.text.includes('演奏が乱れないように')));
 t.c.harness.runRecord();await t.finish();assert.equal(t.c.SanctuaryGlassLab.stage,2);assert.equal(t.audio.length,0);assert(t.spoken.some(s=>s.text.includes('影響が出る場合')));
 t.c.harness.runRecord();await t.finish();assert.equal(t.c.SanctuaryGlassLab.stage,3);assert.equal(t.audio.length,0);assert.deepEqual(t.c.audioEvents,['suspend','resume']);assert(t.spoken.some(s=>s.text.includes('世界の時間が、止まる')));assert(t.spoken.some(s=>s.text.includes('カノン')));assert(t.spoken.some(s=>s.text.includes('世界の演奏を再開させるためのもの')));assert.equal(JSON.parse(t.store.get('glassbeatSanctuaryGlassLabV1')).complete,true);assert(!t.spoken.some(s=>/神にな|数十名|意図的にフェルマータ/.test(s.text)));
 t.c.harness.exit();assert.equal(t.c.returned,'research');assert.equal(t.frames.size,0);
});

test('closing a partial record cancels animation and resumes the last completed stage',async()=>{
 const store=new Map([['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true,stage:1,complete:false})]]),t=setup(store);t.c.SanctuaryGlassLab.open();assert.equal(t.spoken.length,0);const pending=t.c.harness.runRecord();await t.step();t.c.SanctuaryGlassLab.stop();await pending;assert.equal(t.frames.size,0);assert.equal(JSON.parse(store.get('glassbeatSanctuaryGlassLabV1')).stage,1);
 t.c.SanctuaryGlassLab.open();t.c.harness.runRecord();await t.finish();assert.equal(t.c.SanctuaryGlassLab.stage,2);assert(!t.spoken.some(s=>s.text.includes('ただ人を苦しめる')));t.c.SanctuaryGlassLab.stop();
});

test('inventory pauses the record clock and looking around remains finite at all angles',async()=>{
 const t=setup(new Map([['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true,stage:0})]]));t.c.SanctuaryGlassLab.open();for(let i=0;i<20;i++){t.c.harness.setYaw(i*Math.PI/10);t.c.harness.draw();}
 const pending=t.c.harness.runRecord();await t.step();t.c.SanctuaryAuth.visible=true;const before=t.c.harness.clock;for(let i=0;i<20;i++)await t.step();assert.equal(t.c.harness.clock,before);t.c.SanctuaryAuth.visible=false;t.c.SanctuaryGlassLab.stop();await pending;
});

test('software fallback orders intersecting surfaces by their planes through a complete turn',()=>{
 const t=setup(new Map([['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true})]]),false);t.c.SanctuaryGlassLab.open();
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((v,n,i)=>v+n*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]);
 for(let i=0;i<24;i++){const yaw=i*Math.PI/12;t.c.harness.setYaw(yaw);t.c.harness.draw();const eye=t.c.SanctuaryGlassLab.camera,origin=[eye.x,eye.y,eye.z],ray=[Math.sin(yaw),0,-Math.cos(yaw)],hits=[];
 for(const face of t.c.harness.fallbackOrder())for(let j=1;j<face.points.length-1;j++){const [a,b,c]=[face.points[0],face.points[j],face.points[j+1]],u=sub(b,a),v=sub(c,a),h=cross(ray,v),det=dot(u,h);if(Math.abs(det)<1e-8)continue;const inv=1/det,s=sub(origin,a),baryU=dot(s,h)*inv;if(baryU<-.00001||baryU>1.00001)continue;const q=cross(s,u),baryV=dot(ray,q)*inv;if(baryV<-.00001||baryU+baryV>1.00001)continue;const distance=dot(v,q)*inv;if(distance>=12)hits.push(distance);}
 assert(hits.length>0);assert(Math.abs(hits.at(-1)-Math.min(...hits))<.1,'nearest opaque surface must be painted last');
 }t.c.SanctuaryGlassLab.stop();
});

test('BGM stops at the appearance of fermata and is restored if the record is interrupted',async()=>{
 const t=setup(new Map([['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true,stage:2})]]));t.c.SanctuaryGlassLab.open();const pending=t.c.harness.runRecord();for(let i=0;i<800&&t.c.harness.phase!=='frozen';i++){assert.equal(t.c.audioEvents.length,0);await t.step();}assert.equal(t.c.harness.phase,'frozen');assert(t.c.gains.length>100);assert.equal(t.c.gains[0],1);assert.equal(t.c.gains.at(-1),0);for(let i=1;i<t.c.gains.length;i++)assert(t.c.gains[i]<=t.c.gains[i-1]);assert.equal(t.c.harness.fermataWave,0);for(let i=0;i<45;i++)await t.step();assert(t.c.harness.fermataWave>.4&&t.c.harness.fermataWave<.6);for(let i=0;i<45;i++)await t.step();assert.equal(t.c.harness.fermataWave,1);assert.deepEqual(t.c.audioEvents,['suspend']);assert.equal(t.audio.length,0);t.c.SanctuaryGlassLab.stop();await pending;assert.deepEqual(t.c.audioEvents,['suspend','resume']);
});

test('reset before model cancels playback and preserves progress outside this laboratory',async()=>{
 const store=new Map([['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true,stage:2,complete:false})],['glassbeatSanctuaryAuthV1','keep-keys'],['glassbeatSanctuarySecurityV1','keep-inspection']]),t=setup(store);
 assert.equal(t.c.SanctuaryGlassLab.resetBeforeModel(),false);t.c.SanctuaryGlassLab.open();const pending=t.c.harness.runRecord();for(let i=0;i<800&&t.c.harness.phase!=='frozen';i++)await t.step();assert.equal(t.c.harness.phase,'frozen');assert(t.c.SanctuaryGlassLab.resetBeforeModel());await pending;assert.equal(t.c.SanctuaryGlassLab.stage,0);assert.equal(t.c.harness.phase,'idle');assert.equal(t.c.SanctuaryGlassLab.camera.z,260);assert(!t.c.harness.busy);assert.equal(t.frames.size,1);assert.equal(store.get('glassbeatSanctuaryAuthV1'),'keep-keys');assert.equal(store.get('glassbeatSanctuarySecurityV1'),'keep-inspection');assert.deepEqual(t.c.audioEvents,['suspend','resume']);t.c.SanctuaryGlassLab.stop();
});

test('projection pages preserve the entire supplied text and mark only fermata red',()=>{
 const t=setup(),pages=t.c.harness.recordPages;const flatten=line=>Array.isArray(line)?line.map(part=>part.text).join(''):line;
 const actual=Object.values(pages).flatMap(lines=>Array.from(lines,flatten)).join('');
 const expected='この世界は、ひとつの楽曲である。すべての生命はそれぞれ固有の音を持ち、それらが重なり合うことで、世界の演奏は成り立っている。しかし、人が抱える心の弱さは、ときにその演奏に乱れをもたらす。ガラス化とは、乱れの原因となる弱さを封じ込め、演奏の均衡を維持するための、世界の防御反応である。砕く歌によってガラス化を解除すると、封じ込められていた弱さは再び世界へと放出される。通常、その影響は世界の演奏を妨げるほど大きなものではない。しかし、世界に放出された弱さが、世界の許容できる限界を超えたとき。世界の演奏は均衡を失い、次の音へと進むことができなくなる。あらゆる生命の音が永遠に引き延ばされ、世界の時間そのものが停止する。私たちはこれを、「フェルマータ」と呼ぶ。';assert.equal(actual,expected);assert.equal(pages.fermata[0][1].color,'#ff616d');
});

test('fermata dialogue uses the new full conversation regardless of NOESIS revisit',async()=>{
 for(const visited of [false,true]){const store=new Map([['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true,stage:2})]]);if(visited)store.set('glassbeatSanctuaryNoesisRevisitedV1','visited');const t=setup(store);t.c.SanctuaryGlassLab.open();t.c.harness.runRecord();await t.finish();assert.equal(t.spoken.length,26);assert(t.spoken[0].text.includes('世界の時間が、止まる'));assert(t.spoken[8].text.includes('世界は少しずつ'));assert.equal(t.spoken[10].who,2);assert(t.spoken[13].text.includes('はじまりの歌'));assert(t.spoken.at(-1).text.includes('もう少し奥まで調べよう'));assert(!t.spoken.some(line=>line.text.includes('昨日あの楽譜を手に入れた部屋')));t.c.SanctuaryGlassLab.stop();}
});

test('the physical right-wall opening enters the guardian passage only after finishing the model',()=>{
 for(const complete of [false,true]){const t=setup(new Map([['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true,stage:complete?3:0,complete})]]));let entered=0;t.c.SanctuaryGuardian={open(){entered++}};t.c.SanctuaryGlassLab.open();t.c.harness.setYaw(Math.PI/2);const p=t.c.harness.project([679,150,140]);t.c.harness.tap({clientX:p[0],clientY:p[1]});assert.equal(entered,complete?1:0);if(!complete)assert(t.spoken.at(-1).text.includes('まずは、この模型をすべて調べよう。'));t.c.SanctuaryGlassLab.stop();}
});

test('leave model cancels playback, restores BGM and preserves the completed record stage',async()=>{
 const t=setup(new Map([['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true,stage:2})]]));t.c.SanctuaryGlassLab.open();const pending=t.c.harness.runRecord();for(let i=0;i<800&&t.c.harness.phase!=='frozen';i++)await t.step();assert.equal(t.c.harness.phase,'frozen');
 t.nodes.glassLabDialogueLeaveModel.click({stopPropagation(){}});await pending;assert(t.c.SanctuaryGlassLab.active);assert.equal(t.c.SanctuaryGlassLab.stage,2);assert.equal(t.c.harness.phase,'idle');assert(!t.c.harness.busy);assert.equal(t.c.SanctuaryGlassLab.camera.z,260);assert.equal(t.c.harness.pending,0);assert.deepEqual(t.c.audioEvents,['suspend','resume']);assert.equal(t.c.gains.at(-1),1);t.c.SanctuaryGlassLab.stop();
});

test('leave model has no effect while character dialogue is open',async()=>{const t=setup(new Map([['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true,stage:0})]]));t.c.SanctuaryGlassLab.open();const pending=t.c.harness.runRecord();t.nodes.roomDialogue.open=true;t.nodes.glassLabDialogueLeaveModel.click({stopPropagation(){}});assert(t.c.harness.busy);assert(t.c.SanctuaryGlassLab.active);assert.equal(t.c.harness.pending,1);t.nodes.roomDialogue.open=false;t.nodes.glassLabLeaveModel.click({stopPropagation(){}});await pending;assert(!t.c.harness.busy);t.c.SanctuaryGlassLab.stop();});

test('returning from the archive after five records plays the new conversation once',async()=>{
 const store=new Map([['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true,stage:3,complete:true})],['glassbeatSanctuarySecretRecordsV1',JSON.stringify({read:5})]]),t=setup(store);t.c.SanctuaryGlassLab.open({from:'guardian'});assert(t.c.harness.busy);await t.finish();assert.equal(t.spoken.length,5);assert(t.spoken[0].text.includes('カイのところ'));assert.equal(t.spoken[3].who,2);assert(JSON.parse(store.get('glassbeatSanctuarySecretRecordsV1')).returnDialogue);t.c.SanctuaryGlassLab.stop();t.c.SanctuaryGlassLab.open({from:'guardian'});assert.equal(t.spoken.length,5);t.c.SanctuaryGlassLab.stop();
});
test('incomplete archive does not trigger return dialogue and interruption remains replayable',async()=>{
 const store=new Map([['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true,stage:3,complete:true})],['glassbeatSanctuarySecretRecordsV1',JSON.stringify({read:4})]]),t=setup(store);t.c.SanctuaryGlassLab.open({from:'guardian'});assert.equal(t.spoken.length,0);t.c.SanctuaryGlassLab.stop();store.set('glassbeatSanctuarySecretRecordsV1',JSON.stringify({read:5}));t.c.SanctuaryGlassLab.open({from:'guardian'});t.c.SanctuaryGlassLab.stop();await t.step();assert(!JSON.parse(store.get('glassbeatSanctuarySecretRecordsV1')).returnDialogue);t.c.SanctuaryGlassLab.open({from:'guardian'});await t.finish();assert.equal(t.spoken.length,6);t.c.SanctuaryGlassLab.stop();
});

test('return from the side passage turns toward the actual security doorway by the shortest angle',()=>{
 for(const yaw of [-Math.PI/2,Math.PI*4-.2,-Math.PI*4+.2]){
  const t=setup(new Map([['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true,stage:3,complete:true})]]));t.c.SanctuaryGlassLab.open({from:'guardian'});t.c.harness.setYaw(yaw);const start=t.c.SanctuaryGlassLab.camera,turns=[],moves=[];
  t.c.SanctuaryEntryTransition.run=o=>{for(const n of [0,.25,.5,.75,1]){o.turn(n);turns.push(t.c.SanctuaryGlassLab.camera);}for(const n of [0,.25,.5,.75,1]){o.move(n);moves.push(t.c.SanctuaryGlassLab.camera);}o.onArrive();};
  t.c.harness.exit();assert(Math.abs(turns.at(-1).yaw-start.yaw)<=Math.PI);const target=Math.atan2(-start.x,start.z-470);assert(Math.abs(Math.sin(turns.at(-1).yaw-target))<1e-8);assert(Math.cos(turns.at(-1).yaw-target)>.9999);assert.equal(moves.at(-1).x,0);assert.equal(moves.at(-1).z,470);assert.equal(moves.at(-1).pitch,0);assert.equal(t.c.returned,'research');assert.equal(t.frames.size,0);
 }
});

test('security entrance tunnel starts beyond the wall thickness without overlapping floor or ceiling',()=>{const t=setup(new Map([['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true})]]));t.c.SanctuaryGlassLab.open();const sides=t.c.labMesh.filter(f=>f.color==='#283736');assert.equal(sides.length,2);for(const f of sides)assert.equal(Math.min(...f.points.map(p=>p[2])),480);const floor=t.c.labMesh.find(f=>f.color==='#2d3935'),ceiling=t.c.labMesh.find(f=>f.color==='#172629');assert.equal(Math.min(...floor.points.map(p=>p[2])),460);assert.equal(Math.min(...ceiling.points.map(p=>p[2])),480);t.c.SanctuaryGlassLab.stop();});

test('completed archive disables the observation model and its diamond without resetting model progress',async()=>{const t=setup(new Map([['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true,stage:3,complete:true})],['glassbeatSanctuarySecretRecordsV1',JSON.stringify({read:5,returnDialogue:true})]]));t.c.SanctuaryGlassLab.open({from:'guardian'});t.c.harness.draw();assert.equal(t.nodes.glassLabGuide.innerHTML,'');assert(!t.nodes.glassLabHint.textContent.includes('再生'));await t.c.harness.runRecord();assert(!t.c.harness.busy);assert.equal(t.c.harness.pending,0);assert.equal(t.c.SanctuaryGlassLab.stage,3);assert.equal(t.spoken.length,0);t.c.harness.exit();assert.equal(t.c.returned,'research');});

test('after exploration the full model can replay without character dialogue or progress changes',async()=>{const store=new Map([['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true,stage:3,complete:true})],['glassbeatSanctuarySecretRecordsV1',JSON.stringify({read:5,returnDialogue:true})]]),t=setup(store);t.c.SanctuaryBetrayalEnding={complete:true};const saved=store.get('glassbeatSanctuaryGlassLabV1');t.c.SanctuaryGlassLab.open();assert(t.nodes.glassLabGuide.innerHTML.includes('passage-invitation'));const pending=t.c.harness.runRecord();await t.finish();await pending;assert.equal(t.spoken.length,0);assert(t.c.audioEvents.includes('suspend'));assert.equal(store.get('glassbeatSanctuaryGlassLabV1'),saved);t.c.SanctuaryGlassLab.stop();});
