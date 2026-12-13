const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup({flashlight=true,store=new Map(),deviceKey=false,realMachine=false}={}){
 const nodes={},events={},frames=new Map(),spoken=[],savedKeys=new Set(deviceKey?['device']:[]);let id=0,next,models=0;
 for(const name of ['performanceLabView','performanceLabScene','performanceLabHint','performanceLabKeys','performanceLabDocument','performanceLabDocumentTitle','performanceLabDocumentBody','performanceLabDocumentClose'])nodes[name]={style:{},innerHTML:'',dataset:{},textContent:'',open:false,hidden:false,addEventListener(k,f){this[k]=f},getBoundingClientRect(){return{left:0,top:0,width:1000,height:700}},setPointerCapture(){},showModal(){this.open=true},close(){this.open=false},focus(){}};
 const say=(speaker,lines)=>{spoken.push({speaker,text:lines[0]});return new Promise(r=>next=r)};
 const c={console,performance:{now:()=>900},document:{getElementById:id=>nodes[id]},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},addEventListener(k,f){events[k]=f},requestAnimationFrame:f=>{frames.set(++id,f);return id},cancelAnimationFrame:id=>frames.delete(id),showView(){},SanctuaryStorage:{hasFlashlight:flashlight},SanctuaryRoomDialogue:{say,saySystem:say,close(){next?.(false)}},SanctuaryAuth:{has:k=>savedKeys.has(k),collect(k){if(savedKeys.has(k))return false;savedKeys.add(k);return true},close(){}},SanctuaryDarkPassage:{createExplorationModel(){models++;return{device:[{points:[[-100,0,100],[100,0,100],[100,400,100]],color:'#60706a',part:'original-device'}],symbol:[]}}}};
 vm.createContext(c);
 if(realMachine){
   for(const name of ['passageView','passageScene','passageReturn','passageLightWash','facilityPreparation','facilityUseTemporaryKeys','facilityKeepKeys','facilityAssistChoice','facilityAssistEnabled','facilityAssistText','facilityAssistEffects','facilitySkip','facilityDialogueSkip'])nodes[name]={style:{},dataset:{},hidden:false,innerHTML:'',addEventListener(){}};
   c.Audio=class{addEventListener(){}pause(){}play(){return Promise.resolve()}};c.window={matchMedia:()=>({matches:true}),addEventListener(){}};c.document.addEventListener=()=>{};
   vm.runInContext(fs.readFileSync('scripts/sanctuary/sanctuary-dark-passage.js','utf8'),c);
 }
 vm.runInContext(fs.readFileSync('scripts/sanctuary/sanctuary-performance-lab.js','utf8').replace('  root.SanctuaryPerformanceLab=', '  root.testCamera=camera;root.testRender=render;root.testExit=exit;root.testLabels=()=>surfaceLabels;root.testPointerPoint=pointerPoint;root.testEmitters=()=>emitters;root.testTargets=targets;root.testProject=project;root.testModel=()=>model;root.testInspect=inspect;root.testDocuments=documents;root.SanctuaryPerformanceLab='),c);
 return{c,nodes,events,frames,spoken,store,savedKeys,get models(){return models},async next(ok=true){next(ok);for(let i=0;i<8;i++)await Promise.resolve()},async closeDoc(){nodes.performanceLabDocumentClose.click();for(let i=0;i<8;i++)await Promise.resolve()}};
}
test('flashlight turns on exactly on the third intro line and room reuses the existing device geometry',async()=>{
 const t=setup();t.c.SanctuaryPerformanceLab.open();assert.equal(t.spoken.length,1);assert(!t.nodes.performanceLabScene.innerHTML.includes('opacity=".95"'));await t.next();await t.next();assert(t.spoken.at(-1).text.includes('明かりをつけた'));assert(t.nodes.performanceLabScene.innerHTML.includes('opacity=".95"'));await t.next();await t.next();assert.equal(t.spoken.length,4);assert(t.models>0);assert(!/NaN|Infinity/.test(t.nodes.performanceLabScene.innerHTML));t.c.SanctuaryPerformanceLab.stop();assert.equal(t.frames.size,0);
});
test('without a flashlight the intro remains unread and no exploration target can be inspected',async()=>{
 const t=setup({flashlight:false});t.c.SanctuaryPerformanceLab.open();await t.next();await t.next();assert(!t.store.has('glassbeatSanctuaryPerformanceLabV1'));const count=t.spoken.length;t.c.testInspect('shelf');assert.equal(t.spoken.length,count);assert(!t.savedKeys.has('device'));t.c.SanctuaryPerformanceLab.stop();
});
test('six inspections show exact documents, grant the second key and trigger the final conversation once',async()=>{
 const store=new Map([['glassbeatSanctuaryPerformanceLabV1',JSON.stringify({intro:true,read:[],complete:false})]]),t=setup({store});t.c.SanctuaryPerformanceLab.open();for(let i=0;i<8;i++)await Promise.resolve();
 t.c.testInspect('device');assert(t.spoken.at(-1).text.includes('フェルマータ'));await t.next();
 t.c.testInspect('control');assert(!t.nodes.performanceLabDocument.open);for(let i=0;i<8;i++)await t.next();
 t.c.testInspect('desk');assert(t.nodes.performanceLabDocumentBody.innerHTML.includes('実用段階'));assert(!t.nodes.performanceLabDocumentBody.innerHTML.includes('安全'));await t.closeDoc();for(let i=0;i<3;i++)await t.next();t.c.testInspect('transport');assert.equal(t.nodes.performanceLabDocumentTitle.textContent,'演奏制御装置・搬出指示書');assert(t.nodes.performanceLabDocumentBody.innerHTML.includes('自重による中枢機構の損壊は免れない。'));assert(t.nodes.performanceLabDocumentBody.innerHTML.includes('教団研究統括部'));await t.closeDoc();
 t.c.testInspect('shelf');assert(!t.savedKeys.has('device'));for(let i=0;i<3;i++)await t.next();assert(t.savedKeys.has('device'));assert(t.spoken.at(-1).text.includes('ねえ、二人とも。'));for(let i=0;i<6;i++)await t.next();
 t.c.testInspect('meter');assert(t.nodes.performanceLabDocumentBody.innerHTML.includes('試験用演奏機構'));for(const text of ['正常','停止','再開','人工音挿入'])assert(t.nodes.performanceLabDocumentBody.innerHTML.includes(text));await t.closeDoc();
 t.c.testInspect('schedule');assert(!t.nodes.performanceLabDocument.open);assert(t.spoken.at(-1).text.includes('本稼働は祝祭当日'));for(let i=0;i<7;i++)await t.next();assert(t.spoken.at(-1).text.includes('演奏を再開させる装置かあ'));for(let i=0;i<6;i++)await t.next();
 assert.equal(JSON.parse(store.get('glassbeatSanctuaryPerformanceLabV1')).read.length,6);assert.equal(JSON.parse(store.get('glassbeatSanctuaryPerformanceLabV1')).complete,true);const count=t.spoken.length;t.c.testInspect('shelf');assert.equal(t.spoken.length,count+1);await t.next();assert.equal(t.savedKeys.size,1);t.c.SanctuaryPerformanceLab.stop();
});
test('leaving while a document is open cancels inspection and does not mark it read',async()=>{
 const store=new Map([['glassbeatSanctuaryPerformanceLabV1',JSON.stringify({intro:true,read:[],complete:false})]]),t=setup({store});t.c.SanctuaryPerformanceLab.open();await Promise.resolve();t.c.testInspect('desk');assert(t.nodes.performanceLabDocument.open);t.c.SanctuaryPerformanceLab.stop();for(let i=0;i<8;i++)await Promise.resolve();assert(!t.nodes.performanceLabDocument.open);assert.equal(JSON.parse(store.get('glassbeatSanctuaryPerformanceLabV1')).read.length,0);assert.equal(t.frames.size,0);
});

test('the ten-metre machine occupies a broad dome while documents and equipment remain human-sized',()=>{
 const t=setup();t.c.SanctuaryPerformanceLab.open();const model=t.c.testModel(),machine=model.filter(f=>f.part==='original-device').flatMap(f=>f.points);
 assert.equal(Math.max(...machine.map(p=>p[1]))-Math.min(...machine.map(p=>p[1])),1000);assert.equal(Math.max(...machine.map(p=>p[0]))-Math.min(...machine.map(p=>p[0])),1000);
 const shell=model.filter(f=>f.part==='shell').flatMap(f=>f.points);assert.equal(Math.max(...shell.map(p=>p[0]))-Math.min(...shell.map(p=>p[0])),4800);assert.equal(Math.max(...shell.map(p=>p[1])),2100);
 const report=model.find(f=>f.color==='#f4f3eb');assert(report);assert(Math.max(...report.points.map(p=>p[0]))-Math.min(...report.points.map(p=>p[0]))<100);t.c.SanctuaryPerformanceLab.stop();
});

test('the device towers out of the initial view and its top requires looking up',async()=>{
 const t=setup();t.c.SanctuaryPerformanceLab.open();for(let i=0;i<4;i++)await t.next();
 const top=t.c.testModel().filter(f=>f.part==='original-device').flatMap(f=>f.points).sort((a,b)=>b[1]-a[1])[0];assert(t.c.testProject(top)[1]<0);
 t.nodes.performanceLabView.pointerdown({pointerId:1,clientX:500,clientY:200,target:{closest:()=>null}});t.nodes.performanceLabView.pointermove({pointerId:1,clientX:500,clientY:400});const p=t.c.testProject(top);assert(p&&p[1]>=0&&p[1]<700);t.c.SanctuaryPerformanceLab.stop();
});

test('research targets are in front of the device or beside the observer and return uses the open passage',async()=>{
 const t=setup({store:new Map([['glassbeatSanctuaryPerformanceLabV1',JSON.stringify({intro:true,read:[],complete:false})]])});t.c.SanctuaryPerformanceLab.open();for(let i=0;i<8;i++)await Promise.resolve();
 assert(t.c.testTargets.filter(t=>t.id!=='device').every(t=>t.point[2]<=-470&&Math.abs(t.point[0])<=800));
 let returned=0,transition=0;t.c.SanctuaryRecordRoom={open(){returned++}};t.c.SanctuaryEntryTransition={run({onArrive}){transition++;onArrive()}};
 const target={closest:()=>null},view=t.nodes.performanceLabView;
 view.pointerdown({pointerId:1,clientX:500,clientY:350,target});view.pointermove({pointerId:1,clientX:500-Math.PI/.005,clientY:350});view.pointerup({pointerId:1,clientX:500-Math.PI/.005,clientY:350});
 const p=t.c.testProject([0,130,-1690]);assert(p);view.pointerdown({pointerId:2,clientX:p[0],clientY:p[1],target});view.pointerup({pointerId:2,clientX:p[0],clientY:p[1]});assert.equal(returned,1);assert.equal(transition,1);assert.equal(t.frames.size,0);
});

test('research furniture has clear floor space outside the machine base and the return opening has no crossing column',()=>{
 const t=setup();t.c.SanctuaryPerformanceLab.open();const model=t.c.testModel(),bounds=[];
 for(const id of ['control','desk','shelf','meter','schedule']){
   const points=model.filter(f=>f.part==='research-'+id).flatMap(f=>f.points);assert(points.length>0);
   const box={x1:Math.min(...points.map(p=>p[0])),x2:Math.max(...points.map(p=>p[0])),z1:Math.min(...points.map(p=>p[2])),z2:Math.max(...points.map(p=>p[2]))};
   assert(box.z2<-600);assert.equal(Math.min(...points.map(p=>p[1])),0);bounds.push(box);
 }
 for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length;j++){
   const a=bounds[i],b=bounds[j];assert(a.x2<b.x1||b.x2<a.x1||a.z2<b.z1||b.z2<a.z1);
 }
 for(const face of model.filter(f=>f.part==='dome-column'))assert(face.points.every(p=>Math.abs(p[0])>200||p[2]>-1400));t.c.SanctuaryPerformanceLab.stop();
});

test('the status panel has five lit lamps, red only for performance connection, and stable plaques',async()=>{
 const t=setup();t.c.SanctuaryPerformanceLab.open();const lights=t.c.testEmitters();assert.equal(lights.length,5);assert.deepEqual(Array.from(lights,l=>l.color),['#50ef91','#50ef91','#50ef91','#ff4b4b','#50ef91']);assert.equal(t.c.testModel().filter(f=>f.part==='research-control-overlay').length,30);t.c.SanctuaryPerformanceLab.stop();
});
test('a lit target retains its guidance marker while swiping',async()=>{
 const t=setup();t.c.SanctuaryPerformanceLab.open();for(let i=0;i<4;i++)await t.next();const target=t.c.testTargets.find(t=>t.id==='control'),dx=target.point[0],dz=target.point[2]+700,dy=target.point[1]-170,yaw=Math.atan2(dx,dz),pitch=Math.atan2(dy,Math.hypot(dx,dz));
 t.nodes.performanceLabView.pointerdown({pointerId:1,clientX:500,clientY:350,target:{closest:()=>null}});t.nodes.performanceLabView.pointermove({pointerId:1,clientX:500-yaw/.005,clientY:350+pitch/.004});for(const [id,f]of [...t.frames]){t.frames.delete(id);f(16)}assert(t.nodes.performanceLabScene.innerHTML.includes('data-guide-moving="true"'));assert(!t.nodes.performanceLabScene.innerHTML.includes('labGuidePulse'));assert(!t.nodes.performanceLabScene.innerHTML.includes('animation:none'));assert(t.nodes.performanceLabScene.innerHTML.includes('animation-delay:-0.35s'));assert(t.nodes.performanceLabScene.innerHTML.includes('animation-delay:-0.9s'));t.c.SanctuaryPerformanceLab.stop();
});

test('the meter surface draws only its curve and the schedule labels have correct readable row spacing',()=>{
 const t=setup();t.c.SanctuaryPerformanceLab.open();const labels=t.c.testLabels();assert(!labels.some(l=>['停止','再開','人工音挿入'].includes(l.text)));
 const rows=labels.filter(l=>l.text.includes('稼働予定')||['装置組立　完了','動作確認　完了','最終試験　完了','本稼働　祝祭当日'].includes(l.text));assert.equal(rows.length,5);
 for(let i=2;i<5;i++)assert(Math.abs((rows[i-1].points[0][1]-rows[i].points[0][1])-35*.65)<.001);t.c.SanctuaryPerformanceLab.stop();
});

test('the report is white and rotated on the tabletop, with physical controls below the waveform',()=>{
 const t=setup();t.c.SanctuaryPerformanceLab.open();const model=t.c.testModel(),paper=model.find(f=>f.color==='#f4f3eb');assert(paper);assert(paper.points.every(p=>Math.abs(p[1]-paper.points[0][1])<.001));const edge=paper.points[1].map((v,i)=>v-paper.points[0][i]);assert(Math.abs(edge[0])>1&&Math.abs(edge[2])>1);assert(model.some(f=>f.part==='research-meter'&&f.color==='#899d91'));t.c.SanctuaryPerformanceLab.stop();
});

test('wide screens use full-bleed perspective with matching light and tap coordinates',()=>{
 const t=setup();t.nodes.performanceLabScene.getBoundingClientRect=()=>({left:0,top:0,width:1600,height:700});
 assert.deepEqual(Array.from(t.c.testPointerPoint({clientX:0,clientY:350})),[0,350]);assert.deepEqual(Array.from(t.c.testPointerPoint({clientX:800,clientY:350})),[500,350]);
});
test('the complete original machine mesh builds and remains finite across leg view angles',async()=>{
 const t=setup({realMachine:true});t.c.SanctuaryPerformanceLab.open();for(let i=0;i<4;i++)await t.next();assert(t.c.testModel().some(f=>f.part==='spine'));
 for(const dx of [-200,300,-400,180]){
   t.nodes.performanceLabView.pointerdown({pointerId:1,clientX:500,clientY:350,target:{closest:()=>null}});t.nodes.performanceLabView.pointermove({pointerId:1,clientX:500+dx,clientY:370});for(const [id,f]of [...t.frames]){t.frames.delete(id);f(16)}assert(!/NaN|Infinity/.test(t.nodes.performanceLabScene.innerHTML));t.nodes.performanceLabView.pointercancel({pointerId:1});
 }
 t.c.SanctuaryPerformanceLab.stop();
});

test('post-exploration report and graph remain readable without subsequent dialogue',async()=>{const store=new Map([['glassbeatSanctuaryPerformanceLabV1',JSON.stringify({intro:true,read:['device','control','desk','shelf','meter','schedule'],complete:true})]]),t=setup({store,deviceKey:true});t.c.SanctuaryBetrayalEnding={complete:true,narrate(){throw Error('documents should remain documents');}};t.c.SanctuaryPerformanceLab.open();for(let i=0;i<8;i++)await Promise.resolve();const saved=store.get('glassbeatSanctuaryPerformanceLabV1');for(const id of ['desk','meter']){t.c.testInspect(id);assert(t.nodes.performanceLabDocument.open);assert(t.nodes.performanceLabDocumentBody.innerHTML.length>100);await t.closeDoc();assert.equal(t.spoken.length,0);}assert.equal(store.get('glassbeatSanctuaryPerformanceLabV1'),saved);t.c.SanctuaryPerformanceLab.stop();});

test('leaving after the key conversation plays the smash and nine lines before exiting, only once',async()=>{
 const store=new Map([['glassbeatSanctuaryPerformanceLabV1',JSON.stringify({intro:true,read:[],complete:false,keyConversationRead:true})]]),t=setup({store});
 const sounds=[];let exits=0;
 t.c.Audio=class{constructor(src){this.src=src;}play(){sounds.push(this.src);return Promise.resolve();}pause(){}};
 t.c.SanctuaryEntryTransition={run(){exits++;}};
 t.c.SanctuaryPerformanceLab.open();for(let i=0;i<8;i++)await Promise.resolve();
 const done=t.c.testExit();assert.deepEqual(sounds,['sounds/smash.wav']);assert.equal(exits,0);assert(t.spoken.at(-1).text.includes('イザベル？'));
 await t.c.testExit();assert.equal(sounds.length,1);
 for(let i=0;i<9;i++)await t.next();await done;
 assert.equal(exits,1);assert.equal(JSON.parse(store.get('glassbeatSanctuaryPerformanceLabV1')).exitConversationRead,true);
 const count=t.spoken.length;await t.c.testExit();assert.equal(exits,2);assert.equal(t.spoken.length,count);assert.equal(sounds.length,1);t.c.SanctuaryPerformanceLab.stop();
});

test('6-13 read revisit has five red error signals, an open roof and unmasked daylight without a flashlight',async()=>{const store=new Map([['rhythmGame',JSON.stringify({storyRead:{chapter6_episode13:true}})]]),t=setup({store,flashlight:false,realMachine:true});t.c.SanctuaryPerformanceLab.open();await Promise.resolve();assert.equal(t.nodes.performanceLabView.dataset.daylight,'true');assert.equal(t.spoken.length,0);assert(!t.nodes.performanceLabHint.textContent.includes('明かりを当て'));assert(t.nodes.performanceLabScene.innerHTML.includes('data-lab-daylight="true"'));assert(!t.nodes.performanceLabScene.innerHTML.includes('labTorchMask'));const labels=t.c.testLabels();assert.equal(labels.filter(l=>l.text==='エラー').length,5);assert.equal(t.c.testEmitters().filter(e=>e.color==='#ff4b4b').length,5);assert.equal(t.c.testEmitters().filter(e=>e.color==='#50ef91').length,0);const shell=t.c.testModel().filter(f=>f.part==='shell');assert(!shell.some(f=>f.points.some(p=>p[1]>2000&&Math.hypot(p[0],p[2]-700)<100)));assert(Math.max(...shell.flatMap(f=>f.points.map(p=>p[1])))<2120);assert.equal(t.c.testModel().filter(f=>f.part==='sunlight').length,3);assert(t.c.testDocuments.control.html.includes('エラー'));assert(!t.c.testDocuments.control.html.includes('正常'));for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5])for(const pitch of [0,.8,1.2]){t.c.testCamera.yaw=yaw;t.c.testCamera.pitch=pitch;t.c.testRender();assert(!/NaN|Infinity/.test(t.nodes.performanceLabScene.innerHTML));}t.c.testInspect('control');assert(t.spoken.at(-1).text.includes('エラー'));await t.next();t.c.SanctuaryPerformanceLab.stop();assert.equal(t.frames.size,0);});
test('6-13 unread retains the closed dome, original signals and flashlight exploration',()=>{const t=setup({store:new Map([['rhythmGame',JSON.stringify({storyRead:{chapter6_episode13:false}})]])});t.c.SanctuaryPerformanceLab.open();assert.equal(t.nodes.performanceLabView.dataset.daylight,'false');assert(!t.c.testLabels().some(l=>l.text==='エラー'));assert(t.c.testModel().filter(f=>f.part==='shell').some(f=>f.points.some(p=>p[1]>2000)));assert(!t.c.testModel().some(f=>f.part==='sunlight'));assert(t.nodes.performanceLabScene.innerHTML.includes('labTorchMask'));t.c.SanctuaryPerformanceLab.stop();});

test('post-6-13 machine lies on its side with detached arms, split symbol and rubble below a distant blue sky',()=>{const t=setup({store:new Map([['rhythmGame',JSON.stringify({storyRead:{chapter6_episode13:true}})]]),realMachine:true,flashlight:false});t.c.SanctuaryPerformanceLab.open();const model=t.c.testModel(),body=model.filter(f=>f.part==='wreck-body').flatMap(f=>f.points);assert(body.length>100);const height=Math.max(...body.map(p=>p[1]))-Math.min(...body.map(p=>p[1])),length=Math.max(...body.map(p=>p[2]))-Math.min(...body.map(p=>p[2]));assert(length>height*1.5);assert(Math.min(...body.map(p=>p[1]))>=0);for(const group of ['broken-arm','broken-claw','arch-left','arch-right','debris'])assert(model.some(f=>f.part==='wreck-'+group));assert(!model.some(f=>f.part==='spine'||f.part==='raised-arm'));const sky=model.filter(f=>f.part==='sky');assert(sky.length>100);assert(sky.every(f=>f.points.every(p=>Math.hypot(p[0],p[1]-600,p[2]-700)>10000)));assert(sky.some(f=>f.color==='#f1f7f7c4'));assert(t.nodes.performanceLabScene.innerHTML.includes('data-lab-sky="distant"'));assert(!t.nodes.performanceLabScene.innerHTML.includes('labDaySky'));for(const yaw of [0,.6,1.5,Math.PI])for(const pitch of [.2,.8,1.2]){t.c.testCamera.yaw=yaw;t.c.testCamera.pitch=pitch;t.c.testRender();assert(!/NaN|Infinity/.test(t.nodes.performanceLabScene.innerHTML));}t.c.SanctuaryPerformanceLab.stop();});
