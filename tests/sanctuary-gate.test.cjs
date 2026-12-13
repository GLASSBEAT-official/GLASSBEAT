const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
function setup(){
 const classes=()=>{const values=new Set();return{add:x=>values.add(x),remove:x=>values.delete(x),contains:x=>values.has(x)}};
 const svg={innerHTML:'<path class="seal"/>',insertAdjacentHTML(position,html){this.innerHTML+=html;}};
 const hint={hidden:false};
 const gate={classList:classes(),querySelector:()=>svg};
 const veil={classList:classes()},world={style:{transform:"translateZ(420px) rotateX(-3deg) rotateY(288deg)"}},body={classList:classes()};
 const timers=new Map(),events=[];let id=0,now=0,resolveStory;
 const c={document:{getElementById:id=>({greatGate:gate,entryVeil:veil,hallWorld:world,hallHint:hint}[id]),body},window:{matchMedia:()=>({matches:false}),addEventListener(){}},SanctuaryAudio:{openBigDoor(){events.push('sound')}},SanctuaryBeyond:{show(){events.push('pedestal')},freezeIntroCamera(){events.push('camera-stop')},async finishIntro(){events.push('lyra')},abortIntro(){events.push('cancel-intro')}},SanctuaryStory:{play(episode){events.push(episode);return new Promise(resolve=>resolveStory=resolve)}},showView:v=>events.push(v),rotateHall:()=>events.push('rotate'),setTimeout(f,ms){timers.set(++id,{f,ms:now+ms});return id},clearTimeout:id=>timers.delete(id)};
 c.SanctuaryEntryTransition={active:false,cancel(){},run({move,onArrive}){events.push('entry');move?.(1);onArrive?.();return true;}};
 vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-gate.js'),'utf8'),c);
 return{c,gate,veil,world,svg,events,timers,async advance(ms){while(true){const entry=[...timers].filter(([,t])=>t.ms<=ms).sort((a,b)=>a[1].ms-b[1].ms)[0];if(!entry)break;now=entry[1].ms;timers.delete(entry[0]);entry[1].f();await Promise.resolve();}now=ms;await Promise.resolve()},finish(){resolveStory({completed:true});}};
}
test('the gate opens slowly and enters before playing chapter 6-6 once',async()=>{
 const t=setup();t.c.SanctuaryGate.open();t.c.SanctuaryGate.open();assert.equal(t.c.document.getElementById('hallHint').hidden,true);
 assert.equal(t.events.filter(x=>x==='sound').length,1);
 await t.advance(500);assert(t.gate.classList.contains('gate-open'));
 assert(!t.events.includes('chapter6_episode6'));
 await t.advance(4300);assert.equal(t.world.style.transform,'translateZ(1090px) rotateX(-3deg) rotateY(288deg)');
 const enteredView=t.world.style.transform;
 await t.advance(6500);assert.equal(t.events.at(-1),'chapter6_episode6');
 assert(!t.events.includes('beyond'));assert(!t.events.includes('rotate'));
 assert.equal(t.world.style.transform,enteredView);assert(!t.veil.classList.contains('covered'));
 assert(t.c.SanctuaryGate.active);t.finish();await new Promise(resolve=>setImmediate(resolve));
 assert(!t.c.SanctuaryGate.active);assert(!t.veil.classList.contains('covered'));
 assert(t.gate.classList.contains('gate-open'));assert.equal(t.world.style.transform,enteredView);assert(!t.events.includes('rotate'));
});
test('reset cancels the gate sequence before a story can start',async()=>{
 const t=setup();t.c.SanctuaryGate.open();t.c.SanctuaryGate.cancel();await t.advance(7000);
 assert.equal(t.timers.size,0);assert(!t.events.includes('chapter6_episode6'));
});
test('story list uses ordinary sequential columns and embedded completion precedes event exits',()=>{
 const source=fs.readFileSync(require.resolve('../story.js'),'utf8');
 const render=source.slice(source.indexOf('function renderEpisodes()'),source.indexOf('function parseStoryScript('));
 assert(!render.includes('episodeBranch'));assert(render.includes('index % 7 === 0'));
 const finish=source.slice(source.indexOf('  markEpisodeRead();'),source.indexOf('function runChapter5EyeClose()'));
 assert(finish.indexOf('finishSanctuaryStory(true)')<finish.indexOf('chapter1_episode6'));
});

test('returning to the hall clears movement transitions and reentry skips story playback',async()=>{
 const t=setup();t.c.SanctuaryGate.open();await t.advance(6500);t.finish();await new Promise(resolve=>setImmediate(resolve));
 assert(t.c.SanctuaryGate.opened);t.c.SanctuaryGate.leave();
 assert.equal(t.world.style.transition,'none');
 const stories=t.events.filter(x=>x==='chapter6_episode6').length;
 t.c.SanctuaryGate.open();
 assert.equal(t.events.at(-1),'pedestal');assert.equal(t.events.filter(x=>x==='chapter6_episode6').length,stories);assert(!t.c.SanctuaryGate.active);
});

test('the pedestal is shown before the delayed story, and Lyra follows its completion',async()=>{
 const t=setup();t.c.SanctuaryGate.open();await t.advance(4300);
 assert(t.events.includes('pedestal'));assert(!t.events.includes('chapter6_episode6'));
 await t.advance(6299);assert(!t.events.includes('chapter6_episode6'));
 await t.advance(6300);assert(t.events.includes('chapter6_episode6'));assert(t.events.indexOf('camera-stop')<t.events.indexOf('chapter6_episode6'));assert(!t.events.includes('lyra'));
 t.finish();await new Promise(resolve=>setImmediate(resolve));
 assert(t.events.indexOf('pedestal')<t.events.indexOf('chapter6_episode6'));
 assert(t.events.indexOf('chapter6_episode6')<t.events.indexOf('lyra'));
});
test('reset during 6-6 cannot reopen the gate or trigger the follow-up conversation',async()=>{
 const t=setup();t.c.SanctuaryGate.open();await t.advance(6500);t.c.SanctuaryGate.cancel();
 t.finish();await new Promise(resolve=>setImmediate(resolve));
 assert(!t.c.SanctuaryGate.opened);assert(!t.events.includes('lyra'));
});

test('the opened gate reveals a blurred corridor behind the moving leaves',()=>{
 const t=setup(),html=t.svg.innerHTML;
 assert(html.includes('gateCorridorBlur'));assert(html.includes('feGaussianBlur'));
 assert(html.indexOf('class="gate-corridor-preview"')<html.indexOf('class="gate-sliding-panels"'));
 assert(html.includes('class="gate-corridor-preview" clip-path="url(#gateAperture)"'));
});
