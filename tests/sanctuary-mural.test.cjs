const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(completed=true,reduced=true,store=new Map()){
 const frames=new Map();let frameId=0;
 const nodes={},views=[];let returns=0;
 for(const id of ['muralView','muralScene','muralWatchOverlay','muralHint','muralLookLeft','muralLookRight'])nodes[id]={innerHTML:'',addEventListener(type,fn){this[type]=fn},hasPointerCapture(){return false},setPointerCapture(){}};
 const c={console,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},window:{matchMedia:()=>({matches:reduced})},performance:{now:()=>0},document:{getElementById:id=>nodes[id]},requestAnimationFrame(fn){frames.set(++frameId,fn);return frameId},cancelAnimationFrame(id){frames.delete(id)},showView:view=>views.push(view),SanctuaryMidboss:{completed},SanctuaryBeyond:{show(){returns++}},SanctuaryEntryTransition:{active:false,run({turn,move,onArrive}){turn?.(1);move?.(1);onArrive?.();}}};
 vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-mural.js'),'utf8'),c);
 return{frames,frame(time){for(const [id,fn]of [...frames]){frames.delete(id);fn(time)}},context:c,api:c.SanctuaryMural,nodes,views,get returns(){return returns},tap(){nodes.muralView.click({target:{closest:()=>null}})},door(kind){nodes.muralView.click({target:{closest:selector=>selector==='[data-mural-door]'?{dataset:{muralDoor:kind}}:null}})}};
}
test('the mural corridor requires Noesis completion',()=>{
 const t=setup(false);assert.equal(t.api.open(),false);assert.equal(t.views.length,0);
});
test('the corridor renders finite perspective geometry while inspecting and travelling',()=>{
 const t=setup();assert(t.api.open());assert.deepEqual(t.views,['mural']);
 const start=t.nodes.muralScene.innerHTML;assert(start.includes('mural-sealed-gate'));assert(!start.includes('data-mural-door="forward"'));assert(start.includes('#8ec8d01c'));
 turn(t.nodes.muralView,-30);assert.notEqual(t.nodes.muralScene.innerHTML,start);
 for(let i=0;i<13;i++){
   turn(t.nodes.muralView,30);assert(!/NaN|Infinity/.test(t.nodes.muralScene.innerHTML));
 }
 for(let i=0;i<10;i++)t.tap();
 assert.equal(t.nodes.muralHint.textContent,'');assert(!/NaN|Infinity/.test(t.nodes.muralScene.innerHTML));
 assert.equal(t.returns,0);
 // 入口側を向き、壁画を見ながら戻る。壁画の手前まで戻って初めて退出できる。
 for(let i=0;i<4;i++)turn(t.nodes.muralView,-30);
 for(let i=0;i<10;i++)t.tap();
 t.door('back');assert.equal(t.returns,1);
});
test('dragging over the entrance cannot activate a passage',()=>{
 const t=setup();t.api.open();const view=t.nodes.muralView;
 view.pointerdown({pointerId:1,clientX:0,clientY:0,target:{closest:()=>false}});
 view.pointermove({pointerId:1,clientX:80,clientY:0});view.pointerup({pointerId:1});
 t.door('back');assert.equal(t.returns,0);
});

function turn(view,degrees){
 view.setPointerCapture=()=>{};view.hasPointerCapture=()=>false;
 view.pointerdown({pointerId:1,clientX:0,clientY:0,target:{closest:()=>false}});
 view.pointermove({pointerId:1,clientX:-degrees/.12,clientY:0});view.pointerup({pointerId:1});
 view.click({target:{closest:()=>null},preventDefault(){},stopImmediatePropagation(){}});
}

test('entry dialogue follows the nine supplied lines and locks movement until it finishes',async()=>{
 const t=setup(),spoken=[];let next;
 t.context.SanctuaryRoomDialogue={say(speaker,lines){spoken.push({speaker,text:lines[0]});return new Promise(resolve=>next=resolve)},close(){next?.(false)}};
 t.api.open();assert.equal(spoken.length,1);const start=t.nodes.muralScene.innerHTML;t.tap();assert.equal(t.nodes.muralScene.innerHTML,start);
 for(let i=0;i<9;i++){next(true);await new Promise(resolve=>setImmediate(resolve));}
 assert.deepEqual(spoken.map(s=>s.speaker),[0,1,2,0,1,2,0,1,0]);
 assert.equal(spoken[0].text,'「わあ、すごい！　ずっと先まで絵が続いてる！」');
 assert.equal(spoken[8].text,'「本当だ。まるで、みんなが音符になってるみたい！」');
 t.tap();assert.notEqual(t.nodes.muralScene.innerHTML,start);
});
test('leaving during entry dialogue cancels later lines',async()=>{
 const t=setup();let count=0,finish;
 t.context.SanctuaryRoomDialogue={say(){count++;return new Promise(resolve=>finish=resolve)},close(){finish(false)}};
 t.api.open();t.api.stop();await Promise.resolve();await Promise.resolve();assert.equal(count,1);
});

test('the second conversation starts at the corridor midpoint once per visit',async()=>{
 const t=setup(),spoken=[];
 t.context.SanctuaryRoomDialogue={async say(speaker,lines){spoken.push({speaker,text:lines[0]});return true},close(){}};
 t.api.open();await new Promise(resolve=>setImmediate(resolve));assert.equal(spoken.length,9);
 for(let i=0;i<3;i++)t.tap();assert.equal(spoken.length,9);
 t.tap();assert.equal(spoken[9].text,'「あれ？この人、ガラス化してない？」');
 const during=t.nodes.muralScene.innerHTML;t.tap();assert.equal(t.nodes.muralScene.innerHTML,during);
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(spoken.slice(9).map(s=>s.speaker),[0,1,0,1,2,0,1,2]);
 turn(t.nodes.muralView,-120);for(let i=0;i<4;i++)t.tap();
 turn(t.nodes.muralView,120);for(let i=0;i<4;i++)t.tap();
 await new Promise(resolve=>setImmediate(resolve));assert.equal(spoken.length,17);
});

test('camera rotation completes before dialogue, and leaving cancels the pending dialogue',()=>{
 const t=setup(true,false);let spoken=0;
 t.context.SanctuaryRoomDialogue={say(){spoken++;return new Promise(()=>{})},close(){}};
 t.api.open();const initial=t.nodes.muralScene.innerHTML;assert.equal(spoken,0);
 t.frame(600);assert.equal(spoken,0);assert.notEqual(t.nodes.muralScene.innerHTML,initial);
 t.frame(1200);assert.equal(spoken,1);
 const u=setup(true,false);let cancelledSpoken=0;
 u.context.SanctuaryRoomDialogue={say(){cancelledSpoken++;return new Promise(()=>{})},close(){}};
 u.api.open();u.frame(500);u.api.stop();u.frame(1200);assert.equal(cancelledSpoken,0);assert.equal(u.frames.size,0);
});

test('the wider chamber ends at a sealed gate without an active forward exit',()=>{
 const t=setup();t.api.open();turn(t.nodes.muralView,65);
 for(let i=0;i<12;i++)t.tap();
 const end=t.nodes.muralScene.innerHTML;
 assert(end.includes('mural-gate-chamber'));assert(end.includes('mural-sealed-gate'));
 assert(!end.includes('data-mural-door="forward"'));assert(!/<text[ >]|NaN|Infinity/.test(end));
 assert.equal(t.nodes.muralHint.textContent,'');t.tap();assert.equal(t.nodes.muralScene.innerHTML,end);
 for(let i=0;i<12;i++){turn(t.nodes.muralView,30);assert(!/NaN|Infinity/.test(t.nodes.muralScene.innerHTML));}
});

async function arriveAtGate(t,spoken){
 t.context.SanctuaryRoomDialogue={async say(speaker,lines){spoken.push(lines[0]);return true},close(){}};
 t.api.open();await new Promise(resolve=>setImmediate(resolve));
 turn(t.nodes.muralView,25);
 for(let i=0;i<4;i++)t.tap();await new Promise(resolve=>setImmediate(resolve));
 turn(t.nodes.muralView,130);
 for(let i=0;i<6;i++)t.tap();await new Promise(resolve=>setImmediate(resolve));
}
test('gate arrival focuses the door, fades the instruction, fails the old song and waits for player singing',async()=>{
 const t=setup(),spoken=[];await arriveAtGate(t,spoken);
 assert(spoken.some(s=>s.includes('大きな扉')));assert(!spoken.some(s=>s.includes('さっきの試練と同じ')));
 const locked=t.nodes.muralScene.innerHTML;t.tap();assert.equal(t.nodes.muralScene.innerHTML,locked);
 t.frame(1800);assert(t.nodes.muralScene.innerHTML.includes('>歌え</text>'));
 t.frame(3600);await new Promise(resolve=>setImmediate(resolve));
 assert(!t.nodes.muralScene.innerHTML.includes('>歌え</text>'));
 assert(spoken.some(s=>s.includes('ガラスを砕く歌')));assert(!spoken.some(s=>s.includes('開かない')));
 t.frame(1100);assert(t.nodes.muralScene.innerHTML.includes('data-radius="113"'));assert(!t.nodes.muralScene.innerHTML.includes('mural-seal-lit-mark'));
 t.frame(1760);assert(/class="mural-song-failed"[^>]*opacity="0"/.test(t.nodes.muralScene.innerHTML));
 assert(!spoken.some(s=>s.includes('開かない')));
 t.frame(2200);await new Promise(resolve=>setImmediate(resolve));
 assert(spoken.some(s=>s.includes('開かない')));assert(spoken.at(-1).includes('「始マリノ歌」を歌ってみる'));
 assert(spoken.some(s=>s.includes('始マリノ歌')));
 assert(!spoken.some(s=>s.includes('まだ何の歌なのかも')));
 assert(t.api.gateReady);assert(!t.nodes.muralScene.innerHTML.includes('data-mural-door="forward"'));
 const count=spoken.length;t.tap();await new Promise(resolve=>setImmediate(resolve));assert.equal(spoken.length,count);
});
test('leaving during the gate inscription cancels the remaining dialogue',async()=>{
 const t=setup(),spoken=[];await arriveAtGate(t,spoken);t.frame(1800);const count=spoken.length;
 t.api.stop();t.frame(3600);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(spoken.length,count);assert(!t.api.gateReady);assert.equal(t.frames.size,0);
});

test('five charges light the seal, failures fade them and success slides the gate open',async()=>{
 const t=setup();t.api.open();const closed=t.nodes.muralScene.innerHTML;
 t.api.resonateGate(1);t.frame(325);assert(t.nodes.muralScene.innerHTML.includes('#efffd2'));
 assert.notEqual(t.nodes.muralScene.innerHTML,closed);
 const failed=t.api.failGateSong();t.frame(1100);assert(!t.nodes.muralScene.innerHTML.includes('mural-song-failed'));
 t.frame(2200);await failed;assert(!t.nodes.muralScene.innerHTML.includes('#efffd2'));assert(!t.api.gateOpened);
 for(let i=1;i<=5;i++)t.api.resonateGate(i);
 const opening=t.api.openGate();t.frame(250);assert(!t.api.gateOpened);t.frame(650);await opening;
 assert(t.api.gateOpened);assert(!t.api.gateReady);assert.notEqual(t.nodes.muralScene.innerHTML,closed);
 t.api.stop();assert(!t.api.gateOpened);
});

test('corridor conversations stay read but gate dialogue repeats on subsequent visits',async()=>{
 const store=new Map(),t=setup(true,true,store),spoken=[];await arriveAtGate(t,spoken);
 t.frame(3600);await new Promise(resolve=>setImmediate(resolve));t.frame(2200);await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(JSON.parse(store.get('glassbeatSanctuaryMuralDialoguesV1')),{entry:true,middle:true});
 const u=setup(true,true,store);let lines=0,offers=0;
 u.context.SanctuaryRoomDialogue={async say(){lines++;return true},close(){}};
 u.context.SanctuaryGateRhythm={show(){offers++},hide(){}};
 u.api.open();turn(u.nodes.muralView,65);for(let i=0;i<10;i++)u.tap();await new Promise(resolve=>setImmediate(resolve));
 assert(lines>0);assert(!u.api.gateReady);assert.equal(offers,0);
 u.frame(3600);await new Promise(resolve=>setImmediate(resolve));u.frame(2200);await new Promise(resolve=>setImmediate(resolve));
 assert(u.api.gateReady);assert.equal(offers,1);
});
test('an interrupted conversation is not marked as seen',async()=>{
 const store=new Map(),t=setup(true,true,store);let finish;
 t.context.SanctuaryRoomDialogue={say(){return new Promise(resolve=>finish=resolve)},close(){finish(false)}};
 t.api.open();t.api.stop();await new Promise(resolve=>setImmediate(resolve));assert.equal(store.size,0);
});

test('a newly lit seal mark fades in and retains a strong glow',()=>{
 const t=setup();t.api.open();t.api.resonateGate(1);t.frame(0);
 assert(t.nodes.muralScene.innerHTML.includes('class="mural-seal-lit-mark" opacity="0"'));
 t.frame(325);assert(t.nodes.muralScene.innerHTML.includes('class="mural-seal-lit-mark" opacity="0.5"'));
 t.frame(650);assert(t.nodes.muralScene.innerHTML.includes('class="mural-seal-lit-mark" opacity="1"'));
 assert(t.nodes.muralScene.innerHTML.includes('drop-shadow(0 0 26px'));
});

test('the sliding gate is clipped to its stone aperture and release effects fade away',async()=>{
 const t=setup();t.api.open();assert(t.nodes.muralScene.innerHTML.includes('class="mural-sliding-leaves" clip-path="url(#muralGateAperture)"'));
 const opening=t.api.openGate();t.frame(325);assert(t.nodes.muralScene.innerHTML.includes('mural-gate-release'));
 t.frame(650);await opening;assert(t.api.gateOpened);assert(!t.nodes.muralScene.innerHTML.includes('mural-gate-release'));
 assert(!/NaN|Infinity/.test(t.nodes.muralScene.innerHTML));
});
test('ambient light fades in, success emits particles and failure fades the aura out',async()=>{
 const t=setup();t.api.open();let time=0;t.context.performance.now=()=>time;t.context.SanctuaryGateRhythm={active:true,hide(){}};
 t.api.resetGateSong();t.api.setGateWave(0);assert(!t.nodes.muralScene.innerHTML.includes('mural-song-aura'));
 time=325;t.api.setGateWave(.5);assert(t.nodes.muralScene.innerHTML.includes('class="mural-song-aura" opacity="0.5"'));
 t.api.resonateGate(3);t.frame(650);assert(t.nodes.muralScene.innerHTML.includes('mural-hit-particles'));
 const failure=t.api.failGateSong();t.frame(2525);await failure;
 assert(!t.nodes.muralScene.innerHTML.includes('mural-song-aura'));assert(!t.nodes.muralScene.innerHTML.includes('mural-hit-particles'));
});

test('seal links grow clockwise from the lit mark and close after five successes',()=>{
 const t=setup();t.api.open();t.api.resonateGate(1);t.frame(0);
 assert(t.nodes.muralScene.innerHTML.includes('data-segment="0" data-progress="0"'));
 t.frame(325);assert(t.nodes.muralScene.innerHTML.includes('data-segment="0" data-progress="0.5"'));
 t.frame(650);assert(t.nodes.muralScene.innerHTML.includes('data-segment="0" data-progress="1"'));
 t.api.resonateGate(2);t.frame(325);
 assert(t.nodes.muralScene.innerHTML.includes('data-segment="0" data-progress="1"'));
 assert(t.nodes.muralScene.innerHTML.includes('data-segment="1" data-progress="0.5"'));
 t.api.resonateGate(5);t.frame(650);
 for(let i=0;i<5;i++)assert(t.nodes.muralScene.innerHTML.includes('data-segment="'+i+'" data-progress="1"'));
 assert(!/NaN|Infinity/.test(t.nodes.muralScene.innerHTML));
});

test('reset affects only the gate event and preserves saved corridor and other progress',async()=>{
 const store=new Map([['otherProgress','keep']]),t=setup(true,true,store),spoken=[];
 await arriveAtGate(t,spoken);t.frame(3600);await new Promise(resolve=>setImmediate(resolve));t.frame(2200);await new Promise(resolve=>setImmediate(resolve));
 const saved=[...store];const opening=t.api.openGate();t.frame(650);await opening;assert(t.api.gateOpened);
 assert(t.api.resetGateEvent());assert(!t.api.gateOpened);assert(!t.api.gateReady);assert.deepEqual([...store].filter(([key])=>key!=='glassbeatSanctuaryRecordCheckpointV1'),saved);assert.equal(store.get('glassbeatSanctuaryRecordCheckpointV1'),'closed');
 await new Promise(resolve=>setImmediate(resolve));assert(spoken.at(-1).includes('音に関係する仕掛け'));
 t.api.stop();
});
test('puzzle sound plays once when the gate starts sliding',async()=>{
 const t=setup();let sounds=0;t.context.SanctuaryAudio={solvePuzzle(){sounds++}};t.api.open();
 const opening=t.api.openGate();t.frame(100);assert.equal(sounds,0);t.frame(325);assert.equal(sounds,1);t.frame(650);await opening;assert.equal(sounds,1);
});

test('later hits emit more particles and missed notes reset without a failure effect',async()=>{
 const t=setup();t.api.open();
 function particles(count){t.api.resonateGate(count);t.frame(325);const match=t.nodes.muralScene.innerHTML.match(/class="mural-hit-particles"[\s\S]*?<\/g>/);return(match?.[0].match(/<path/g)||[]).length;}
 assert(particles(5)>particles(1)*2);await t.api.failGateSong();
 assert(!t.nodes.muralScene.innerHTML.includes('mural-song-failed'));assert(!t.nodes.muralScene.innerHTML.includes('mural-hit-particles'));
});

test('hit glow lasts longer and patterns emerge on the door then fade out',()=>{
 const t=setup();t.api.open();t.api.resonateGate(1);
 t.frame(0);assert(!t.nodes.muralScene.innerHTML.includes('mural-door-awakened-pattern'));
 t.frame(325);assert(t.nodes.muralScene.innerHTML.includes('mural-door-awakened-pattern'));
 t.frame(800);assert(t.nodes.muralScene.innerHTML.includes('mural-hit-particles'));assert(t.nodes.muralScene.innerHTML.includes('mural-door-awakened-pattern'));
 t.frame(1000);assert(!t.nodes.muralScene.innerHTML.includes('mural-hit-particles'));assert(!t.nodes.muralScene.innerHTML.includes('mural-door-awakened-pattern'));
});

test('opening persists a checkpoint and a fresh visit resumes at the open door',async()=>{
 const store=new Map(),t=setup(true,true,store);t.api.open();const opening=t.api.openGate();t.frame(650);await opening;
 assert.equal(store.get('glassbeatSanctuaryRecordCheckpointV1'),'gate-open');
 const u=setup(false,true,store);assert(u.api.open());assert(u.api.gateOpened);assert(u.nodes.muralScene.innerHTML.includes('data-record-entry'));
 let entered=0;u.context.SanctuaryRecordRoom={open(){entered++}};u.tap();assert.equal(entered,1);
});
test('an interrupted opening never saves the checkpoint',async()=>{
 const store=new Map(),t=setup(true,true,store);t.api.open();const opening=t.api.openGate();t.frame(325);t.api.stop();assert.equal(await opening,false);assert.equal(store.get('glassbeatSanctuaryRecordCheckpointV1'),undefined);
});

test('entering the crystal room supplies turn and move callbacks to the ordinary door transition',()=>{
 const store=new Map([['glassbeatSanctuaryRecordCheckpointV1','gate-open']]),t=setup(true,true,store);let transition,entered=0;
 t.context.SanctuaryEntryTransition={active:false,run(options){transition=options;return true}};t.context.SanctuaryRecordRoom={open(){entered++}};
 t.api.open();t.tap();assert.equal(entered,0);assert.equal(typeof transition.turn,'function');assert.equal(typeof transition.move,'function');
 transition.turn(1);const before=t.nodes.muralScene.innerHTML;transition.move(.5);assert.notEqual(t.nodes.muralScene.innerHTML,before);assert.equal(entered,0);transition.onArrive();assert.equal(entered,1);
});

test('entering from the corridor starts at its entrance even with an open-door checkpoint',()=>{
 const store=new Map([['glassbeatSanctuaryRecordCheckpointV1','gate-open']]),t=setup(false,true,store);assert(t.api.open({fromCorridor:true}));assert(t.api.gateOpened);assert(t.nodes.muralHint.textContent.includes('壁画に沿って進む'));const entrance=t.nodes.muralScene.innerHTML;t.api.stop();assert(t.api.open());assert.equal(t.nodes.muralHint.textContent,'開いた扉をタップして進む');assert.notEqual(t.nodes.muralScene.innerHTML,entrance);t.api.stop();
});

test('revisit hold walks continuously at low speed and stops immediately on release',()=>{
 const store=new Map([['glassbeatSanctuaryRecordCheckpointV1','gate-open'],['rhythmGame',JSON.stringify({storyRead:{chapter6_episode9:true}})]]),t=setup(true,false,store);t.api.open({fromCorridor:true});const view=t.nodes.muralView,target={closest:()=>null},initial=t.api.position;
 view.pointerdown({pointerId:1,clientX:400,clientY:300,pointerType:'mouse',button:0,target});t.frame(100);assert.equal(t.api.position,initial);t.frame(300);assert(t.api.position<initial);const first=t.api.position;t.frame(400);assert(t.api.position<first);assert(t.nodes.muralHint.textContent.includes('長押し'));view.pointerup({pointerId:1});const stopped=t.api.position;t.frame(700);assert.equal(t.api.position,stopped);view.click({target});assert.equal(t.api.position,stopped);t.api.stop();
});
test('hold movement cancels when a door transition starts or the room is left',()=>{
 const store=new Map([['glassbeatSanctuaryRecordCheckpointV1','gate-open'],['rhythmGame',JSON.stringify({storyRead:{chapter6_episode9:true}})]]),t=setup(true,false,store);t.api.open({fromCorridor:true});const view=t.nodes.muralView;view.pointerdown({pointerId:1,clientX:400,clientY:300,pointerType:'mouse',button:0,target:{closest:()=>null}});t.frame(300);t.context.SanctuaryEntryTransition.active=true;const z=t.api.position;t.frame(400);assert.equal(t.api.position,z);t.api.stop();t.frame(800);assert.equal(t.api.position,z);
});

test('only the revisited entrance starts the surveillance loop and leaving stops it',()=>{
 const store=new Map([['glassbeatSanctuaryRecordCheckpointV1','gate-open'],['rhythmGame',JSON.stringify({storyRead:{chapter6_episode9:true}})]]),t=setup(true,false,store);let started=0,options;t.context.SanctuaryWatch={start:value=>{started++;options=value},stop(){}};t.api.open({fromCorridor:true});assert.equal(started,1);assert.equal(options.position(),80);t.api.stop();t.api.open();assert.equal(started,1);t.api.stop();
 const first=setup();first.context.SanctuaryWatch={start(){throw Error('Unexpected first-visit surveillance')},stop(){}};first.api.open();first.api.stop();
});

test('revisited gate cannot be activated from the corridor entrance by clicking or keyboard',()=>{
 const store=new Map([['glassbeatSanctuaryRecordCheckpointV1','gate-open'],['rhythmGame',JSON.stringify({storyRead:{chapter6_episode9:true}})]]),t=setup(true,true,store);let entered=0,travelled=0;t.context.SanctuaryRecordRoom={open(){entered++}};t.context.SanctuaryEntryTransition.run=()=>travelled++;t.api.open({fromCorridor:true});assert(!t.nodes.muralScene.innerHTML.includes('data-record-entry="true"'));const target={closest:selector=>selector==='[data-record-entry]'?{}:null};t.nodes.muralView.click({target});t.nodes.muralScene.keydown({key:'Enter',target,preventDefault(){}});assert.equal(entered,0);assert.equal(travelled,0);t.api.stop();
});
test('being caught narrows vision, blacks out, resets position and restarts surveillance',()=>{
 const store=new Map([['glassbeatSanctuaryRecordCheckpointV1','gate-open'],['rhythmGame',JSON.stringify({storyRead:{chapter6_episode9:true}})]]),t=setup(true,false,store);let options,monitor=false,starts=0;t.context.SanctuaryWatch={start(value){options=value;starts++},stop(){},reportMovement(from,to){if(!monitor||from===to)return false;monitor=false;options.onCaught();return true;}};t.api.open({fromCorridor:true});t.nodes.muralView.pointerdown({pointerId:1,clientX:400,clientY:300,pointerType:'mouse',button:0,target:{closest:()=>null}});t.frame(300);assert(t.api.position<80);monitor=true;t.frame(400);t.frame(500);assert(t.nodes.muralWatchOverlay.innerHTML.includes('class="mural-watch-caught"'));assert(!t.nodes.muralWatchOverlay.innerHTML.includes('mural-watch-bulkhead'));assert(t.nodes.muralWatchOverlay.innerHTML.includes('muralCaughtVignette'));t.frame(1000);assert(t.nodes.muralWatchOverlay.innerHTML.includes('mural-watch-blackout'));assert.equal(t.api.position,80);t.frame(1800);assert.equal(starts,2);assert(t.api.gateOpened);assert(!t.nodes.muralWatchOverlay.innerHTML.includes('mural-watch-blackout'));assert(!/NaN|Infinity/.test(t.nodes.muralWatchOverlay.innerHTML));t.api.stop();
});

test('revisit surveillance introduction pauses BGM, clears red after a delay and starts watch after dialogue',async()=>{
 const store=new Map([['glassbeatSanctuaryRecordCheckpointV1','gate-open'],['rhythmGame',JSON.stringify({storyRead:{chapter6_episode9:true}})]]),t=setup(true,false,store);
 const spoken=[],audio=[],classes=new Set();let next,starts=0;
 t.nodes.muralView.classList={add:c=>classes.add(c),remove:c=>classes.delete(c)};
 t.context.SanctuaryAudio={suspend:()=>audio.push('stop'),resume:()=>audio.push('resume')};
 t.context.SanctuaryWatch={start(){starts++},stop(){}};
 t.context.SanctuaryRoomDialogue={say(speaker,lines){spoken.push({speaker,text:lines[0]});return new Promise(r=>next=r)},close(){next?.(false)}};
 const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
 t.api.open({fromCorridor:true});assert.equal(spoken.length,1);assert.equal(starts,0);
 next(true);await flush();assert(classes.has('mural-watch-red'));assert.deepEqual(audio,['stop']);
 assert.equal(spoken.length,1);assert(t.nodes.muralScene.innerHTML.includes('mural-watch-eye'));t.frame(350);await flush();assert.equal(spoken.length,2);next(true);await flush();t.frame(2200);await flush();assert(!classes.has('mural-watch-red'));assert.deepEqual(audio,['stop','resume']);
 for(let i=0;i<6;i++){next(true);await flush()}
 assert.equal(spoken.length,8);assert.equal(starts,1);assert.equal(JSON.parse(store.get('glassbeatSanctuaryMuralDialoguesV1')).watchIntro,true);t.api.stop();
});

test('passing the ceiling watcher stops surveillance and plays the six safe-area lines',async()=>{
 const store=new Map([['glassbeatSanctuaryRecordCheckpointV1','gate-open'],['glassbeatSanctuaryMuralDialoguesV1',JSON.stringify({watchIntro:true})],['rhythmGame',JSON.stringify({storyRead:{chapter6_episode9:true}})]]),t=setup(true,false,store);
 let options,stops=0,next;const spoken=[];
 t.context.SanctuaryWatch={start(o){options=o},stop(){stops++},reportMovement(){return false}};
 t.context.SanctuaryRoomDialogue={say(speaker,lines){spoken.push({speaker,text:lines[0]});return new Promise(r=>next=r)},close(){next?.(false)}};
 t.api.open({fromCorridor:true});assert(t.nodes.muralScene.innerHTML.includes('mural-watch-device'));assert.equal(options.safeZ,-2600);
 t.nodes.muralView.pointerdown({pointerId:1,clientX:400,clientY:300,pointerType:'mouse',button:0,target:{closest:()=>null}});
 for(let time=300;time<24000&&!spoken.length;time+=50)t.frame(time);
 assert(t.api.position<=-2600);assert.equal(stops,2);assert.equal(spoken.length,1);const position=t.api.position;t.frame(25000);assert.equal(t.api.position,position);
 for(let i=0;i<6;i++){next(true);for(let j=0;j<5;j++)await Promise.resolve()}
 assert.equal(spoken.length,6);assert(spoken[5].text.includes('先に進もう'));assert.equal(store.get('glassbeatSanctuaryWatchClearV1'),'complete');t.api.stop();const reload=setup(true,false,store);assert(reload.api.watchCleared);reload.api.open();assert.equal(reload.api.position,-3190);assert(reload.api.gateOpened);reload.api.stop();
});

test('cleared surveillance permits a distant door tap on later visits',()=>{
 const store=new Map([['glassbeatSanctuaryRecordCheckpointV1','gate-open'],['glassbeatSanctuaryWatchClearV1','complete'],['rhythmGame',JSON.stringify({storyRead:{chapter6_episode9:true}})]]),t=setup(true,true,store);let entered=0;t.context.SanctuaryRecordRoom={open(){entered++}};
 t.api.open({fromCorridor:true});assert.equal(t.api.position,80);assert(t.nodes.muralScene.innerHTML.includes('data-record-entry="true"'));t.nodes.muralView.click({target:{closest:s=>s==='[data-record-entry]'?{}:null}});assert.equal(entered,1);t.api.stop();
});
