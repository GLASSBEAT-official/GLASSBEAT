const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');
function controllers(store){
 const c={SanctuaryMirrors:require('../scripts/sanctuary/sanctuary-mirrors.js'),localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},addEventListener(){},clearTimeout(){},console};c.window=c;
 vm.createContext(c);
 for(const file of ['sanctuary-song-puzzle.js','sanctuary-lights-out.js','sanctuary-polyomino.js'])vm.runInContext(fs.readFileSync(require.resolve('../scripts/sanctuary/'+file),'utf8'),c);
 return c;
}
test('the test checkpoint persists all three solved puzzles and returns to an unlocked unopened gate',()=>{
 const store=new Map([['rhythmGame',JSON.stringify({scores:{song53:123},storyRead:{chapter6_episode5:true,chapter6_episode6:true},settings:{musicVolume:70}})],['glassbeatSanctuaryRightRouteV1','ready']]);
 const c=controllers(store),events=[];
 const node={style:{},classList:{remove(){}}};
 Object.assign(c,{progress:[0,1,0],pendingClearRoom:1,entryTimers:[],clickReset:0,enteringRoom:true,pointer:{},suppressDoorClick:true,sanctuaryClearKey:'glassbeatSanctuaryClearedRoomsV1',sanctuaryDifficulty:'expert',sanctuaryDifficultyKey:'glassbeatSanctuaryDifficultyV1',difficultyDialog:{open:true,close(){this.open=false}},document:{body:node,getElementById:()=>node},$:()=>node,sessionStorage:{removeItem(){}},SanctuaryEntryTransition:{cancel(){}},SanctuaryStory:{close(){}},SanctuaryGate:{cancel(){events.push('gate-closed')}},SanctuaryBeyond:{resetIntro(){store.delete('glassbeatSanctuaryRightRouteV1')}},SanctuaryRoomDialogue:{reset(){}},cancelSanctuaryLaunch(){},cancelClearPresentation(){},closeDifficultyChoices(){},updateSanctuaryDifficulty(){},returnHall(){events.push('hall')}});
 const s=fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary.js'),'utf8'),start=s.indexOf('function resetSanctuaryTestCheckpoint()'),end=s.indexOf("document.addEventListener('keydown'",start);
 vm.runInContext(s.slice(start,end),c);c.resetSanctuaryTestCheckpoint();
 assert.deepEqual(c.progress,[2,2,2]);assert.equal(c.pendingClearRoom,null);assert.equal(c.difficultyDialog.open,false);assert.equal(c.sanctuaryDifficulty,'expert');
 assert.deepEqual(JSON.parse(store.get(c.sanctuaryClearKey)),{breaka:true,lyra:true,isabel:true});
 const saved=JSON.parse(store.get('rhythmGame'));assert.equal(saved.storyRead.chapter6_episode6,undefined);assert.equal(saved.storyRead.chapter6_episode5,true);assert.equal(saved.scores.song53,123);assert.equal(saved.settings.musicVolume,70);
 assert.equal(store.has('glassbeatSanctuaryRightRouteV1'),false);assert(events.includes('gate-closed'));assert.equal(events.at(-1),'hall');
 const reloaded=controllers(store);assert(reloaded.SanctuarySongPuzzle.solved);assert(reloaded.SanctuaryIsabelPuzzle.solved);assert(reloaded.SanctuaryLyraPuzzle.solved);
});

test('Ctrl Shift R invokes only the mural gate reset',()=>{
 const source=fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary.js'),'utf8');let handler,calls=0;
 const start=source.indexOf("document.addEventListener('keydown'");const end=source.indexOf('// 扉の正面',start);
 const c={document:{addEventListener(type,fn){handler=fn}},SanctuaryMural:{resetGateEvent(){calls++}}};vm.createContext(c);vm.runInContext(source.slice(start,end),c);
 handler({ctrlKey:true,shiftKey:true,code:'KeyR',repeat:false,preventDefault(){},stopImmediatePropagation(){}});assert.equal(calls,1);
});
