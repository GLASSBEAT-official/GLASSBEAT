const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('scripts/sanctuary/sanctuary-watch.js','utf8');
function setup(position=80,random=()=>.5){let now=0,id=0,blocked=false;const frames=new Map(),classes=new Set(),sounds=[],hearts=[],bgm=[];class Audio{constructor(src){this.src=src}play(){(this.src==='sounds/heart.mp3'?hearts:sounds).push({src:this.src,time:now});return Promise.resolve()}pause(){}}
 const c={Math:Object.assign(Object.create(Math),{random}),Audio,console,document:{hidden:false},requestAnimationFrame:fn=>{frames.set(++id,fn);return id},cancelAnimationFrame:id=>frames.delete(id),SanctuaryAudio:{suspend:()=>bgm.push({event:'stop',time:now}),resume:()=>bgm.push({event:'resume',time:now})}};vm.createContext(c);vm.runInContext(source,c);const options={view:{classList:{toggle(k,on){if(on)classes.add(k);else classes.delete(k)}}},position:()=>position,blocked:()=>blocked};const tick=()=>{for(const [id,fn]of [...frames]){frames.delete(id);fn(now)}};c.SanctuaryWatch.start(options);tick();return{c,api:c.SanctuaryWatch,sounds,hearts,bgm,classes,advance(ms){for(let end=now+ms;now<end;){now+=Math.min(10,end-now);tick()}},set position(value){position=value},set blocked(value){blocked=value},get frames(){return frames.size}};}
test('equal 1-2-3 cues pause music and turn the whole corridor red only on 3, then repeat',()=>{
 const t=setup();t.advance(2800);assert.equal(t.sounds.length,1);assert.equal(t.api.count,1);assert.equal(t.classes.size,0);t.advance(450);assert.equal(t.sounds.length,2);assert.equal(t.api.count,2);t.advance(450);assert.equal(t.api.monitoring,true);assert(t.classes.has('mural-watch-red'));assert.equal(t.hearts.length,1);assert.deepEqual(t.sounds.map(x=>x.src),['sounds/crack3.mp3','sounds/crack3.mp3','sounds/crack2.mp3']);assert.equal(t.sounds[1].time-t.sounds[0].time,t.sounds[2].time-t.sounds[1].time);assert.deepEqual(t.bgm.map(x=>x.event),['stop']);t.advance(1800);assert.equal(t.api.phase,'advance');assert(!t.classes.has('mural-watch-red'));assert.deepEqual(t.bgm.map(x=>x.event),['stop','resume']);t.advance(2800);assert.equal(t.sounds.length,4);assert.equal(t.api.count,1);t.api.stop();assert.equal(t.frames,0);
});
test('deeper positions shorten each count interval but keep intervals equal within a set',()=>{
 const t=setup(-2692);t.advance(2800);assert.equal(t.api.interval,225);t.position=80;t.advance(225);t.advance(225);assert.equal(t.sounds[1].time-t.sounds[0].time,225);assert.equal(t.sounds[2].time-t.sounds[1].time,225);t.api.stop();
});
test('blocked gameplay freezes the sequence; leaving or reaching the far door restores BGM',()=>{
 const t=setup();t.blocked=true;t.advance(5000);assert.equal(t.sounds.length,0);t.blocked=false;t.advance(3700);assert(t.api.monitoring);t.api.stop();assert(!t.classes.has('mural-watch-red'));assert.equal(t.bgm.at(-1).event,'resume');t.advance(5000);assert.equal(t.sounds.length,3);
 const end=setup();end.advance(3700);end.position=-3000;end.advance(10);assert.equal(end.api.phase,'idle');assert.equal(end.bgm.at(-1).event,'resume');assert.equal(end.frames,0);
});

test('surveillance catches real movement once, but not stationary input or safe movement',()=>{
 const t=setup();assert.equal(t.api.reportMovement(80,79),false);t.advance(3700);assert.equal(t.api.reportMovement(80,79),false);t.advance(190);assert.equal(t.api.reportMovement(80,79),false);t.advance(10);assert.equal(t.api.reportMovement(80,80),false);assert.equal(t.api.reportMovement(80,79),true);assert.equal(t.sounds.at(-1).src,'sounds/gameover.mp3');assert.equal(t.api.phase,'caught');assert.equal(t.frames,0);assert.equal(t.api.reportMovement(79,78),false);t.api.stop();assert.equal(t.bgm.at(-1).event,'resume');
});

test('safe interval is bounded and sampled again for each surveillance cycle',()=>{
 let draws=0;const t=setup(80,()=>draws++===0?0:1);
 t.advance(2190);assert.equal(t.sounds.length,0);t.advance(10);assert.equal(t.sounds[0].time,2200);
 t.advance(900);assert(t.api.monitoring);t.advance(1800);assert.equal(t.api.phase,'advance');
 t.advance(3390);assert.equal(t.sounds.length,3);t.advance(10);assert.equal(t.sounds.length,4);
 assert.equal(t.sounds[3].time-t.bgm.find(x=>x.event==='resume').time,3400);assert.equal(draws,2);t.api.stop();
});
