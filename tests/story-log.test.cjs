const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('story.js','utf8'),runtime=fs.readFileSync('story-log.js','utf8');
function setup(){const classes=new Set(),backdrop={style:{},classList:{add(k){classes.add(k)},remove(k){classes.delete(k)}}};let pending;const shown=[],c={document:{body:{classList:{add(k){classes.add(k)},remove(k){classes.delete(k)}}},getElementById:id=>id==='storyIntroImage'?{classList:{add(){},remove(){}}}:backdrop},window:{matchMedia:()=>({matches:true})},setTimeout:fn=>{fn()},SanctuaryRoomDialogue:{say(speaker,lines){shown.push({speaker,text:lines[0]});return new Promise(resolve=>pending=resolve)},saySystem(speaker,lines){shown.push({speaker,text:lines[0]});return new Promise(resolve=>pending=resolve)},close(){pending?.(false)}}};vm.createContext(c);vm.runInContext(runtime,c);const a=source.indexOf('function parseStoryScript('),b=source.indexOf('function updateStoryTextPosition(',a);vm.runInContext(source.slice(a,b),c);return{c,api:c.StoryLog,classes,shown,backdrop,next:async()=>{pending?.(true);await new Promise(resolve=>setImmediate(resolve))}};}
test('6-9 preserves page1 and page3, and only page2 becomes narrated character logs',()=>{
 const t=setup(),a=source.indexOf('"id": "chapter6_episode9"'),start=source.indexOf('script:\x60',a)+8,end=source.indexOf('\x60}',start),script=source.slice(start,end),steps=t.c.parseStoryScript(script),log=steps.find(s=>s.type==='log');
 assert.equal(steps[0].type,'text');assert(steps[0].text.includes('翌朝'));assert.equal(steps[1].command,'image:images/story/6-9.png');assert.equal(steps[2].type,'log');assert.equal(steps[3].type,'text');assert(steps[3].text.startsWith('透明な壁に両手をつき'));assert.equal(steps.filter(s=>s.type==='log').length,1);assert.equal(log.image,'images/story/6-9.png');assert(log.entries.length>=10);assert(log.entries.some(e=>e.speaker==='narration'));assert(log.entries.some(e=>e.speaker==='lyra'));assert.equal(log.entries.at(-1).text,'「カノン！！」');
});
test('unmarked scripts remain unchanged and log sections can span multiple pages',()=>{
 const t=setup();assert.deepEqual(Array.from(t.c.parseStoryScript('[one/two]'),s=>s.type+':'+s.text),['text:one\ntwo']);const steps=t.c.parseStoryScript('[normal]{log:start}[{speaker:breaka}hello][{speaker:narration}scene]{log:end}[normal again]');assert.deepEqual(Array.from(steps,s=>s.type),['text','log','log','text']);
});
test('log playback uses the shared portraits and narration, then restores normal reading',async()=>{
 const t=setup(),play=t.api.play({image:'images/story/6-9.png',entries:[{speaker:'narration',text:'scene'},{speaker:'breaka',text:'hello'},{speaker:'lyra',text:'answer'}]});assert(t.api.active);assert(t.classes.has('story-log-active'));assert.equal(t.shown[0].speaker,'');await t.next();assert.equal(t.shown[1].speaker,0);await t.next();assert.equal(t.shown[2].speaker,1);await t.next();assert.equal(await play,true);assert(!t.api.active);assert(!t.classes.has('story-log-active'));assert(!t.classes.has('visible'));
});
test('leaving mid-log closes dialogue without continuing stale narration',async()=>{
 const t=setup(),play=t.api.play({entries:[{speaker:'breaka',text:'one'},{speaker:'lyra',text:'two'}]});t.api.cancel();assert.equal(await play,false);assert.equal(t.shown.length,1);assert(!t.api.active);assert(!t.classes.has('story-log-active'));
});

test('advancing an illustration directly into logs skips the image fade-out',()=>{
 let shown=0;const c={isAdvancingStory:false,currentEpisodeIndex:0,introImageActive:true,introImageFading:false,currentLineIndex:1,getCurrentEpisode:()=>({}),getEpisodeSteps:()=>[{type:'text'},{type:'command'},{type:'log'}],showCurrentStep:()=>shown++,setTimeout(){throw Error('Unexpected image fade-out')}};vm.createContext(c);const a=source.indexOf('function advanceStoryPage()'),b=source.indexOf('readingOverlay.addEventListener',a);vm.runInContext(source.slice(a,b),c);assert.equal(c.advanceStoryPage(),true);assert.equal(c.currentLineIndex,2);assert.equal(c.introImageActive,false);assert.equal(shown,1);
});

test('image changes retain the previous illustration until the next image and cancellation clears it',async()=>{
 const t=setup(),play=t.api.play({image:'images/story/6-10B.png',entries:[{speaker:'breaka',text:'one'}]},{keepBackdrop:true});
 await t.next();assert.equal(await play,true);assert(t.classes.has('visible'));assert(!t.api.active);
 assert(t.backdrop.style.backgroundImage.includes('6-10B.png'));t.api.cancel();assert(!t.classes.has('visible'));
});

test('illustration source changes at zero opacity and fades in only after decoding',async()=>{
 const classes=new Set(['visible']),frames=[];let decoded,src,resetAtSource=false;
 const image={style:{},classList:{remove:k=>classes.delete(k),add:k=>classes.add(k)},offsetWidth:100,decode:()=>new Promise(r=>decoded=r),set src(value){src=value;resetAtSource=this.style.transition==='none'&&!classes.has('visible');}};
 const c={document:{getElementById:()=>image},storyLogRenderToken:1,introImageActive:false,introImageFading:false,storyText:{},updateReadingPrevButton(){},requestAnimationFrame:fn=>frames.push(fn),window:{matchMedia:()=>({matches:false})},setTimeout:fn=>{c.finish=fn;return 1},console};vm.createContext(c);
 vm.runInContext(source.slice(source.indexOf('async function showStoryImage('),source.indexOf('function closeEpisode()')),c);
 const task=c.showStoryImage('next.png');assert(resetAtSource);assert.equal(src,'next.png');assert(!classes.has('visible'));assert.equal(frames.length,0);decoded();await new Promise(resolve=>setImmediate(resolve));frames.shift()();assert(!classes.has('visible'));frames.shift()();assert(classes.has('visible'));assert(c.introImageFading);c.finish();assert.equal(await task,true);assert(!c.introImageFading);
});

test('6-11 fades after the Isabel question and keeps the flashback on black',async()=>{
 const t=setup(),a=source.indexOf('{title: "6-11"'),script=source.slice(a).split('script:\x60')[1].split('\x60}')[0];
 const steps=t.c.parseStoryScript(script),index=steps.findIndex(s=>s.type==='text'&&s.text.includes('どうして、イザベルはあそこにいるのだろう。'));
 assert.equal(steps[index+1].command,'scene:black:800');assert(steps[index+2].text.startsWith('私は、装置の傍らに立っていた'));assert(steps.some(step=>step.text?.includes('あの子が息を引き取った翌日')));assert(steps.at(-1).text.includes('最後の一音'));
 let finish,locked=false;const classes=new Set(),c={storyLogRenderToken:1,storyText:{textContent:'old'},StoryInputGuard:{begin(){locked=true},end(){locked=false}},document:{body:{classList:{add(...names){names.forEach(n=>classes.add(n))},remove(...names){names.forEach(n=>classes.delete(n))}}}},waitMs:()=>new Promise(r=>finish=r)};vm.createContext(c);vm.runInContext(source.slice(source.indexOf('async function runStoryCommand('),source.indexOf('let isAdvancingStory = false;')),c);
 const task=c.runStoryCommand('scene:black:800');assert(locked);assert(classes.has('story-scene-darkening'));finish();await task;assert(classes.has('story-scene-black'));assert(!classes.has('story-scene-darkening'));assert.equal(c.storyText.textContent,'');assert(!locked);
});

test('inline images split logs, preserve slash-separated image paths, and retain both sides of the transition',()=>{const t=setup();const steps=t.c.parseStoryScript('{log:start}[{speaker:narration}before\n{image:images/story/6-13B.png}\n{speaker:lyra}after]{log:end}');assert.deepEqual(Array.from(steps,x=>x.type),['log','command','log']);assert.equal(steps[0].entries[0].text,'before');assert.equal(steps[1].command,'image:images/story/6-13B.png');assert.equal(steps[2].image,'images/story/6-13B.png');assert.equal(steps[2].entries[0].speaker,'lyra');assert.equal(steps[2].entries[0].text,'after');});

test('the final 6-13 illustration escapes the reading overlay and fades above the previous log backdrop',async()=>{
const classes=new Set(['hidden']),frames=[],body={appendChild(img){img.parentNode=this;}},image={parentNode:{id:'readingOverlay'},style:{},classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)},decode:async()=>{},offsetWidth:100};let finish;
const c={document:{body,getElementById:()=>image},storyLogRenderToken:1,introImageActive:false,introImageFading:false,storyText:{},updateReadingPrevButton(){},requestAnimationFrame:fn=>frames.push(fn),window:{matchMedia:()=>({matches:false})},setTimeout:fn=>{finish=fn;return 1},console};vm.createContext(c);vm.runInContext(source.slice(source.indexOf('async function showStoryImage('),source.indexOf('function closeEpisode()')),c);const task=c.showStoryImage('images/story/6-13.png');await new Promise(resolve=>setImmediate(resolve));assert.equal(image.parentNode,body);assert.equal(image.src,'images/story/6-13.png');assert(!classes.has('visible'));assert(!classes.has('hidden'));frames.shift()();frames.shift()();assert(classes.has('visible'));assert(c.introImageFading);finish();assert.equal(await task,true);assert(!c.introImageFading);
});

test('inline BGM stop, wait, and play split dialogue cleanly without swallowing paths or changing speakers',()=>{const t=setup();const steps=t.c.parseStoryScript('{log:start}[{speaker:lyra}before{bgm:stop:1500}{wait:500}{bgm:play:sounds/4-11.mp3:0.45}{speaker:narration}after]{log:end}');assert.deepEqual(Array.from(steps,x=>x.type),['log','command','command','command','log']);assert.equal(steps[0].entries[0].text,'before');assert.equal(steps[0].entries[0].speaker,'lyra');assert.equal(steps[1].command,'bgm:stop:1500');assert.equal(steps[2].command,'wait:500');assert.equal(steps[3].command,'bgm:play:sounds/4-11.mp3:0.45');assert.equal(steps[4].entries[0].text,'after');assert.equal(steps[4].entries[0].speaker,'narration');});
