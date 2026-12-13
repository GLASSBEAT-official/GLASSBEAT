const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');
function setup(ready=true){
 const nodes={},events=[],timers=new Map();let count=0,route=ready?'ready':null,resolveDialogue;const frames=new Map();let frameId=0;
 for(const id of ['beyondView','beyondPedestal','beyondPassage','pedestalThreads','sanctuaryBack','beyondLookLeft','beyondLookRight','beyondArchitecture','beyondArrival','arrivalParticles','passageParticles','leftPassageParticles','beyondLeftPassage']){
  const classes=new Set(),attrs={'aria-disabled':'true'};
  nodes[id]={style:{},classList:{add(...xs){xs.forEach(x=>classes.add(x))},remove(...xs){xs.forEach(x=>classes.delete(x))},toggle(x){classes.has(x)?classes.delete(x):classes.add(x)},contains:x=>classes.has(x)},addEventListener(type,fn){this[type]=fn},setAttribute(k,v){attrs[k]=v},getAttribute:k=>attrs[k]};
 }
 nodes.beyondView.querySelector=()=>nodes.beyondArchitecture;
 const c={localStorage:{getItem:()=>route,setItem:(k,v)=>route=v,removeItem:()=>route=null},SanctuaryRoomDialogue:{say(index,lines){events.push({speaker:index,lines});return new Promise(resolve=>resolveDialogue=resolve)}},SanctuarySpace:require('../scripts/sanctuary/sanctuary-space.js'),window:{matchMedia:()=>({matches:false})},performance:{now:()=>0},requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId},cancelAnimationFrame:id=>frames.delete(id),document:{getElementById:id=>nodes[id]},SanctuaryAudio:{enterDoor:()=>events.push('sound')},showView:v=>events.push(v),returnHall:()=>events.push('hall'),setTimeout(fn){timers.set(++count,fn);return count},clearTimeout:id=>timers.delete(id)};
 c.SanctuaryEntryTransition={active:false,cancel(){},run({turn,move,onArrive,sound=true}){events.push('transition');if(sound)c.SanctuaryAudio.enterDoor();turn?.(1);move?.(1);onArrive?.();return true;}};
 vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-beyond.js'),'utf8'),c);return{context:c,api:c.SanctuaryBeyond,nodes,events,timers,frame(time){for(const [id,fn]of [...frames]){frames.delete(id);fn(time)}},get route(){return route},finishDialogue(){resolveDialogue(true)}};
}
test('the pedestal scene enables the entrance and allows inspecting the light',()=>{
 const t=setup();t.nodes.beyondPassage.click();assert.equal(t.events.length,0);
 t.api.show();assert.deepEqual(t.events,['beyond']);assert.equal(t.nodes.beyondPassage.getAttribute('aria-disabled'),'false');
 t.nodes.beyondPedestal.click();assert(t.nodes.beyondView.classList.contains('examining-pedestal'));
});
test('entering the unfinished passage plays once and BACK restores the pedestal',()=>{
 const t=setup();t.api.show();t.nodes.beyondPassage.click();t.nodes.beyondPassage.click();
 assert.equal(t.events.filter(x=>x==='sound').length,1);assert(t.nodes.beyondView.classList.contains('at-passage-threshold'));
 assert.equal(t.api.returnFromPassage(),true);assert.equal(t.timers.size,0);assert.equal(t.api.returnFromPassage(),false);
 assert(!t.nodes.beyondView.classList.contains('at-passage-threshold'));
});

test('turning back hides the pedestal and turning forward restores it',()=>{
 const t=setup();t.api.show();
 for(let i=0;i<6;i++)turn(t.nodes.beyondView,30);
 assert.equal(t.nodes.beyondPedestal.style.visibility,'hidden');

 for(let i=0;i<6;i++)turn(t.nodes.beyondView,-30);
 assert.equal(t.nodes.beyondPedestal.style.visibility,'visible');

});

test('the return corridor is directly behind the viewer and returns to the hall',()=>{
 const t=setup();t.api.show();assert.equal(t.nodes.beyondArrival.style.visibility,'hidden');
 for(let i=0;i<6;i++)turn(t.nodes.beyondView,30);
 assert.equal(t.nodes.beyondArrival.style.visibility,'visible');
 assert(t.nodes.beyondArrival.innerHTML.includes('<path'));
 assert(t.nodes.arrivalParticles.innerHTML.includes('<circle'));
 t.nodes.beyondArrival.click();assert.equal(t.events.at(-1),'hall');
});

test('the left branch remains visible but cannot be entered',()=>{
 const t=setup();t.api.show();t.nodes.beyondLeftPassage.click();
 assert.equal(t.nodes.beyondLeftPassage.getAttribute('aria-disabled'),'true');
 assert(!t.nodes.beyondView.classList.contains('at-passage-threshold'));
 assert(!t.events.includes('sound'));
});

test('each clickable passage uses exactly the projected architectural aperture',()=>{
 const t=setup();t.api.show();const model=require('../scripts/sanctuary/sanctuary-space.js');
 for(const [id,sign]of [['beyondPassage',1],['beyondLeftPassage',-1]]){
  const markup=t.nodes[id].innerHTML;
  const d=markup.match(/data-passage-target="[^"]+" d="([^"]+)"/)[1];
  assert.equal(d,model.polygon(model.passageOutline(sign),0));
  assert(!markup.includes('bridge-edge-glow'));
 }
});

test('entrance bodies and particles share a mask that cuts out closer architecture',()=>{
 const t=setup();t.api.show();
 for(const id of ['beyondPassage','beyondLeftPassage','beyondArrival']){
  const markup=t.nodes[id].innerHTML;assert(markup.includes('<mask'));assert(markup.includes('fill="black"'));
  assert(/<g mask="url\(#.+?\)">[\s\S]*class="entrance-particles"[\s\S]*<\/g><\/g>$/.test(markup));
 }
 assert(t.nodes.beyondArchitecture.innerHTML.includes('junction-crystal'));
});

test('6-6 completion shows Lyra and enables only the right route after her line closes',async()=>{
 const t=setup(false);t.api.show({storyPending:true});
 assert.equal(t.nodes.beyondPassage.getAttribute('aria-disabled'),'true');
 assert.equal(t.nodes.beyondLeftPassage.getAttribute('aria-disabled'),'true');
 const done=t.api.finishIntro();
 const dialogue=t.events.find(x=>x?.speaker===1);assert(dialogue);assert.equal(dialogue.lines[0],'「まずは右に行ってみよう。」');
 assert.equal(t.nodes.beyondPassage.getAttribute('aria-disabled'),'true');
 t.finishDialogue();await done;
 assert.equal(t.nodes.beyondPassage.getAttribute('aria-disabled'),'false');assert.equal(t.route,'ready');
 assert.equal(t.nodes.beyondLeftPassage.getAttribute('aria-disabled'),'true');
});

test('resetting during Lyra guidance cannot unlock a stale route',async()=>{
 const t=setup(false);t.api.show({storyPending:true});const done=t.api.finishIntro();
 t.api.resetIntro();t.finishDialogue();await done;
 assert.equal(t.nodes.beyondPassage.getAttribute('aria-disabled'),'true');
 assert.equal(t.route,null);
});

test('the pedestal camera gently tilts up over two seconds and freezes before reading',()=>{
 const t=setup(false),model=require('../scripts/sanctuary/sanctuary-space.js');t.api.show({storyPending:true});
 const start=model.camera.pitch;t.frame(1000);assert(model.camera.pitch<start);assert(model.camera.pitch>7*Math.PI/180);
 t.frame(2000);assert(Math.abs(model.camera.pitch-7*Math.PI/180)<1e-8);
 t.api.freezeIntroCamera();const stopped=model.camera.pitch;t.frame(4000);assert.equal(model.camera.pitch,stopped);
 assert.equal(t.nodes.beyondPassage.getAttribute('aria-disabled'),'true');
});

test('both entrances glow and only the right entrance has jacket-style diamond guidance',()=>{
 const t=setup();t.api.show();const markup=t.nodes.beyondPassage.innerHTML;
 const target=markup.match(/data-passage-target="[^"]+" d="([^"]+)"/)[1];
 const glow=markup.match(/class="passage-guidance-glow" d="([^"]+)"/)[1];
 assert.equal(glow,target);assert(t.nodes.beyondLeftPassage.innerHTML.includes('passage-guidance-glow'));
 for(let i=0;i<6;i++)turn(t.nodes.beyondView,30);
 assert(t.nodes.beyondArrival.innerHTML.includes('passage-guidance-glow'));
 assert(markup.includes('class="passage-invitation"'));assert(!t.nodes.beyondLeftPassage.innerHTML.includes('passage-invitation'));
 assert.equal(t.nodes.beyondPassage.getAttribute('aria-disabled'),'false');
});

test('the right exit leads to the midboss room; clearing it unlocks and highlights the left exit',()=>{
 const t=setup();let opened=0;t.context.SanctuaryMidboss={completed:false,open(){opened++}};
 t.api.show();t.nodes.beyondPassage.click();assert.equal(opened,1);
 assert(!t.nodes.beyondView.classList.contains('at-passage-threshold'));
 t.context.SanctuaryMidboss.completed=true;t.api.show();
 assert.equal(t.nodes.beyondLeftPassage.getAttribute('aria-disabled'),'false');
 assert(t.nodes.beyondLeftPassage.innerHTML.includes('passage-invitation'));
 assert(!t.nodes.beyondPassage.innerHTML.includes('passage-invitation'));
});

function turn(view,degrees){
 view.setPointerCapture=()=>{};view.hasPointerCapture=()=>false;
 view.pointerdown({pointerId:1,clientX:0,clientY:0,target:{closest:()=>false}});
 view.pointermove({pointerId:1,clientX:-degrees/.12,clientY:0});view.pointerup({pointerId:1});
 view.click({target:{closest:()=>null},preventDefault(){},stopImmediatePropagation(){}});
}

test('the arrow emerges from a small hole and remains embedded in the right floor',async()=>{
 const t=setup();t.api.show();assert(t.nodes.beyondArchitecture.innerHTML.includes('beyond-arrow-hole'));const flight=t.api.fireArrow();t.frame(325);assert(t.nodes.beyondArchitecture.innerHTML.includes('data-state="flying"'));t.frame(650);assert(t.nodes.beyondArchitecture.innerHTML.includes('data-state="embedded"'));t.frame(1300);assert.equal(await flight,true);assert(t.nodes.beyondArchitecture.innerHTML.includes('data-state="embedded"'));assert(!/NaN|Infinity/.test(t.nodes.beyondArchitecture.innerHTML));t.api.stop();
});
test('leaving during arrow flight cancels the animation',async()=>{const t=setup();t.api.show();const flight=t.api.fireArrow();t.frame(100);t.api.stop();assert.equal(await flight,false);});

test('arrow camera tightens for the cross-passage shot and pulls back after impact',async()=>{
 const t=setup();t.api.show();const flight=t.api.fireArrow();t.frame(240);assert.equal(t.context.SanctuarySpace.camera.focal,760);t.frame(650);assert.equal(t.context.SanctuarySpace.camera.z,200);t.frame(975);assert(t.context.SanctuarySpace.camera.z>200);assert(t.context.SanctuarySpace.camera.focal<760);t.frame(1300);await flight;assert.equal(t.context.SanctuarySpace.camera.z,310);assert.equal(t.context.SanctuarySpace.camera.focal,620);t.api.stop();
});

test('the slow aim happens before firing and the hole is at the column-wall seam',async()=>{
 const t=setup();t.api.show();const aiming=t.api.aimArrowHole();t.frame(750);assert(t.context.SanctuarySpace.camera.focal>620&&t.context.SanctuarySpace.camera.focal<760);assert(!t.nodes.beyondArchitecture.innerHTML.includes('beyond-trap-arrow'));assert(t.nodes.beyondArchitecture.innerHTML.includes('data-placement="column-wall-seam"'));t.frame(1500);assert.equal(await aiming,true);assert.equal(t.context.SanctuarySpace.camera.focal,760);t.api.stop();
});

test('after the trap conversation a small forward step centers the camera on the pedestal',async()=>{const t=setup();t.api.show();const z=t.context.SanctuarySpace.camera.z,step=t.api.advanceAfterTrap();t.frame(425);assert(t.context.SanctuarySpace.camera.z<z);assert(t.context.SanctuarySpace.camera.z>z-80);t.frame(850);assert.equal(await step,true);assert.equal(t.context.SanctuarySpace.camera.z,z-80);t.api.stop();});
