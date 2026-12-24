const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('scripts/boss6-eyes.js','utf8');
function setup(fail=false){const nodes=[],draws=[],styles=[],images=[];const ctx={setTransform(){},clearRect(){},translate(){},scale(){},clip(){},save(){},restore(){},drawImage(...a){draws.push(a);}};const c={innerWidth:1280,innerHeight:720,console:{warn(){}},Image:class{set src(value){this.url=value;images.push(value);queueMicrotask(()=>fail?this.onerror():this.onload());}},Path2D:class{constructor(d){this.path=d;}},document:{createElement(){const n={width:0,height:0,style:{},setAttribute(){},getContext:()=>ctx};nodes.push(n);return n;},body:{appendChild(){}}}};vm.createContext(c);vm.runInContext(source,c);return{c,api:c.Boss6Eyes,nodes,draws,images};}
test('all three eyes make distinct quick glances with holds and return to neutral before the end',()=>{
 const {api}=setup();for(let eye=0;eye<3;eye++){assert.deepEqual(Array.from(api.sampleGaze(eye,0)),[0,0]);assert.deepEqual(Array.from(api.sampleGaze(eye,1)),[0,0]);for(let p=0;p<=1;p+=.01){const [x,y]=api.sampleGaze(eye,p);assert(Number.isFinite(x)&&Number.isFinite(y));assert(Math.abs(x)<=27&&Math.abs(y)<=10);}}
 assert.notDeepEqual(Array.from(api.sampleGaze(0,.3)),Array.from(api.sampleGaze(1,.3)));assert.deepEqual(Array.from(api.sampleGaze(0,.1)),Array.from(api.sampleGaze(0,.18)));assert.deepEqual(Array.from(api.sampleGaze(2,.99)),[0,0]);
});
test('only the three eye interiors render during the requested interval on a small cached canvas',async()=>{
 const t=setup();assert(await t.api.preload());assert.equal(t.images.length,4);await t.api.preload();assert.equal(t.images.length,4);t.api.update(999,1000,4000);assert.equal(t.nodes.length,0);t.api.update(1300,1000,4000);const n=t.nodes[0];assert.equal(n.width,672);assert.equal(n.height,270);assert.equal(n.style.display,'block');assert.equal(t.draws.length,6);assert.equal(n.style.opacity,'1');
 const before=t.draws.slice(-6).map(a=>a.slice(1));t.api.update(1300,1000,4000);assert.deepEqual(t.draws.slice(-6).map(a=>a.slice(1)),before);assert.equal(t.nodes.length,1);
 const old=n.style.left;t.c.innerWidth=600;t.c.innerHeight=900;t.api.update(1500,1000,4000);assert.notEqual(n.style.left,old);t.api.update(4000,1000,4000);assert.equal(n.style.display,'none');t.api.reset();assert.equal(n.style.display,'none');
});
test('an unavailable asset leaves the original background untouched',async()=>{const t=setup(true);assert.equal(await t.api.preload(),false);t.api.update(1500,1000,4000);assert.equal(t.nodes.length,0);});
test('game timing extends from measure 43 to the start of 78, uses chart offset and applies to regular boss6 too',()=>{
 const game=fs.readFileSync('game.js','utf8'),calls=[],updates=[],c={currentSong:'boss6',boss6EyeTiming:null,offset:25,getNoteTime:(m,d)=>{calls.push([m,[...d]]);return m*1000;},Boss6Eyes:{update:(...args)=>updates.push(args)}};vm.createContext(c);vm.runInContext(game.slice(game.indexOf('function updateBoss6EyeGaze('),game.indexOf('function resetBoss6LaneCut()')),c);c.updateBoss6EyeGaze(77000);c.updateBoss6EyeGaze(77500);assert.deepEqual(calls,[[43,[0,1]],[78,[0,1]],[46,[0,1]]]);assert.deepEqual(updates[0],[77000,43025,78025,3000]);c.currentSong='song54';c.updateBoss6EyeGaze(78000);assert.equal(updates.length,2);
});

test('longer eye sequences retain their quick three-measure glances and settle toward neutral at the end',async()=>{
 const t=setup();await t.api.preload();t.api.update(1300,1000,15000,3000);const first=t.draws.slice(-6).map(a=>a.slice(1));t.api.update(4300,1000,15000,3000);assert.deepEqual(t.draws.slice(-6).map(a=>a.slice(1)),first);t.api.update(14995,1000,15000,3000);const upper=t.draws.slice(-6)[1];assert(Math.abs(upper[5]-(837-165*.95/2))<1);t.api.update(15000,1000,15000,3000);assert.equal(t.nodes[0].style.display,'none');
});
