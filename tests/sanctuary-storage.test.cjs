const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('storage renders from a fixed entrance viewpoint and only rotates',()=>{
 const frames=new Map(),events={},viewEvents={};let id=0,draws=0,shown;
 const ctx=new Proxy({createRadialGradient(){return{addColorStop(){}}},fill(){draws++},moveTo(x,y){assert(Number.isFinite(x)&&Number.isFinite(y))},lineTo(x,y){assert(Number.isFinite(x)&&Number.isFinite(y))}},{get(o,k){return o[k]||(()=>{})},set(o,k,v){o[k]=v;return true}});
 const view={clientWidth:1280,clientHeight:720,addEventListener(k,f){viewEvents[k]=f},querySelectorAll(){return []},setPointerCapture(){}},canvas={getContext(){return ctx},getBoundingClientRect(){return{left:0,top:0,width:1280,height:720}}},exit={addEventListener(){}};
 const c={console,document:{getElementById(k){return k==='storageView'?view:k==='storageScene'?canvas:exit}},addEventListener(k,f){events[k]=f},performance:{now:()=>0},requestAnimationFrame(f){frames.set(++id,f);return id},cancelAnimationFrame(k){frames.delete(k)},showView(k){shown=k}};
 vm.createContext(c);vm.runInContext(fs.readFileSync('scripts/sanctuary/sanctuary-storage.js','utf8'),c);c.SanctuaryStorage.open();assert.equal(shown,'storage');assert(draws>100);
 const tick=t=>{for(const [id,f]of [...frames]){frames.delete(id);f(t)}};
 const initial=c.SanctuaryStorage.camera;events.keydown({code:'KeyW',preventDefault(){}});for(let i=1;i<10;i++)tick(i*50);assert.equal(c.SanctuaryStorage.camera.x,initial.x);assert.equal(c.SanctuaryStorage.camera.z,initial.z);events.keydown({code:'ArrowRight',preventDefault(){}});tick(550);assert.notEqual(c.SanctuaryStorage.camera.yaw,initial.yaw);assert.equal(c.SanctuaryStorage.camera.x,initial.x);
 for(let i=12;i<110;i++)tick(i*50);assert.equal(c.SanctuaryStorage.camera.x,initial.x);assert.equal(c.SanctuaryStorage.camera.z,initial.z);events.blur();const before=c.SanctuaryStorage.camera.x;tick(21000);assert.equal(c.SanctuaryStorage.camera.x,before);c.SanctuaryStorage.stop();assert.equal(frames.size,0);
 let returned=0,transition=0;c.SanctuaryRecordRoom={open(o){assert.equal(o.explore,true);returned++}};c.SanctuaryEntryTransition={run(o){transition++;o.turn(1);o.move(1);o.onArrive()}};
 c.SanctuaryStorage.open();
 viewEvents.pointerdown({pointerId:1,clientX:100,clientY:360});viewEvents.pointerup({pointerId:1,clientX:640,clientY:360});assert.equal(returned,0);
 viewEvents.pointerdown({pointerId:2,clientX:0,clientY:360});viewEvents.pointermove({pointerId:2,clientX:Math.PI/.005,clientY:360});viewEvents.pointerup({pointerId:2,clientX:640,clientY:360});assert.equal(returned,0);
 viewEvents.pointerdown({pointerId:3,clientX:640,clientY:360});viewEvents.pointerup({pointerId:3,clientX:640,clientY:360});assert.equal(returned,1);assert.equal(transition,1);assert.equal(frames.size,0);
 c.SanctuaryStorage.open({from:'security'});assert.equal(c.SanctuaryStorage.camera.yaw,-Math.PI/2);assert.equal(c.SanctuaryStorage.camera.x,1080);c.SanctuaryStorage.stop();
 c.SanctuaryStorage.open({from:'crystal'});assert.equal(c.SanctuaryStorage.camera.yaw,Math.PI/2);assert.equal(c.SanctuaryStorage.camera.x,-1080);c.SanctuaryStorage.stop();
});

test('all five completed inspections trigger the researcher scene, sound fades and crouching camera',async()=>{
 const frames=new Map(),store=new Map([['glassbeatSanctuaryStorageIntroV1','complete']]),spoken=[],audio=[];let id=0,next,now=0;
 const ctx=new Proxy({createRadialGradient(){return{addColorStop(){}}}},{get(o,k){return o[k]||(()=>{})},set(o,k,v){o[k]=v;return true}});
 const node={clientWidth:1280,clientHeight:720,innerHTML:'',addEventListener(){},getContext(){return ctx}};
 class Audio{constructor(src){this.src=src;audio.push(this)}play(){this.playing=true;return Promise.resolve()}pause(){this.playing=false}}
 const say=(speaker,lines)=>{spoken.push({speaker,text:lines[0]});return new Promise(r=>next=r)};
 const c={Audio,console,setInterval,clearInterval,setTimeout,clearTimeout,document:{getElementById(){return node}},addEventListener(){},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},performance:{now:()=>now},requestAnimationFrame:f=>{frames.set(++id,f);return id},cancelAnimationFrame:id=>frames.delete(id),showView(){},SanctuaryRoomDialogue:{say,saySystem:say,close(){next?.(false)}}};
 vm.createContext(c);const source=fs.readFileSync('scripts/sanctuary/sanctuary-storage.js','utf8').replace('  build();geometry=', '  root.inspections=[inspectCrate,inspectFlag,inspectLedger,inspectTrolley,inspectFestivalProps];build();geometry=');vm.runInContext(source,c);c.SanctuaryStorage.open();
 const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
 for(const [index,count]of [1,3,3,6,3].entries()){
   c.inspections[index]();for(let i=0;i<count;i++){next(true);await flush()}
   assert.equal(JSON.parse(store.get('glassbeatSanctuaryStorageInvestigationV1')).read.length,index+1);
 }
 assert(!spoken.at(-1).text.includes('手がかり'));now=1000;for(const [id,f]of [...frames]){frames.delete(id);f(now)}await flush();assert(spoken.at(-1).text.includes('手がかり'));assert.equal(c.SanctuaryStorage.camera.yaw,Math.PI/2);
 for(let i=0;i<50&&!JSON.parse(store.get('glassbeatSanctuaryStorageInvestigationV1')).nightRead;i++){
   next(true);await flush();
   for(let j=0;j<2;j++){now+=1600;for(const [id,f]of [...frames]){frames.delete(id);f(now)}await flush()}
 }
 assert.equal(JSON.parse(store.get('glassbeatSanctuaryStorageInvestigationV1')).complete,true);assert.equal(JSON.parse(store.get('glassbeatSanctuaryStorageInvestigationV1')).nightRead,true);assert.equal(c.SanctuaryStorage.camera.veil,0);assert(spoken.some(s=>s.text==='数時間後。'));assert.equal(store.get('glassbeatSanctuaryFlashlightV1'),'owned');assert(c.SanctuaryStorage.hasFlashlight);assert.equal(c.SanctuaryStorage.camera.y,170);assert.equal(c.SanctuaryStorage.camera.x,0);assert.equal(c.SanctuaryStorage.camera.z,0);assert(audio.some(a=>a.src==='sounds/walk.mp3'));assert(audio.every(a=>!a.playing));assert(spoken.some(s=>s.text.includes('今日はもう休もう')));c.SanctuaryStorage.stop();assert.equal(frames.size,0);
});
