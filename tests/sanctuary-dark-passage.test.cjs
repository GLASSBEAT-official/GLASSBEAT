const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(){
 const nodes={},frames=new Map(),classes=new Set(),speeches=[],audio=[],events=[];let id=0,pending=null;
 for(const key of ['passageView','passageScene','passageReturn','passageLightWash','facilityPreparation','facilityUseTemporaryKeys','facilityKeepKeys','facilityAssistChoice','facilityAssistEnabled','facilityAssistText','facilityAssistEffects','facilitySkip','facilityDialogueSkip'])nodes[key]={style:{},dataset:{},hidden:false,innerHTML:'',addEventListener(k,fn){this[k]=fn}};
 class Audio{constructor(src){this.src=src;this.paused=true;audio.push(this)}play(){this.paused=false;events.push(this.src);return Promise.resolve()}pause(){this.paused=true}}
 function say(speaker,lines){speeches.push({speaker,text:lines[0]});return new Promise(resolve=>pending=resolve)}
 const c={Audio,console,performance:{now:()=>0},requestAnimationFrame(fn){frames.set(++id,fn);return id},cancelAnimationFrame:id=>frames.delete(id),document:{getElementById:id=>nodes[id],body:{classList:{add(...xs){xs.forEach(x=>classes.add(x))},remove(...xs){xs.forEach(x=>classes.delete(x))}}},addEventListener(){}},window:{matchMedia:()=>({matches:true}),addEventListener(){}},location:{href:'sanctuary.html'},showView:n=>events.push(n),SanctuaryRoomDialogue:{say,saySystem:say,close(){const done=pending;pending=null;done?.(false)}},SanctuaryAudio:{suspend(){events.push('suspend')},resume(){events.push('resume')}},SanctuaryRecordRoom:{open(){events.push('return')}}};
 vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-dark-passage.js'),'utf8'),c);
 return{c,nodes,classes,speeches,audio,events,api:c.SanctuaryDarkPassage,get waiting(){return!!pending},get frames(){return frames.size},async tick(){for(const [id,fn]of [...frames]){frames.delete(id);fn(120)}await new Promise(resolve=>setImmediate(resolve));},async next(){const done=pending;pending=null;done?.(true);await new Promise(resolve=>setImmediate(resolve));for(let i=0;i<6&&!pending&&frames.size;i++)await this.tick();}};
}
test('darkness, metal, BGM cut, fermata, lights and alarm occur in the supplied order',async()=>{
 const t=setup();t.api.open();await t.tick();assert(t.classes.has('dark-passage-log'));
 assert(t.nodes.passageScene.innerHTML.includes('class="facility-machinery" opacity="0"'));assert(!t.events.includes('suspend'));
 for(let i=0;i<7;i++)await t.next();assert.equal(t.speeches.at(-1).text,'「でも、何も見えないよ……。」');assert(!t.events.includes('suspend'));
 await t.next();assert(t.events.includes('suspend'));assert.equal(t.api.phase,'fermata');assert(t.nodes.passageScene.innerHTML.includes('class="facility-fermata" opacity="1"'));assert(t.nodes.passageScene.innerHTML.includes('class="facility-machinery" opacity="0"'));
 for(let i=0;i<5;i++)await t.next();assert.equal(t.speeches.at(-1).text,'「まぶしっ！」');assert(!t.classes.has('dark-passage-log'));assert(t.nodes.passageScene.innerHTML.includes('class="facility-machinery" opacity="1"'));
 for(let i=0;i<3;i++)await t.next();assert.equal(t.speeches.at(-1).text,'「……きっと、教団じゃないかしら。」');
 for(let i=0;i<8;i++)await t.next();assert.equal(t.speeches.at(-1).text,'「二人とも、静かに。まだ近くにいる。」');await t.next();assert.equal(t.speeches.at(-1).speaker,'警報');assert.equal(t.speeches.at(-1).text,'侵入者を確認。排除せよ。');assert.equal(t.api.phase,'alarm');
 for(let i=0;i<6;i++)await t.next();assert.equal(t.speeches.length,31);assert.equal(t.speeches.at(-1).text,'「う、うん！」');assert.equal(t.api.phase,'facility-preparation');assert.equal(t.c.location.href,'sanctuary.html');assert(!t.nodes.facilityPreparation.hidden);t.nodes.facilityUseTemporaryKeys.click();assert(t.events.includes('sounds/startsound.mp3'));assert.equal(t.c.location.href,'sanctuary.html');await t.tick();assert(t.c.location.href.includes('temporaryKeys=dfghj'));assert(t.c.location.href.includes('song=song48'));assert(t.c.location.href.includes('bulletChallenge=1'));assert(t.c.location.href.includes('room=facility'));assert(t.nodes.passageReturn.hidden);assert(!t.events.includes('resume'));assert(t.audio.every(a=>!a.loop||a.paused));assert(!/NaN|Infinity/.test(t.nodes.passageScene.innerHTML));
 t.api.stop();assert(t.events.includes('resume'));assert(t.audio.every(a=>a.paused));assert(!t.classes.has('facility-sequence'));
});
test('exiting during an effect cancels pending dialogue and restores BGM',async()=>{
 const t=setup();t.api.open();await t.tick();for(let i=0;i<8;i++)await t.next();assert(t.events.includes('suspend'));
 const count=t.speeches.length;t.api.stop();await t.tick();assert.equal(t.speeches.length,count);assert(!t.api.active);assert.equal(t.frames,0);assert(t.events.includes('resume'));assert(t.audio.every(a=>a.paused));
});

test('the red fermata is a jacket-inspired blade and spherical core in a low-angle composition',async()=>{
 const t=setup();t.api.open();await t.tick();for(let i=0;i<8;i++)await t.next();
 const svg=t.nodes.passageScene.innerHTML;
 assert(svg.includes('class="facility-fermata-volume" data-depth="90"'));
 for(const part of ['arch-front','arch-outer-depth','arch-inner-depth','arch-outer-bevel','arch-end','dot-front','dot-depth'])assert(svg.includes('data-surface="'+part+'"'));
 assert(svg.includes('facility-fermata-halo'));assert(svg.includes('#c21836'));assert(!svg.includes('<text'));assert(!/NaN|Infinity/.test(svg));
 t.api.stop();assert.equal(t.frames,0);
});

test('the smooth arch spans the upper half of the view rather than a small centered glyph',async()=>{
 const t=setup();t.api.open();await t.tick();for(let i=0;i<8;i++)await t.next();const svg=t.nodes.passageScene.innerHTML;
 assert(svg.includes('data-design="jacket-blade"'));assert(svg.includes('data-composition="low-angle-perspective"'));assert(svg.includes('data-structure="metal-rib"'));assert(svg.includes('data-structure="upper-claw"'));assert(svg.includes('data-projection="three-point"'));
 const points=[];for(const match of svg.matchAll(/<path d="([^"]+)"[^>]*data-surface="arch-front"/g)){
   const coords=match[1].match(/-?\d+(?:\.\d+)?/g).map(Number);for(let i=0;i<coords.length;i+=2)points.push([coords[i],coords[i+1]]);
 }
 assert(points.length>100);const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
 assert(Math.max(...xs)-Math.min(...xs)>650);assert(Math.min(...ys)<110);assert(Math.max(...ys)-Math.min(...ys)>260);
 assert(!/NaN|Infinity/.test(svg));t.api.stop();
});

test('facility assistance grows cumulatively with each later attempt and remains opt-in',async()=>{
 for(const failures of [0,1,2,3,4]){const t=setup();t.c.localStorage={getItem:key=>key==='glassbeatFacilityFailuresV1'?String(failures):null};t.api.open();await t.tick();for(let i=0;i<40&&t.waiting;i++)await t.next();assert.equal(t.nodes.facilityAssistChoice.hidden,failures<1);assert.equal(t.nodes.facilityAssistEnabled.checked,failures>=1);t.nodes.facilityAssistEnabled.checked=true;t.nodes.facilityKeepKeys.click();await t.tick();assert.equal(t.c.location.href.includes('facilityAssistLevel='+Math.min(3,failures)),failures>=1);if(failures>=1){assert(t.nodes.facilityAssistText.textContent.includes('レベル'+Math.min(3,failures)));}assert(t.audio.some(a=>a.src==='sounds/alert.mp3'));t.api.stop();}
});

test('first visit cannot skip; a completed intro enables top-right skipping on later visits',async()=>{
 const store=new Map(),storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
 const first=setup();first.c.localStorage=storage;first.api.open();assert(first.nodes.facilitySkip.hidden);await first.tick();for(let i=0;i<40&&first.waiting;i++)await first.next();assert.equal(store.get('glassbeatFacilityIntroSeenV1'),'complete');first.api.stop();
 const next=setup();next.c.localStorage=storage;next.api.open();assert.equal(next.nodes.facilitySkip.hidden,false);assert.equal(next.nodes.facilityDialogueSkip.hidden,false);await next.tick();const count=next.speeches.length;let stopped=false;next.nodes.facilityDialogueSkip.click({stopPropagation(){stopped=true},preventDefault(){}});assert(stopped);await next.tick();await next.tick();assert.equal(next.api.phase,'facility-preparation');assert.equal(next.nodes.facilityPreparation.hidden,false);assert.equal(next.nodes.facilitySkip.hidden,true);assert.equal(next.speeches.length,count);assert(next.audio.every(a=>a.paused));assert.equal(next.c.location.href,'sanctuary.html');next.api.stop();
});
test('an interrupted first visit does not enable skipping',async()=>{
 const t=setup();t.api.open();await t.tick();t.api.stop();t.api.open();assert(t.nodes.facilitySkip.hidden);assert(t.nodes.facilityDialogueSkip.hidden);t.api.stop();
});

test('reset clears intro-read and assist progress while preserving unrelated saves',async()=>{
 const store=new Map([['glassbeatFacilityIntroSeenV1','complete'],['glassbeatFacilityAttemptsV1','4'],['glassbeatFacilityFailuresV1','3'],['rhythmGame','keep']]),t=setup();t.c.localStorage={getItem:k=>store.get(k)||null,removeItem:k=>store.delete(k),setItem:(k,v)=>store.set(k,v)};
 t.api.open();assert.equal(t.nodes.facilitySkip.hidden,false);t.api.resetProgress();assert.equal(store.size,1);assert.equal(store.get('rhythmGame'),'keep');assert(t.nodes.facilitySkip.hidden);assert.equal(t.nodes.facilityAssistEnabled.checked,false);t.api.stop();t.api.open();assert(t.nodes.facilitySkip.hidden);await t.tick();for(let i=0;i<40&&t.waiting;i++)await t.next();assert(t.nodes.facilityAssistChoice.hidden);assert.equal(t.nodes.facilityAssistEnabled.checked,false);t.api.stop();
});

test('the exploration room can reuse exactly the original machine and fermata meshes',()=>{
 const t=setup(),model=t.api.createExplorationModel();assert(model.device.length>100);assert(model.device.some(f=>f.part==='spine'));assert(model.device.some(f=>f.part.includes('claw')));assert(model.symbol.some(f=>f.part==='arch-front'));assert(model.symbol.every(f=>f.points.every(p=>p.every(Number.isFinite))));
});
