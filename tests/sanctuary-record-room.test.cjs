const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(saved=true,reduced=true,store=new Map()){
 const nodes={},frames=new Map(),listeners={},views=[],speeches=[];let id=0,returns=0,pending=null,cracks=0;
 function node(){return{innerHTML:'',style:{},dataset:{},getBoundingClientRect(){return{left:0,top:0,width:1000,height:700}},setPointerCapture(){},hasPointerCapture(){return false},addEventListener(n,fn){this[n]=fn}}}
 for(const name of ['recordView','recordScene','recordHint','passageReturn','passageView','passageScene','passageLightWash','facilityPreparation','facilityUseTemporaryKeys','facilityKeepKeys','facilityAssistChoice','facilityAssistEnabled','facilityAssistText','facilityAssistEffects','facilitySkip','facilityDialogueSkip'])nodes[name]=node();
 class Audio{constructor(src){this.src=src}play(){if(this.src==='sounds/crack2.mp3')cracks++;return Promise.resolve()}pause(){}}
 const c={Audio,console,location:{href:'sanctuary.html',search:''},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},window:{matchMedia:()=>({matches:reduced}),addEventListener(){}},document:{getElementById:id=>nodes[id],addEventListener(n,fn){listeners[n]=fn}},performance:{now:()=>0},requestAnimationFrame(fn){frames.set(++id,fn);return id},cancelAnimationFrame:id=>frames.delete(id),showView:name=>views.push(name),SanctuaryMural:{checkpointSaved:saved,open(){returns++}},SanctuaryRoomDialogue:{say(speaker,lines){speeches.push({speaker,text:lines[0]});return new Promise(resolve=>pending=resolve)},saySystem(speaker,lines){speeches.push({speaker,text:lines[0]});return new Promise(resolve=>pending=resolve)},close(){const done=pending;pending=null;done?.(false)}}};
 vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-record-room.js'),'utf8'),c);vm.runInContext(fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-dark-passage.js'),'utf8'),c);
 return{nodes,c,views,speeches,api:c.SanctuaryRecordRoom,get returns(){return returns},get cracks(){return cracks},get waiting(){return !!pending},listeners,get frames(){return frames.size},async frame(time=120){for(const [id,fn]of [...frames]){frames.delete(id);fn(time)}await new Promise(resolve=>setImmediate(resolve));},async next(time=120){const done=pending;pending=null;done?.(true);await new Promise(resolve=>setImmediate(resolve));for(let i=0;i<5&&!pending&&frames.size;i++)await this.frame(time);}};
}
function turn(t,degrees){
 const v=t.nodes.recordView;v.pointerdown({pointerId:1,clientX:0,clientY:0});v.pointermove({pointerId:1,clientX:-degrees/.12,clientY:0});v.pointerup({pointerId:1});v.click({target:{closest:()=>null}});
}
async function finishStory(t){t.api.open();await t.frame();for(let i=0;i<70&&t.waiting;i++)await t.next();}
test('checkpoint gates entry and restores the open door on reload',()=>{
 const t=setup(false);assert.equal(t.api.open(),false);t.listeners.DOMContentLoaded();assert.equal(t.returns,0);
 const u=setup();u.listeners.DOMContentLoaded();assert.equal(u.returns,1);
});
test('only character dialogue uses the existing UI and the culprit remains undisclosed',async()=>{
 const t=setup();assert(t.api.open());await t.frame();assert(t.waiting);let projected=false,broken=false;
 for(let i=0;i<70&&t.waiting;i++){
   await t.next();const svg=t.nodes.recordScene.innerHTML;assert(!/NaN|Infinity/.test(svg));
   projected ||= svg.includes('class="record-wall-projection" opacity="1"');broken ||= svg.includes('record-crystal-fragments');
 }
 assert(projected&&broken);assert(t.speeches.length>20);assert(t.speeches.every(s=>[0,1,2].includes(s.speaker)));
 const text=t.speeches.map(s=>s.text).join('');assert(!/何をした|根元へ手|イザベルが壊した/.test(text));assert(text.includes('誰かが、この装置を壊した'));assert(text.includes('もっと奥で、装置の裏側'));assert(t.speeches.some(s=>s.speaker===1&&s.text.startsWith('（')&&s.text.includes('イザベル')));
 assert(text.includes('二人とも、大丈夫'));assert(t.nodes.recordScene.innerHTML.includes('class="record-wall-projection" opacity="0"'));
 turn(t,180);t.nodes.recordView.click({target:{closest:()=>({})}});assert.equal(t.returns,1);assert(!t.api.active);
});
test('projection has detailed mural figures and destruction passes through cracks before settled facets',async()=>{
 const t=setup(true,false);t.api.open();await t.frame(1450);
 while(t.api.step<26&&t.waiting)await t.next(10000);
 assert.equal(t.api.step,26);const before=t.nodes.recordScene.innerHTML;
 assert(before.includes('data-page="6"'));assert((before.match(/<path/g)||[]).length>300);
 const done=t.next(1100);await done;assert.equal(t.api.step,28);assert.equal(t.cracks,0);assert(!t.nodes.recordScene.innerHTML.includes('record-core-cracks'));assert(t.nodes.recordScene.innerHTML.includes('data-impact="false"'));
 await t.frame(1500);assert.equal(t.cracks,1);assert(t.nodes.recordScene.innerHTML.includes('record-core-cracks'));assert(t.nodes.recordScene.innerHTML.includes('data-impact="true"'));
 await t.frame(3200);assert(t.nodes.recordScene.innerHTML.includes('record-crystal-fragments'));assert(!/NaN|Infinity/.test(t.nodes.recordScene.innerHTML));t.api.stop();
});
test('leaving closes owned dialogue and cancels camera and ambient frames',async()=>{
 const t=setup();t.api.open();await t.frame();assert(t.waiting);t.api.stop();await t.frame();assert(!t.waiting);assert(!t.api.active);assert.equal(t.frames,0);
});

test('faint footprints lead to the passage and a read room retains its broken state on revisit',async()=>{
 const t=setup();t.api.open();await t.frame();assert(t.nodes.recordScene.innerHTML.includes('class="record-faint-footprints" opacity=".16"'));
 for(let i=0;i<70&&t.waiting;i++)await t.next();assert(t.nodes.recordScene.innerHTML.includes('record-thrown-stone'));
 t.api.stop();t.api.open();await t.frame();assert(t.nodes.recordScene.innerHTML.includes('record-thrown-stone'));assert(t.api.explorable);t.api.stop();
});

test('impact emits dust and debris which disappear after fragments settle',async()=>{
 const t=setup(true,false);t.api.open();await t.frame(1450);while(t.api.step<26&&t.waiting)await t.next(10000);
 await t.next(1100);assert(!t.nodes.recordScene.innerHTML.includes('record-impact-debris'));
 await t.frame(1500);assert(t.nodes.recordScene.innerHTML.includes('record-impact-dust'));assert(t.nodes.recordScene.innerHTML.includes('record-impact-debris'));
 await t.frame(3200);assert(!t.nodes.recordScene.innerHTML.includes('record-impact-debris'));assert(t.nodes.recordScene.innerHTML.includes('record-crystal-fragments'));
 assert(!/NaN|Infinity/.test(t.nodes.recordScene.innerHTML));t.api.stop();
});

test('six exact inscriptions appear in order and the next record is interrupted before a seventh page',async()=>{
 const expected=[
 '世界は、ひとつの楽曲である。',
 'すべての命は、それぞれの音を奏でる。喜びも、悲しみも、ひとつとして同じ音はない。',
 'ときに音は乱れ、硝子の眠りに閉ざされる。',
 'されど、音は孤独にあらず。響き合う音は、やがて硝子をほどき、再び世界へ還る。',
 'かくして世界は、不揃いな音を重ねながら、次の一節へと進みゆく。',
 'ただし、すべての音が失われ、響き合うことを忘れたとき――'
 ];
 const t=setup();t.api.open();await t.frame();const pages=new Map();
 for(let i=0;i<70&&t.waiting;i++){
   const svg=t.nodes.recordScene.innerHTML,page=svg.match(/data-page="(\d+)"/);
   if(page){const text=[...svg.matchAll(/<text class="record-inscription"[^>]*>([^<]*)<\/text>/g)].map(m=>m[1]).join('');pages.set(Number(page[1]),text);}
   await t.next();
 }
 assert.deepEqual([...pages.keys()],[1,2,3,4,5,6]);assert.deepEqual([...pages.values()],expected);
 assert(t.speeches.some(s=>s.text.includes('次を見てみよう')));assert(t.nodes.recordScene.innerHTML.includes('record-crystal-fragments'));assert(!t.nodes.recordScene.innerHTML.includes('data-page="7"'));t.api.stop();
});

test('the camera turns toward the throw, tracks the hit, then pulls back',async()=>{
 const t=setup(true,false);t.api.open();await t.frame(1450);while(t.api.step<26&&t.waiting)await t.next(10000);
 await t.next(850);const look=t.api.cameraPose;assert(look.yaw<-35);
 await t.frame(1330);assert.equal(t.api.cameraPose.z,380);assert.equal(t.cracks,0);
 await t.frame(1450);const hit=t.api.cameraPose;assert.equal(hit.yaw,-12);assert.equal(hit.z,380);
 await t.frame(2500);assert(t.api.cameraPose.z>hit.z);await t.frame(3200);assert.equal(t.api.cameraPose.z,760);assert.equal(t.api.cameraPose.yaw,0);
 assert(!t.nodes.recordScene.innerHTML.includes('record-impact-flash'));t.api.stop();
});

test('after dialogue the player turns to the physical door and taps it to return',async()=>{
 const t=setup();t.api.open();await t.frame();turn(t,180);assert.equal(t.api.cameraPose.yaw,0);assert(!t.api.explorable);
 for(let i=0;i<70&&t.waiting;i++)await t.next();assert(t.api.explorable);
 t.nodes.recordView.click({target:{closest:()=>({})}});assert.equal(t.returns,0);
 turn(t,180);assert(t.nodes.recordScene.innerHTML.includes('data-record-exit="true"'));
 t.nodes.recordView.click({target:{closest:()=>({})}});assert.equal(t.returns,1);assert(!t.api.active);
});
test('dragging across the exit does not activate it and keyboard rotation works',async()=>{
 const t=setup();await finishStory(t);const v=t.nodes.recordView;
 v.pointerdown({pointerId:1,clientX:0,clientY:0});v.pointermove({pointerId:1,clientX:-1500,clientY:0});v.pointerup({pointerId:1});
 v.click({target:{closest:()=>({})}});assert.equal(t.returns,0);
 t.nodes.recordScene.keydown({key:'ArrowRight',preventDefault(){}});assert.equal(t.api.cameraPose.yaw,192);
 t.nodes.recordScene.keydown({key:'Enter',target:{closest:()=>({})},preventDefault(){}});assert.equal(t.returns,1);
});

function tapAt(t,x,y){
 const event={pointerId:2,clientX:x,clientY:y,target:{closest:()=>null}};
 t.nodes.recordView.pointerdown(event);t.nodes.recordView.pointerup(event);
}
test('return door works by screen position even when the clicked SVG path was replaced',async()=>{
 const t=setup();await finishStory(t);turn(t,180);tapAt(t,500,378);assert.equal(t.returns,1);assert(!t.api.active);
});
test('the side passage launches song48 and failure returns to the broken crystal room',async()=>{
 const t=setup();await finishStory(t);const count=t.speeches.length;turn(t,-35);tapAt(t,500,380);
 assert(!t.api.active);assert(t.c.SanctuaryDarkPassage.active);assert.equal(t.views.at(-1),'passage');assert(!t.waiting);
 await t.frame();assert(t.waiting);assert(t.speeches.at(-1).text.includes('ちゃんとついてきてる'));
 for(let i=0;i<40&&t.waiting;i++)await t.next();assert.equal(t.speeches.length-count,31);assert.equal(t.nodes.passageReturn.hidden,true);assert(!t.nodes.facilityPreparation.hidden);t.nodes.facilityKeepKeys.click();await t.frame();assert(!t.c.location.href.includes('temporaryKeys'));assert(t.c.location.href.includes('song=song48'));assert(!t.c.location.href.includes('autoStart=1'));
 t.c.SanctuaryDarkPassage.stop();t.c.location.search='?return=facility-failed';t.listeners.DOMContentLoaded();assert(t.api.active);assert(t.api.explorable);assert(!t.c.SanctuaryDarkPassage.active);assert(t.nodes.recordScene.innerHTML.includes('record-crystal-fragments'));t.api.stop();
});
test('leaving the black passage before its fade completes cancels delayed dialogue',async()=>{
 const t=setup();await finishStory(t);const count=t.speeches.length;turn(t,-35);tapAt(t,500,380);
 t.c.SanctuaryDarkPassage.stop();await t.frame();assert.equal(t.speeches.length,count);assert(!t.c.SanctuaryDarkPassage.active);
});

test('completed room dialogue stays read across reloads and opens directly in exploration',async()=>{
 const store=new Map(),t=setup(true,true,store);await finishStory(t);assert.equal(store.get('glassbeatSanctuaryRecordReadV1'),'complete');
 const u=setup(true,true,store);assert(u.api.open());assert(u.api.explorable);assert.equal(u.speeches.length,0);assert(u.nodes.recordScene.innerHTML.includes('record-crystal-fragments'));u.api.stop();
});
test('an interrupted room conversation is not marked as read',async()=>{
 const store=new Map(),t=setup(true,true,store);t.api.open();await t.frame();t.api.stop();assert.equal(store.get('glassbeatSanctuaryRecordReadV1'),undefined);
 const u=setup(true,true,store);u.api.open();await u.frame();assert(u.waiting);assert(!u.api.explorable);u.api.stop();
});

test('returning to the mural corridor turns and approaches the door before the scene changes',async()=>{
 const t=setup();await finishStory(t);let transition;t.c.SanctuaryEntryTransition={active:false,run(options){transition=options;return true}};
 turn(t,180);tapAt(t,500,378);assert.equal(t.returns,0);assert(!t.api.explorable);
 transition.turn(1);assert.equal(Math.round(Math.abs(t.api.cameraPose.yaw)),180);const start=t.api.cameraPose.z;
 transition.move(.5);assert(t.api.cameraPose.z>start);assert.equal(t.returns,0);transition.move(1);assert.equal(t.api.cameraPose.z,1040);transition.onArrive();assert.equal(t.returns,1);
});
test('a cancelled door movement cannot switch scenes later',async()=>{
 const t=setup();await finishStory(t);let transition;t.c.SanctuaryEntryTransition={active:false,run(options){transition=options;return true}};
 turn(t,180);tapAt(t,500,378);t.api.stop();transition.turn(1);transition.move(1);transition.onArrive();assert.equal(t.returns,0);
});

test('after story6-9, a fresh sanctuary visit starts in the first hall and shows a new right-wall trail',()=>{
 const store=new Map([['rhythmGame',JSON.stringify({storyRead:{chapter6_episode9:true}})]]),t=setup(true,true,store);t.listeners.DOMContentLoaded();assert.equal(t.returns,0);assert.equal(t.views.at(-1),'hall');assert(t.api.open({explore:true}));assert(t.api.explorable);assert.equal(t.speeches.length,0);const svg=t.nodes.recordScene.innerHTML;assert(svg.includes('record-crystal-fragments'));assert(svg.includes('class="record-faint-footprints"'));assert(svg.includes('class="record-return-footprints" data-destination="right-wall"'));assert(!/NaN|Infinity/.test(svg));t.api.stop();
 const before=setup();before.api.open({explore:true});assert(!before.nodes.recordScene.innerHTML.includes('record-return-footprints'));before.api.stop();
});
test('explicit event back/failure still returns to the crystal room after story6-9',()=>{
 for(const route of ['facility-return','facility-failed']){const t=setup(true,true,new Map([['rhythmGame',JSON.stringify({storyRead:{chapter6_episode9:true}})]]));t.c.location.search='?return='+route;t.listeners.DOMContentLoaded();assert.equal(t.views.at(-1),'record');assert(t.api.explorable);assert(t.nodes.recordScene.innerHTML.includes('record-return-footprints'));t.api.stop();}
});

test('a cleared watch resumes at the crystal-room door instead of the revisit hall',()=>{
 const t=setup(true,true,new Map([['rhythmGame',JSON.stringify({storyRead:{chapter6_episode9:true}})]]));t.c.SanctuaryMural.watchCleared=true;t.listeners.DOMContentLoaded();assert.equal(t.returns,1);assert(!t.views.includes('hall'));
});

test('revisit dialogue notices the new footprints, faces the right wall and is saved after reading',async()=>{
 const store=new Map([['rhythmGame',JSON.stringify({storyRead:{chapter6_episode9:true}})]]),t=setup(true,true,store);
 t.api.open();assert(!t.api.explorable);assert.equal(t.speeches.length,1);
 for(let i=0;i<8;i++)await t.next();
 assert.equal(t.speeches.length,8);assert(t.api.explorable);assert.equal(t.api.cameraPose.yaw,36);assert.equal(store.get('glassbeatSanctuaryRecordRevisitReadV1'),'complete');
 t.api.stop();const u=setup(true,true,store);u.api.open();assert.equal(u.speeches.length,0);assert(u.api.explorable);u.api.stop();
});

test('footprint scene looks down and the diamond opens a saved hidden passage',async()=>{
 const store=new Map([['rhythmGame',JSON.stringify({storyRead:{chapter6_episode9:true}})]]),t=setup(true,true,store);
 t.api.open();await t.next();await t.next();assert.equal(t.api.cameraPose.pitch,23);
 for(let i=0;i<6;i++)await t.next();assert(t.api.explorable);assert.equal(t.api.cameraPose.pitch,0);assert(t.nodes.recordScene.innerHTML.includes('data-record-secret="true"'));
 t.nodes.recordView.click({target:{closest:s=>s==='[data-record-secret]'?{}:null}});assert(!t.api.explorable);await t.frame(240);assert(!t.api.explorable);assert(t.speeches.at(-1).text.includes('こんなところにも通路'));for(let i=0;i<3;i++)await t.next();assert(t.api.explorable);assert.equal(store.get('glassbeatSanctuaryRecordSecretV1'),'open');assert(t.nodes.recordScene.innerHTML.includes('class="record-secret-wall" data-open="1"'));assert(!t.nodes.recordScene.innerHTML.includes('data-record-secret="true"'));assert(!/NaN|Infinity/.test(t.nodes.recordScene.innerHTML));t.api.stop();
 const u=setup(true,true,store);u.api.open();assert(u.nodes.recordScene.innerHTML.includes('class="record-secret-wall" data-open="1"'));u.api.stop();
});

test('secret-door shortcut restores the diamond without resetting other progress',async()=>{
 const store=new Map([['rhythmGame',JSON.stringify({storyRead:{chapter6_episode9:true}})],['glassbeatSanctuaryRecordSecretV1','open'],['glassbeatSanctuaryRecordRevisitReadV1','complete'],['otherProgress','keep']]),t=setup(true,true,store),before=[...store];
 t.api.open();let prevented=false;prevented=t.api.replaySecretWall();assert(prevented);assert(t.api.explorable);assert(t.nodes.recordScene.innerHTML.includes('data-record-secret="true"'));assert.equal(store.get('glassbeatSanctuaryRecordSecretV1'),'closed');assert.deepEqual([...store].filter(([k])=>k!=='glassbeatSanctuaryRecordSecretV1'),before.filter(([k])=>k!=='glassbeatSanctuaryRecordSecretV1'));t.nodes.recordView.click({target:{closest:s=>s==='[data-record-secret]'?{}:null}});assert(!t.api.explorable);await t.frame(240);assert(!t.api.explorable);assert(t.speeches.at(-1).text.includes('こんなところにも通路'));for(let i=0;i<3;i++)await t.next();assert(t.api.explorable);assert.equal(store.get('glassbeatSanctuaryRecordSecretV1'),'open');t.api.stop();assert.equal(t.api.replaySecretWall(),false);
});

test('Ctrl Shift O resets only progress after the cleared surveillance corridor and resumes at the door',()=>{
 const store=new Map([['glassbeatSanctuaryRecordRevisitReadV1','complete'],['glassbeatSanctuaryRecordSecretV1','open'],['glassbeatSanctuaryStorageIntroV1','complete'],['glassbeatSanctuaryStorageInvestigationV1',JSON.stringify({read:['crate'],complete:true})],['glassbeatSanctuaryWatchClearV1','complete'],['glassbeatSanctuaryRecordReadV1','complete'],['otherProgress','keep']]),t=setup(true,true,store);
 t.c.SanctuaryMural.watchCleared=true;let stopped=0;t.c.SanctuaryStorage={stop(){stopped++}};let prevented=false;
 t.listeners.keydown({ctrlKey:true,shiftKey:true,code:'KeyO',preventDefault(){prevented=true}});
 assert(prevented);assert.equal(stopped,1);assert.equal(t.returns,1);assert.equal(store.get('glassbeatSanctuaryWatchClearV1'),'complete');assert.equal(store.get('glassbeatSanctuaryRecordReadV1'),'complete');assert.equal(store.get('otherProgress'),'keep');assert.equal(store.get('glassbeatSanctuaryRecordSecretV1'),'closed');assert.deepEqual(JSON.parse(store.get('glassbeatSanctuaryStorageInvestigationV1')),{read:[],complete:false});assert.equal(store.get('glassbeatSanctuaryStorageIntroV1'),'pending');
});

test('revisit side passage is blocked until inspection mode, including after reloading saved state',async()=>{
 const store=new Map([['rhythmGame',JSON.stringify({storyRead:{chapter6_episode9:true}})]]),t=setup(true,true,store);let entered=0;t.c.SanctuaryDarkPassage.open=()=>entered++;
 t.api.open({explore:true});const event={key:'Enter',target:{closest:s=>s==='[data-record-forward]'?{}:null},preventDefault(){}};
 t.nodes.recordScene.keydown(event);assert.equal(entered,0);assert(!t.api.explorable);assert(t.speeches[0].text.includes('まだ警備設備'));
 t.nodes.recordScene.keydown(event);assert.equal(t.speeches.length,1);for(let i=0;i<3;i++)await t.next();assert.equal(t.speeches.length,3);assert(t.api.explorable);assert.equal(entered,0);
 store.set('glassbeatSanctuarySecurityV1',JSON.stringify({inspection:true}));t.nodes.recordScene.keydown(event);assert.equal(entered,1);t.api.stop();
});

test('on revisit, a cleared side passage enters exploration instead of replaying the song48 event',()=>{
 const t=setup(true,true,new Map([['rhythmGame',JSON.stringify({storyRead:{chapter6_episode9:true}})],['glassbeatSanctuarySecurityV1',JSON.stringify({inspection:true})]]));let explored=0,battle=0;t.c.SanctuaryPerformanceLab={open(){explored++}};t.c.SanctuaryDarkPassage.open=()=>battle++;t.api.open({explore:true});t.nodes.recordScene.keydown({key:'Enter',target:{closest:s=>s==='[data-record-forward]'?{}:null},preventDefault(){}});assert.equal(explored,1);assert.equal(battle,0);t.api.stop();
});
