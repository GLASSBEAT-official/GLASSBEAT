const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(state={}){
 const store=new Map([['glassbeatSanctuaryGuardianV1',JSON.stringify(state)],['glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true,stage:3,complete:true})]]),session=new Map(),frames=new Map(),spoken=[],events={},nodes={};let id=0,now=0,next=null;
 const ctx=new Proxy({createRadialGradient(){return{addColorStop(){}}}},{get(o,k){return o[k]||(()=>{})},set(o,k,v){o[k]=v;return true;}});
 for(const name of ['guardianView','guardianScene','guardianGuide','guardianHint','secretRecordsDocument','secretRecordsTitle','secretRecordsBody','secretRecordsNext','secretRecordsClose','secretRecordsId','secretRecordsViewer','secretRecordsList'])nodes[name]={id:name,clientWidth:1280,clientHeight:720,innerHTML:'',addEventListener(k,f){this[k]=f;},getContext(){return ctx;},getBoundingClientRect(){return{left:0,top:0,width:1280,height:720};},setPointerCapture(){}};
 nodes.secretRecordsDocument.showModal=function(){this.open=true;};nodes.secretRecordsDocument.close=function(){this.open=false;};
 const finite=faces=>{assert(faces.length>100);assert(faces.every(f=>f.points.length>=3&&f.points.every(p=>p.length===3&&p.every(Number.isFinite))));};
 const playedSounds=[];class Audio{constructor(src){this.src=src;}play(){playedSounds.push(this.src);return Promise.resolve();}pause(){}}
 const say=(who,lines)=>{spoken.push({who,text:lines[0]});return new Promise(r=>next=r);};
 const c={console,Audio,URLSearchParams,Date,location:{search:'',href:''},document:{getElementById:id=>nodes[id],addEventListener(k,f){events[k]=f;}},addEventListener(k,f){events[k]=f;},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},sessionStorage:{getItem:k=>session.get(k)||null,setItem:(k,v)=>session.set(k,v),removeItem:k=>session.delete(k)},fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync('songs/song57/info.json','utf8'))}),performance:{now:()=>now},requestAnimationFrame(f){frames.set(++id,f);return id;},cancelAnimationFrame(id){frames.delete(id);},showView(name){assert.equal(name,'guardian');},SanctuaryGlassRenderer:{create(){return{upload(faces){finite(faces);c.roomMesh=faces;},solid(faces){finite(faces);c.robotMesh=faces;},begin(eye){assert(Object.values(eye).every(Number.isFinite));},ball(){},text(){}};}},SanctuaryRoomDialogue:{say,saySystem:say,close(){const r=next;next=null;r?.(false);}},SanctuaryAuth:{visible:false},SanctuaryAudio:{beginSongTransition(){c.faded=true;},cancelSongTransition(){},solvePuzzle(){c.solved=true;}},SanctuaryEntryTransition:{run(o){o.turn(1);o.move(1);o.onArrive();}},SanctuaryGlassLab:{stop(){},open(o){c.returned=o.from;c.labOptions=o;}}};
 vm.createContext(c);vm.runInContext(fs.readFileSync('secret-records.js','utf8'),c);vm.runInContext(fs.readFileSync('scripts/sanctuary/sanctuary-guardian-flow.js','utf8'),c);vm.runInContext(fs.readFileSync('scripts/sanctuary/sanctuary-guardian.js','utf8').replace('  root.SanctuaryGuardian=', '  root.harness={startEncounter,travel,inspectPapers,draw,get busy(){return busy},get veil(){return veil},get clock(){return clock},get scene(){return scene},get recordsRead(){return recordsRead},get recordSpots(){return recordSpots},get camera(){return {...camera}},get robot(){return {...robot}},get mesh(){return mesh},look(yaw,pitch){camera.yaw=yaw;camera.pitch=pitch;}};root.SanctuaryGuardian='),c);
 const flush=async()=>{for(let i=0;i<16;i++)await Promise.resolve();};
 return{c,store,session,spoken,frames,nodes,playedSounds,async step(){now+=50;for(const [id,f]of [...frames]){frames.delete(id);f(now);}await flush();},async next(){const r=next;next=null;r?.(true);await flush();},async finish(){for(let i=0;i<1200&&c.harness.busy&&!c.location.href;i++){if(next)await this.next();else await this.step();}assert(!c.harness.busy||c.location.href,'sequence must finish or navigate');}};
}

test('guardian approach fades completely before launching song57 and preserves the sanctuary difficulty',async()=>{
 const t=setup();t.store.set('glassbeatSanctuaryDifficultyV1','fracture');t.c.SanctuaryGuardian.open();const start=t.c.harness.robot;t.c.harness.startEncounter();await t.finish();assert(t.c.location.href.includes('song=song57&difficulty=1'));assert(!t.c.location.href.includes('autoStart=1'));assert.equal(t.c.harness.veil,1);assert(t.c.harness.robot.z<start.z);assert(t.c.faded);assert(t.spoken.some(s=>s.text.includes('管理盤には')));assert.equal(t.c.SanctuaryGuardianFlow.read().defeated,false);assert(t.session.has('glassbeatSanctuaryGuardianReturnV1'));t.c.SanctuaryGuardian.stop();assert.equal(t.frames.size,0);
});

test('failed or interrupted attempts cannot unlock the archive or navigate later',async()=>{
 const t=setup();t.c.SanctuaryGuardian.open();const pending=t.c.harness.startEncounter();await t.step();t.c.SanctuaryGuardian.stop();await pending;assert.equal(t.c.location.href,'');assert.equal(t.frames.size,0);assert.equal(t.c.SanctuaryGuardianFlow.read().defeated,false);assert.equal(t.session.size,0);
});

test('chart load failure leaves the scene usable and does not start a fade',async()=>{
 const t=setup();t.c.console={warn(){}};t.c.fetch=async()=>({ok:false});t.c.SanctuaryGuardian.open();t.c.harness.startEncounter();await t.finish();assert(t.spoken.at(-1).text.includes('読み込めませんでした'));assert.equal(t.c.location.href,'');assert.equal(t.c.faded,undefined);assert.equal(t.c.harness.busy,false);t.c.SanctuaryGuardian.stop();
});

test('victory is saved, opens the door inside the walls, and enables archive entry and return',async()=>{
 const t=setup();assert(t.c.SanctuaryGuardianFlow.complete({song:'song57',room:'guardian',sanctuary:true,life:1}));t.c.SanctuaryGuardian.open({returned:true});await t.finish();assert(t.c.SanctuaryGuardianFlow.read().victorySeen);assert(t.playedSounds.includes('sounds/secretopen.mp3'));assert(!t.c.solved);assert(!t.c.roomMesh.some(f=>f.color==='#536b5c'),'open door leaves must disappear inside the walls');t.c.harness.travel('archive');await t.finish();assert.equal(t.c.harness.scene,'archive');assert(t.c.SanctuaryGuardianFlow.read().archiveRead);t.c.harness.travel('hall');assert.equal(t.c.harness.scene,'hall');assert.equal(t.c.harness.camera.yaw,Math.PI);t.c.harness.travel('lab');assert.equal(t.c.returned,'guardian');assert.equal(t.frames.size,0);
});

test('all room and opaque robot faces remain finite through every look direction and pitch limit',()=>{
 const t=setup({defeated:true,victorySeen:true,archiveRead:true});for(const archive of [false,true]){t.c.SanctuaryGuardian.open({archive});for(let i=0;i<32;i++)for(const pitch of [-.5,0,.5]){t.c.harness.look(i*Math.PI/16,pitch);t.c.harness.draw();}}t.c.SanctuaryGuardian.stop();
});

test('only a surviving event performance records victory; ordinary song57 and failures do not',()=>{
 const t=setup();for(const data of [{song:'song57',room:'guardian',sanctuary:true,life:0},{song:'song57',room:'guardian',sanctuary:false,life:100},{song:'song52',room:'guardian',sanctuary:true,life:100},{song:'song57',room:'facility',sanctuary:true,life:100}])assert.equal(t.c.SanctuaryGuardianFlow.complete(data),false);assert.equal(t.c.SanctuaryGuardianFlow.read().defeated,false);
});

test('archive remains inaccessible before a victory and expired return markers are ignored',()=>{
 const t=setup();t.c.SanctuaryGuardian.open({archive:true});assert.equal(t.c.harness.scene,'hall');assert.equal(t.c.harness.busy,false);t.c.SanctuaryGuardian.stop();t.session.set('glassbeatSanctuaryGuardianReturnV1',JSON.stringify({song:'song57',at:Date.now()-21600001}));assert.equal(t.c.SanctuaryGuardianFlow.consumeReturn(),false);assert.equal(t.session.size,0);
});

test('archive entry requires all model records and gives Lyra the requested blocking line',async()=>{
 const t=setup({defeated:true,victorySeen:true});t.store.set('glassbeatSanctuaryGlassLabV1',JSON.stringify({intro:true,stage:1,complete:false}));t.c.SanctuaryGuardian.open();t.c.harness.travel('archive');assert.equal(t.spoken.at(-1).who,1);assert(t.spoken.at(-1).text.includes('まずは、この模型をすべて調べよう。'));await t.finish();assert.equal(t.c.harness.scene,'hall');t.c.SanctuaryGuardian.stop();
});

test('passage reset restores first-entry state while retaining the model and previous rooms',()=>{
 const t=setup({defeated:true,intro:true,victorySeen:true,archiveRead:true}),model=t.store.get('glassbeatSanctuaryGlassLabV1');t.session.set('glassbeatSanctuaryGuardianReturnV1','pending');t.c.SanctuaryGuardian.open();assert(t.c.SanctuaryGuardian.resetBeforeEntrance());assert.equal(t.c.labOptions.beforeGuardian,true);assert.equal(t.c.SanctuaryGuardianFlow.read().defeated,false);assert.equal(t.c.SanctuaryGuardianFlow.read().intro,false);assert.equal(t.store.get('glassbeatSanctuaryGlassLabV1'),model);assert.equal(t.session.size,0);assert.equal(t.frames.size,0);
});

test('the charge reaches full fade and hands off in approximately 1.1 seconds',async()=>{
 const t=setup();t.c.SanctuaryGuardian.open();t.c.harness.startEncounter();let chargeStart=null;for(let i=0;i<600&&!t.c.location.href;i++){await t.next();if(t.c.SanctuaryGuardian.phase==='charging'&&chargeStart===null)chargeStart=t.c.harness.clock;await t.step();}assert.notEqual(chargeStart,null);assert(t.c.location.href.includes('song57'));assert(t.c.harness.clock-chargeStart<=1150);assert(t.c.harness.clock-chargeStart>=1050);assert.equal(t.c.harness.veil,1);t.c.SanctuaryGuardian.stop();
});

test('entrance tunnel walls meet the jamb ends without coplanar overlap',()=>{
 for(const archive of [false,true]){const t=setup({defeated:true,victorySeen:true,archiveRead:true});t.c.SanctuaryGuardian.open({archive});const start=archive?425:445;
 for(const side of [-1,1]){const panels=t.c.harness.mesh.filter(f=>f.points.every(p=>Math.abs(p[0]-side*110)<.001)&&Math.max(...f.points.map(p=>p[1]))>=300&&Math.max(...f.points.map(p=>p[2]))>start+.01);assert.equal(panels.length,1);assert.equal(Math.min(...panels[0].points.map(p=>p[2])),start);}
 t.c.SanctuaryGuardian.stop();}
});

test('archive records unlock in desk, right far, right near, left near, left far order',async()=>{
 const t=setup({defeated:true,victorySeen:true,archiveRead:true});t.c.SanctuaryGuardian.open({archive:true});assert.deepEqual(Array.from(t.c.harness.recordSpots,p=>Math.sign(p[0])),[0,1,1,-1,-1]);
 for(let i=0;i<5;i++){
  const pending=t.c.harness.inspectPapers();assert.equal(t.nodes.secretRecordsTitle.textContent,t.c.secretRecords[i].title);assert(!t.nodes.secretRecordsBody.textContent.includes('//'));
  assert.equal(t.nodes.secretRecordsBody.textContent,String(t.c.secretRecords[i].body).trim().replace(/[ \t]*\/\/[ \t]*(?:\r?\n)?/g,'\n\n'));t.nodes.secretRecordsClose.click();await t.finish();await pending;assert.equal(t.c.harness.recordsRead,i+1);assert.equal(JSON.parse(t.store.get('glassbeatSanctuarySecretRecordsV1')).read,i+1);
 }
 t.c.harness.draw();assert.equal(t.nodes.guardianGuide.innerHTML,'');t.c.SanctuaryGuardian.stop();t.c.SanctuaryGuardian.open({archive:true});assert.equal(t.c.harness.recordsRead,5);t.c.SanctuaryGuardian.stop();
});
test('leaving a record cancels reading, and archive reset preserves victory and model',async()=>{
 const t=setup({defeated:true,intro:true,victorySeen:true,archiveRead:true});t.c.SanctuaryGuardian.open({archive:true});let pending=t.c.harness.inspectPapers();t.c.SanctuaryGuardian.stop();await pending;t.c.SanctuaryGuardian.open({archive:true});assert.equal(t.c.harness.recordsRead,0);
 pending=t.c.harness.inspectPapers();t.nodes.secretRecordsClose.click();await t.finish();await pending;assert.equal(t.c.harness.recordsRead,1);
 pending=t.c.harness.inspectPapers();assert(t.c.SanctuaryGuardian.resetBeforeEntrance());await pending;assert.equal(t.c.harness.scene,'archive');assert.equal(t.c.harness.recordsRead,0);assert.equal(t.c.SanctuaryGuardianFlow.read().defeated,true);assert.equal(t.c.SanctuaryGuardianFlow.read().victorySeen,true);assert.equal(JSON.parse(t.store.get('glassbeatSanctuaryGlassLabV1')).complete,true);assert(!t.nodes.secretRecordsDocument.open);await t.finish();t.c.SanctuaryGuardian.stop();
});

test('left menu rereads discovered records without advancing or revealing future documents',async()=>{
 const t=setup({defeated:true,victorySeen:true,archiveRead:true});t.store.set('glassbeatSanctuarySecretRecordsV1',JSON.stringify({read:2}));t.c.SanctuaryGuardian.open({archive:true});
 let pending=t.c.harness.inspectPapers(0);assert(t.nodes.secretRecordsList.innerHTML.includes('data-secret-record="1"'));assert(!t.nodes.secretRecordsList.innerHTML.includes('data-secret-record="2"'));
 t.nodes.secretRecordsList.click({target:{closest:()=>({dataset:{secretRecord:'1'}})}});assert.equal(t.nodes.secretRecordsTitle.textContent,t.c.secretRecords[1].title);
 t.nodes.secretRecordsList.click({target:{closest:()=>({dataset:{secretRecord:'4'}})}});assert.equal(t.nodes.secretRecordsTitle.textContent,t.c.secretRecords[1].title);
 t.nodes.secretRecordsClose.click();await t.finish();await pending;assert.equal(t.c.harness.recordsRead,2);
 pending=t.c.harness.inspectPapers(2);assert(t.nodes.secretRecordsList.innerHTML.includes('data-secret-record="2"'));t.nodes.secretRecordsList.click({target:{closest:()=>({dataset:{secretRecord:'0'}})}});t.nodes.secretRecordsClose.click();await t.finish();await pending;assert.equal(t.c.harness.recordsRead,3);t.c.SanctuaryGuardian.stop();
});

test('first record plays seven supplied lines before unlocking the next and rereading is silent',async()=>{
 const t=setup({defeated:true,victorySeen:true,archiveRead:true});t.c.SanctuaryGuardian.open({archive:true});const pending=t.c.harness.inspectPapers();t.nodes.secretRecordsClose.click();await t.step();assert.equal(t.c.harness.recordsRead,0);assert.equal(t.spoken[0].who,1);assert(t.spoken[0].text.includes('最後の文章'));t.c.harness.draw();assert.equal(t.nodes.guardianGuide.innerHTML,'');await t.finish();await pending;assert.equal(t.spoken.length,7);assert.equal(t.c.harness.recordsRead,1);assert(t.spoken[6].text.includes('他の資料も読んでみよう'));
 const reread=t.c.harness.inspectPapers(0);t.nodes.secretRecordsClose.click();await reread;assert.equal(t.spoken.length,7);t.c.SanctuaryGuardian.stop();
});
test('interrupted record conversation does not save completion',async()=>{
 const t=setup({defeated:true,victorySeen:true,archiveRead:true});t.c.SanctuaryGuardian.open({archive:true});const pending=t.c.harness.inspectPapers();t.nodes.secretRecordsClose.click();await t.step();t.c.SanctuaryGuardian.stop();await pending;assert.equal(t.c.harness.recordsRead,0);assert(!t.store.has('glassbeatSanctuarySecretRecordsV1'));
});
