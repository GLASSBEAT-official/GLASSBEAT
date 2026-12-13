const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const data=require('../scripts/sanctuary/sanctuary-midboss-data.js');
function setup(saved=''){
 const nodes={},timers=new Map(),events=[],keys={};let id=0,value=saved;
 function element(){const classes=new Set();return{hidden:false,disabled:false,style:{},classList:{add(...xs){xs.forEach(x=>classes.add(x))},remove(...xs){xs.forEach(x=>classes.delete(x))},contains:x=>classes.has(x)},addEventListener(type,fn){this[type]=fn},setAttribute(){}};}
 for(const name of ['midbossView','midbossStage','midbossInscription','midbossMusic','midbossChallenge','midbossParticles','sanctuaryBack'])nodes[name]=element();
 const paragraphs=[element(),element()];nodes.midbossInscription.querySelectorAll=()=>paragraphs;
 const c={sessionStorage:{removeItem(){}},SanctuaryMidbossData:data,document:{getElementById:id=>nodes[id]},window:{matchMedia:()=>({matches:true}),addEventListener:(type,fn)=>keys[type]=fn},localStorage:{getItem:k=>k==='glassbeatSanctuaryDifficultyV1'?'expert':k==='glassbeatSanctuaryMidbossV1'?value:null,setItem:(k,v)=>{if(k==='glassbeatSanctuaryMidbossV1')value=v},removeItem:k=>{if(k==='glassbeatSanctuaryMidbossV1')value=''}},console,setTimeout(fn){timers.set(++id,fn);return id},clearTimeout:id=>timers.delete(id),showView:view=>events.push({view}),SanctuaryAudio:{solvePuzzle(){events.push({puzzleSound:true})},playNoesisIntro(){events.push({noesisIntro:true,awakened:nodes.midbossView.classList.contains('midboss-awakened')})},stopNoesisIntro(){}},SanctuaryRoomDialogue:{async say(speaker,lines){events.push({speaker,lines,close:nodes.midbossView.classList.contains('midboss-close'),awakened:nodes.midbossView.classList.contains('midboss-awakened'),inscription:!nodes.midbossInscription.hidden,trial:nodes.midbossView.classList.contains('midboss-trial')});return true},close(){}},SanctuaryStory:{async play(episode){events.push({story:episode});return{completed:true}}},SanctuaryEntryTransition:{active:false,run({move,onArrive}){move?.(1);onArrive();}},SanctuaryBeyond:{show(){events.push({return:true})}}};
 vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-midboss.js'),'utf8'),c);
 return{context:c,api:c.SanctuaryMidboss,nodes,paragraphs,events,keys,get saved(){return value},async drain(){for(let i=0;i<180;i++){const entry=timers.entries().next().value;if(entry){timers.delete(entry[0]);entry[1]();}await Promise.resolve();await Promise.resolve();}}};
}
test('the supplied pre-performance dialogue plays in order with approach, light, inscription and shake cues',async()=>{
 const t=setup(),open=t.api.open();await t.drain();await open;
 const spoken=t.events.filter(e=>e.speaker!==undefined);
 assert.deepEqual(spoken.map(e=>[e.speaker,e.lines[0]]),data.before.filter(s=>s.type==='say').map(s=>[s.speaker,'「'+s.text+'」']));
 assert(spoken.find(s=>s.lines[0].includes('あれ？')).close);
 assert(spoken.find(s=>s.lines[0].includes('わっ！')).awakened);
 const cue=t.events.findIndex(e=>e.noesisIntro);
 assert.equal(t.events.filter(e=>e.noesisIntro).length,1);assert(t.events[cue].awakened);
 assert(t.events[cue-1].lines[0].includes('どこかで聞いたことがあるような'));
 assert(t.events[cue+1].lines[0].includes('わっ！'));
 assert(spoken.find(s=>s.lines[0].includes('歌で、力を示す')).inscription);
 assert(spoken.find(s=>s.lines[0].includes('すごい音')).trial);
 const puzzleCue=t.events.findIndex(e=>e.puzzleSound);
 assert.equal(t.events.filter(e=>e.puzzleSound).length,1);
 assert(t.events[puzzleCue-1].lines[0].includes('この仕組みが鳴らしていたのかも'));
 assert(t.events[puzzleCue+1].lines[0].includes('すごい音'));
 assert.equal(t.paragraphs[0].textContent,'この譜を求める者よ。');assert.equal(t.paragraphs[1].textContent,'歌をもって、汝の力を示せ。');
 assert.equal(t.api.phase,'waiting');assert.equal(t.saved,'waiting');assert(t.nodes.midbossChallenge.disabled);assert(!t.api.completed);
});
test('a successful performance returns to the room and plays 6-7 instead of dialogue logs',async()=>{
 const t=setup('waiting');await t.api.open();let request;
 t.api.setPlayer(async value=>{request=value;return{completed:true}});assert(!t.nodes.midbossChallenge.disabled);
 const play=t.nodes.midbossChallenge.click();await t.drain();await play;
 assert.equal(request.song,'Noesis');assert.equal(request.difficulty,'expert');
 const spoken=t.events.filter(e=>e.speaker!==undefined);
 assert.equal(spoken.length,0);assert.deepEqual(t.events.filter(e=>e.story).map(e=>e.story),['chapter6_episode7']);
 assert(t.api.completed);assert.equal(t.saved,'complete');assert(t.nodes.midbossMusic.hidden);assert(t.nodes.midbossView.classList.contains('midboss-anomaly'));assert(t.nodes.midbossInscription.hidden);assert(t.nodes.midbossView.classList.contains('midboss-score-taken'));assert.equal(t.api.phase,'complete');assert(!t.events.some(e=>e.return));assert.equal(t.nodes.sanctuaryBack.tabIndex,0);t.api.returnToJunction();assert(t.events.at(-1).return);
});
test('Ctrl+Shift+Enter previews the post-performance event without launching music',async()=>{
 const t=setup('waiting');await t.api.open();let prevented=false;
 t.keys.keydown({ctrlKey:true,shiftKey:true,code:'Enter',preventDefault(){prevented=true},stopImmediatePropagation(){}});
 await t.drain();assert(prevented);assert(t.api.completed);
});
test('reset during an effect prevents later dialogue and removes the event progress',async()=>{
 const t=setup(),open=t.api.open();await Promise.resolve();await Promise.resolve();t.api.reset();await t.drain();await open;
 assert(!t.api.completed);assert.equal(t.saved,'');assert.equal(t.api.phase,'idle');assert(!t.events.some(e=>e.lines?.[0].includes('わっ！')));
});

test('the final dialogue advances directly to the installed song player without an extra challenge tap',async()=>{
 const t=setup();let launched=0;t.api.setPlayer(async()=>{launched++;return{navigating:true}});
 const open=t.api.open();await t.drain();await open;
 assert.equal(launched,1);assert.equal(t.api.phase,'playing');assert(t.nodes.midbossMusic.hidden);
 assert.equal(t.events.filter(e=>e.speaker!==undefined).at(-1).lines[0],'「'+data.before.filter(step=>step.type==='say').at(-1).text+'」');
});

test('returning is blocked throughout the first event and while launching',async()=>{
 const t=setup(),open=t.api.open();
 assert(t.nodes.midbossView.classList.contains('midboss-return-locked'));assert.equal(t.nodes.sanctuaryBack.tabIndex,0);
 t.api.returnToJunction();assert(!t.events.some(e=>e.return));
 await t.drain();await open;
 assert(!t.nodes.midbossView.classList.contains('midboss-return-locked'));
 t.api.setPlayer(async()=>({navigating:true}));await t.api.startPerformance();
 assert(t.nodes.midbossView.classList.contains('midboss-return-locked'));t.api.returnToJunction();assert(!t.events.some(e=>e.return));
});
test('completed visits hide and disable the challenge and retain the anomalous light',async()=>{
 const t=setup('complete');let starts=0;t.api.setPlayer(async()=>{starts++;return{navigating:true}});await t.api.open();
 assert.equal(t.api.phase,'complete');assert.equal(t.nodes.midbossMusic.hidden,true);assert.equal(t.nodes.midbossChallenge.disabled,true);
 assert(t.nodes.midbossView.classList.contains('midboss-anomaly'));assert(t.nodes.midbossView.classList.contains('midboss-score-taken'));
 assert(!t.events.some(e=>e.speaker!==undefined));assert.equal(t.nodes.sanctuaryBack.tabIndex,0);
 await t.nodes.midbossChallenge.click();assert.equal(starts,0);assert.equal(t.saved,'complete');
});

test('successful game returns replay 6-7, including subsequent challenges, without the initial event',async()=>{
 for(const saved of ['waiting','complete']){
  const t=setup(saved),open=t.api.open({resumeCompleted:true});await t.drain();await open;
  assert.deepEqual(t.events.filter(e=>e.story).map(e=>e.story),['chapter6_episode7']);
  assert(!t.events.some(e=>e.speaker!==undefined));assert(t.api.completed);assert.equal(t.api.phase,'complete');assert(!t.events.some(e=>e.return));assert.equal(t.nodes.sanctuaryBack.tabIndex,0);t.api.returnToJunction();assert(t.events.at(-1).return);
 }
});

test('tapping the entrance exits but dragging across it does not',async()=>{
 const t=setup('complete');await t.api.open();
 const target={closest:selector=>selector==='.midboss-exit-target'};
 t.nodes.midbossView.click({target});assert(t.events.some(e=>e.return));
 const u=setup('complete');await u.api.open();
 u.nodes.midbossView.setPointerCapture=()=>{};
 u.nodes.midbossView.hasPointerCapture=()=>false;
 u.nodes.midbossView.pointerdown({pointerId:1,clientX:0,clientY:0,target:{closest:()=>false}});
 u.nodes.midbossView.pointermove({pointerId:1,clientX:50,clientY:0});
 u.nodes.midbossView.pointerup({pointerId:1});u.nodes.midbossView.click({target});
 assert(!u.events.some(e=>e.return));
});

test('a persisted Noesis performance resumes its post-song event after the return marker is consumed',async()=>{const t=setup('waiting');const get=t.context.localStorage.getItem;t.context.localStorage.getItem=k=>k==='glassbeatSanctuaryNoesisPerformanceV1'?'complete':get(k);const task=t.api.open();await t.drain();await task;assert(t.events.some(e=>e.story==='chapter6_episode7'));assert.equal(t.saved,'complete');assert.equal(t.api.completed,true);});
