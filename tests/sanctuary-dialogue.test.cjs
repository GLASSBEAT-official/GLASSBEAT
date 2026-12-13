const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-dialogue.js'),'utf8');
function setup(saved=null){
  let stored=saved,now=0;const nodes={};
  function element(){return{style:{setProperty(){}},addEventListener(t,f){this[t]=f;},setAttribute(k,v){this[k]=v;},focus(){}};}
  for(const id of ['roomDialogue','roomDialogueNext','roomDialogueIcon','roomDialogueName','roomDialogueText'])nodes[id]=element();
  nodes.roomDialogue.showModal=()=>nodes.roomDialogue.open=true;
  nodes.roomDialogue.close=()=>nodes.roomDialogue.open=false;
  const c={performance:{now:()=>now},document:{getElementById:id=>nodes[id]},localStorage:{getItem:()=>stored,setItem:(k,v)=>stored=v,removeItem:()=>stored=null},console};
  vm.createContext(c);vm.runInContext(source,c);
  return{context:c,api:c.SanctuaryRoomDialogue,nodes,setTime(value){now=value;},get saved(){return stored;},next(){nodes.roomDialogue.click();}};
}
test('each room opens its own first-visit dialogue and portrait',()=>{
  const t=setup();
  for(const [index,name,icon]of [[0,'ブレイカ','breaka'],[1,'リラ','lyra'],[2,'イザベル','isabel']]){
    t.api.showFirst(index);
    assert(t.nodes.roomDialogue.open);
    assert.equal(t.nodes.roomDialogueName.textContent,name);
    assert.equal(t.nodes.roomDialogueIcon.src,`images/partners/${icon}_icon.png`);
    assert(t.nodes.roomDialogueText.textContent.length>0);
    t.api.close();
  }
});
test('advancing closes after the final line and suppresses only that room on revisit',()=>{
  const t=setup();t.api.showFirst(0);
  const first=t.nodes.roomDialogueText.textContent;t.next();
  assert.notEqual(t.nodes.roomDialogueText.textContent,first);
  assert.equal(t.nodes.roomDialogueNext['aria-label'],'会話を閉じる');
  t.next();assert(!t.nodes.roomDialogue.open);
  const restored=setup(t.saved);restored.api.showFirst(0);assert(!restored.nodes.roomDialogue.open);
  restored.api.showFirst(1);assert(restored.nodes.roomDialogue.open);
});
test('leaving before finishing retains first-visit dialogue; reset replays finished dialogue',()=>{
  const t=setup();t.api.showFirst(2);t.api.close();t.api.showFirst(2);
  assert(t.nodes.roomDialogue.open);t.next();t.next();
  t.api.reset();t.api.showFirst(2);assert(t.nodes.roomDialogue.open);
});
test('escape dismisses the popup and marks that conversation seen',()=>{
  const t=setup();t.api.showFirst(1);let prevented=false;
  t.nodes.roomDialogue.cancel({preventDefault(){prevented=true;}});
  assert(prevented);assert(!t.nodes.roomDialogue.open);
  t.api.showFirst(1);assert(!t.nodes.roomDialogue.open);
});

test('tapping the dialogue surface advances without requiring the next button',()=>{
 const t=setup();t.api.showFirst(0);
 const first=t.nodes.roomDialogueText.textContent;
 t.nodes.roomDialogue.click({target:t.nodes.roomDialogueIcon});
 assert.notEqual(t.nodes.roomDialogueText.textContent,first);
 t.nodes.roomDialogue.click({target:t.nodes.roomDialogue});
 assert.equal(t.nodes.roomDialogue.open,false);
});

test('one-off Lyra guidance uses her portrait and does not mark the room intro seen',async()=>{
 const t=setup();const done=t.api.say(1,['「まずは右に行ってみよう。」']);
 assert.equal(t.nodes.roomDialogueName.textContent,'リラ');assert.equal(t.nodes.roomDialogueIcon.src,'images/partners/lyra_icon.png');
 assert.equal(t.nodes.roomDialogueText.textContent,'「まずは右に行ってみよう。」');
 t.next();assert.equal(await done,true);assert.equal(t.saved,null);
 t.api.showFirst(1);assert(t.nodes.roomDialogue.open);
});

test('alarm dialogue uses a distinct system style and restores normal character dialogue',async()=>{
 const t=setup(),classes=new Set();t.nodes.roomDialogue.classList={toggle(name,on){if(on)classes.add(name);else classes.delete(name)},remove:name=>classes.delete(name)};
 const alarm=t.api.saySystem('警報',['侵入者を確認。排除せよ。']);
 assert.equal(t.nodes.roomDialogueName.textContent,'警報');assert.equal(t.nodes.roomDialogueText.textContent,'侵入者を確認。排除せよ。');assert(classes.has('system-dialogue'));
 t.next();assert(await alarm);assert(!classes.has('system-dialogue'));const line=t.api.say(0,['「わっ！」']);assert.equal(t.nodes.roomDialogueIcon.src,'images/partners/breaka_icon.png');assert(!classes.has('system-dialogue'));t.next();assert(await line);
});

test('minimum display duration blocks repeated clicks and escape without queuing a skip',async()=>{const t=setup();const pending=t.api.say(1,['イザベル！　そっちに操作盤があるでしょう？'],{minDisplayMs:1000});t.next();t.nodes.roomDialogue.cancel({preventDefault(){}});assert(t.nodes.roomDialogue.open);t.setTime(999);t.next();assert(t.nodes.roomDialogue.open);t.setTime(1000);assert(t.nodes.roomDialogue.open);t.next();assert.equal(await pending,true);assert(!t.nodes.roomDialogue.open);const normal=t.api.say(0,['お願い！　開けて！']);t.next();assert.equal(await normal,true);});

test('one-off portrait override does not replace the normal Isabel portrait',async()=>{const t=setup();let pending=t.api.say(2,['ごめんなさい。'],{icon:'images/partners/isabel_betrayal.png'});assert.equal(t.nodes.roomDialogueIcon.src,'images/partners/isabel_betrayal.png');t.next();await pending;pending=t.api.say(2,['普通の会話']);assert.equal(t.nodes.roomDialogueIcon.src,'images/partners/isabel_icon.png');t.next();await pending;});

test('completed exploration suppresses character and alarm lines but allows narration',async()=>{const t=setup();t.context.SanctuaryBetrayalEnding={complete:true};assert.equal(await t.api.say(0,['会話']),false);assert.equal(await t.api.saySystem('教団員',['声'],{voice:true}),false);const pending=t.api.saySystem('',['静かな作業机だ。'],{narration:true});assert.equal(t.nodes.roomDialogueText.textContent,'静かな作業机だ。');t.next();assert.equal(await pending,true);});
