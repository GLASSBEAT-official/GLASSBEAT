const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(){
 const frames=new Map(),events=[],handlers={},view={},hint={};let time=0,id=0,plays=0;
 view.addEventListener=(name,fn)=>view[name]=fn;
 class Audio{constructor(src){events.push(src)}play(){plays++;return Promise.resolve()}pause(){}}
 const c={Audio,console,performance:{now:()=>time},requestAnimationFrame(fn){frames.set(++id,fn);return id},cancelAnimationFrame:id=>frames.delete(id),document:{getElementById:id=>id==='muralView'?view:hint,addEventListener(n,fn){handlers[n]=fn}},window:{addEventListener(n,fn){handlers[n]=fn}},SanctuaryMural:{faceGate(){events.push('face')},setGateWave:p=>events.push({wave:p}),resetGateSong(){events.push('reset')},resonateGate:n=>events.push({charge:n}),async openGate(){events.push('open')},async failGateSong(){events.push('fail')}},SanctuaryAudio:{suspend(){events.push("suspend")},resume(){events.push("resume")}}};
 vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-gate-rhythm.js'),'utf8'),c);
 return{c,events,frames,api:c.SanctuaryGateRhythm,get plays(){return plays},frame(t){time=t;for(const [id,fn]of [...frames]){frames.delete(id);fn()}},tap(){view.pointerdown({target:{closest:()=>null},preventDefault(){}})},space(){handlers.keydown({code:'Space',preventDefault(){},stopPropagation(){}})}};
}
test('the expanding wave reaches its target on beat and five hits each play the success sound',async()=>{
 const t=setup();t.api.show();assert(t.api.active);t.frame(600);assert.equal(t.events.at(-1).wave,0);
 t.frame(1800);assert.equal(t.events.at(-1).wave,1);t.tap();
 for(let i=1;i<5;i++){t.frame(1800+i*2000+80);t.space();}
 await new Promise(resolve=>setImmediate(resolve));assert.equal(t.plays,5);assert(!t.events.includes("suspend"));assert(!t.events.includes("resume"));
 assert.deepEqual(t.events.filter(e=>e.charge).map(e=>e.charge),[1,2,3,4,5]);assert(t.events.includes('open'));assert(!t.api.visible);
 assert(t.events.includes('sounds/piece.mp3'));
});
test('early input resets and automatically restarts without opening',async()=>{
 const t=setup();t.api.show();t.frame(1000);t.tap();assert(t.events.includes('fail'));
 await new Promise(resolve=>setImmediate(resolve));assert(t.api.active);assert.equal(t.events.filter(e=>e==='reset').length,2);assert.equal(t.plays,0);assert(!t.events.includes('open'));
});
test('a missed beat restarts and hide cancels pending retry',async()=>{
 const t=setup();let finish;t.c.SanctuaryMural.failGateSong=()=>new Promise(resolve=>finish=resolve);
 t.api.show();t.frame(1961);assert(!t.api.active);t.api.hide();finish();await new Promise(resolve=>setImmediate(resolve));assert(!t.api.visible);assert(!t.api.active);assert.equal(t.frames.size,0);
});
