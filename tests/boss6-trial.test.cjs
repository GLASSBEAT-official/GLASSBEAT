const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('scripts/boss6-trial.js','utf8'),game=fs.readFileSync('game.js','utf8');
function setup(state){
  const saved=new Map(state?[['glassbeatBoss6TrialV1',JSON.stringify(state)]]:[]),local=new Map([['rhythmGame',JSON.stringify({userOffsets:{song52:12,song5:-8},boss6Unlocked:false})]]),created=[],sounds=[],requests=[];
  const make=tag=>{const node={tag,children:[],style:{},className:'',attributes:{},events:{},classes:new Set(),setAttribute(k,v){this.attributes[k]=v},appendChild(n){this.children.push(n)},addEventListener(k,v){this.events[k]=v},remove(){this.removed=true},decode:async()=>{},querySelectorAll(tag){return this.children.flatMap(n=>[...(n.tag===tag?[n]:[]),...n.querySelectorAll(tag)])}};node.classList={add:k=>node.classes.add(k),remove:k=>node.classes.delete(k)};created.push(node);return node;};
  const nodes={unlockFailShutter:make('div'),unlockFailedText:make('div'),jacketOverlay:make('div'),blackOverlay:make('div')},events={};
  const storage=map=>({getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)});
  const c={sessionStorage:storage(saved),localStorage:storage(local),location:{href:''},console,document:{body:make('body'),createElement:make,createElementNS:(namespace,tag)=>make(tag),getElementById:id=>nodes[id],addEventListener:(type,fn)=>events[type]=fn,removeEventListener:type=>delete events[type]},setTimeout:fn=>{fn();return 1},requestAnimationFrame:fn=>fn(),fetch:async url=>{requests.push(url);return{ok:true,json:async()=>JSON.parse(fs.readFileSync(url,'utf8'))}},Audio:class{constructor(src){this.src=src;sounds.push(this)}play(){this.played=true;return Promise.resolve()}}};
  vm.createContext(c);vm.runInContext(source,c);return{c,api:c.Boss6Trial,saved,local,nodes,created,sounds,requests,events};
}
test('all three trial choices launch Noesis, with ECLIPSE mapped to FRACTURE',async()=>{
  for(const choice of [0,1,2]){const t=setup();await t.api.launch(choice);assert(t.c.location.href.includes('song=song52&difficulty='+choice));assert(t.c.location.href.includes('userOffset=12'));assert(!t.c.location.href.includes('autoStart'));assert(t.nodes.jacketOverlay.style.backgroundImage.includes('songs/boss6/locked.png'));assert(t.nodes.jacketOverlay.classes.has('expand'));assert(t.nodes.blackOverlay.classes.has('dark'));assert.equal(t.sounds[0].src,'sounds/startsound.mp3');const state=JSON.parse(t.saved.get('glassbeatBoss6TrialV1'));assert.equal(state.life,2500);assert.equal(state.choice,choice);assert.equal(state.stage,0);}
});
test('life carries through betrayal into F13, and completion does not prematurely unlock boss6',async()=>{
  const t=setup({choice:2,stage:0,life:2500});delete t.nodes.jacketOverlay;await t.api.advance(1841.5);assert(t.c.location.href.includes('song=song5&difficulty=2'));assert(!t.c.location.href.includes('autoStart'));assert.equal(JSON.parse(t.saved.get('glassbeatBoss6TrialV1')).life,1841.5);
  assert.equal(t.sounds[0].src,'sounds/startsound.mp3');assert(t.nodes.blackOverlay.classes.has('dark'));const jacket=t.created.find(n=>n.className==='boss6-trial-jacket');assert(jacket.style.backgroundImage.includes('songs/song5/jacket.png'));assert(jacket.classes.has('expand'));assert(jacket.removed);
  const next=setup({choice:2,stage:1,life:1841.5});await next.api.advance(999);assert(next.c.location.href.includes('song=song54&difficulty=2'));assert(next.c.location.href.includes('f13Intro=1'));assert(!next.c.location.href.includes('autoStart'));assert.equal(JSON.parse(next.saved.get('glassbeatBoss6TrialV1')).life,999);assert.equal(JSON.parse(next.local.get('rhythmGame')).boss6Unlocked,false);const final=setup({choice:2,stage:2,life:999});await final.api.advance(600);assert(final.c.location.href.includes('song=boss6&difficulty=2'));assert(final.c.location.href.includes('trialStage=3'));
});
test('intro strip reveals only reached jackets, enlarges the current slot, and plays whoosh on every start',async()=>{
  const t=setup(),slots=t.api.slots(1);assert.deepEqual(Array.from(slots,s=>s.index),[0,1,2,3]);assert.equal(slots[3].image,'songs/boss6/locked.png');assert.equal(slots[2].image,null);assert.equal(slots[1].image,'songs/song5/jacket.png');assert(slots[1].current);assert.equal(slots[0].image,'songs/song52/jacket.png');
  await t.api.intro({stage:1},.7);assert.equal(t.sounds[0].src,'sounds/whoosh.mp3');assert.equal(t.sounds[0].volume,.7);assert(t.sounds[0].played);assert(t.created.some(n=>n.className==='boss6-trial-slot current'));assert.deepEqual(t.created.filter(n=>n.className==='boss6-trial-numeral').map(n=>n.textContent),['Ⅰ','Ⅱ','Ⅲ','X']);assert(!t.created.some(n=>n.className==='boss6-trial-kicker'));assert(t.created.some(n=>n.tag==='svg'&&n.innerHTML.includes('<polygon')));assert.equal(Object.keys(t.events).length,0);assert(!t.api.presenting);await t.api.intro({stage:0},.7);assert.equal(t.sounds.length,2);
});
test('zero life failure clears the attempt and returns to boss6 without granting unlocks',()=>{
  const t=setup({choice:0,stage:0,life:100});t.api.failure();assert.equal(t.nodes.unlockFailedText.textContent,'UNLOCK FAILED');assert(t.nodes.unlockFailShutter.classes.has('close'));assert.equal(t.saved.size,0);assert.equal(t.c.location.href,'select.html?song=boss6');assert.equal(JSON.parse(t.local.get('rhythmGame')).boss6Unlocked,false);
});
test('GOOD adds a small one-second slip while MISS retains its stronger five-second effect',()=>{
  let now=0,failures=0;const classes=new Set(),c={boss6TrialMode:true,sanctuaryGuardianEvent:false,sanctuaryFailureTriggered:false,guardianSlipLast:null,guardianSlipUntil:0,guardianSlipRate:.03,guardianSlipPaintAt:-Infinity,paused:false,started:true,life:1000,damageTakenDuringPlay:0,boss3Intro:false,showResult(){},getCurrentMs:()=>now,document:{body:{classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}}},isHardGaugeActive:()=>true,applyEmergencyHealSkill(){},updateLifeBar(){},checkFailure(){if(c.life<=0){failures++;c.clearGuardianSlip();}}};vm.createContext(c);
  for(const name of ['clearGuardianSlip','armGuardianSlip','updateGuardianSlip','applyHardGaugeGoodDamage']){const start=game.indexOf('function '+name+'(');vm.runInContext(game.slice(start,game.indexOf('\nfunction ',start+1)),c);}
  c.updateGuardianSlip(1000);assert.equal(c.life,1000);c.applyHardGaugeGoodDamage();assert.equal(c.life,995);assert.equal(c.guardianSlipUntil,1000);c.updateGuardianSlip(1000);assert.equal(c.life,989);
  now=1000;c.armGuardianSlip();assert.equal(c.guardianSlipUntil,6000);c.updateGuardianSlip(2000);assert.equal(c.life,959);now=2500;c.applyHardGaugeGoodDamage();assert.equal(c.guardianSlipUntil,6000);c.updateGuardianSlip(7000);assert.equal(c.life,834);assert.equal(c.guardianSlipLast,null);c.updateGuardianSlip(10000);assert.equal(c.life,834);
  now=10000;c.life=10;c.armGuardianSlip();c.updateGuardianSlip(10500);assert.equal(c.life,0);assert.equal(failures,1);assert(!classes.has('guardianSlipActive'));
});
test('the third choice is masked only for betrayal in this trial, and hard gauge applies',()=>{
  const c={boss6TrialMode:true,boss6TrialState:{stage:1,choice:2}};vm.createContext(c);vm.runInContext(game.slice(game.indexOf('function getChartDisplayDifficulty('),game.indexOf('function getCurrentChartInfo(')),c);assert.equal(c.getChartDisplayDifficulty({difficulty:'ECLIPSE'}),'???');c.boss6TrialState.stage=0;assert.equal(c.getChartDisplayDifficulty({difficulty:'FRACTURE'}),'FRACTURE');assert(game.includes('Boss6Trial.background'));assert.equal(require('../scripts/boss6-trial.js').background,'assets/bg/boss6unlock.png');
});
test('the music clock cannot start before the intro finishes and repeated START is ignored',async()=>{
  let finishIntro,intros=0,plays=0;
  const c={gameAssetsReady:true,started:false,starting:false,song35StoryChallenge:false,
    boss6TrialMode:true,boss6TrialState:{stage:0,choice:0},f13IntroMode:false,
    document:{body:{classList:{add(){},remove(){}}},getElementById:()=>null},
    getDisplayedChartLevel:()=>"14",getCurrentChartInfo:()=>({level:14.2}),clearGuardianSlip(){},pauseMusicPlayback(){},primeMusicPlayback:async()=>{},
    Boss6Trial:{intro:()=>{intros++;return new Promise(resolve=>finishIntro=resolve)}},
    keys:{a:true},startText:{style:{}},musicVolume:.7,performance:{now:()=>10000},
    startDelayMs:0,song35FinalTrialDistortionActive:false,playMusicPlayback(){plays++;}};
  vm.createContext(c);const start=game.indexOf('async function startGamePlay(');
  vm.runInContext(game.slice(start,game.indexOf('function disposeStoryChallengeIntro(',start)),c);
  const task=c.startGamePlay();await new Promise(resolve=>setImmediate(resolve));
  assert(c.starting);assert(!c.started);assert.equal(intros,1);await c.startGamePlay();assert.equal(intros,1);assert.equal(plays,0);
  finishIntro(true);await task;assert(c.started);assert(!c.starting);assert.equal(c.gameStartTime,10000);assert.equal(c.keys.a,false);assert.equal(plays,0);
});

test('trial vignette tracks current HP, becomes weaker on healing, and clears at full HP',()=>{
 const vignette={style:{}},c={currentSong:"song54",boss6TrialMode:true,boss6TrialFailed:false,sanctuaryMode:false,unlockChallenge:false,life:2500,maxLife:2500,lifeFill:{style:{}},document:{getElementById:()=>vignette},isBoss3UnlockPlay:()=>false,spawnLifeHealParticles(){}};vm.createContext(c);
 for(const name of ['updateLifeBar','healLife']){const start=game.indexOf('function '+name+'(');vm.runInContext(game.slice(start,game.indexOf('\nfunction ',start+1)),c);}
 c.updateLifeBar();assert.equal(Number(vignette.style.opacity),0);c.life=500;c.updateLifeBar();const low=Number(vignette.style.opacity);assert.equal(low,.68);c.healLife(1000);assert.equal(c.life,1500);assert(Number(vignette.style.opacity)<low);c.healLife(1000);assert.equal(c.life,2500);assert.equal(Number(vignette.style.opacity),0);assert.equal(vignette.style.boxShadow,undefined);
});
test('a trial clear enters the ordinary result without advancing, disables RETRY, and labels the next button BACK',()=>{
  let advanced=0;const back={textContent:'',remove(){}},c={boss6TrialMode:true,boss6TrialFailed:false,life:800,facilityAssistReviving:false,sanctuaryMode:false,sanctuaryGuardianEvent:false,started:true,starting:false,pauseButton:{},retryButton:{},clearGuardianSlip(){},pauseMusicPlayback(){},document:{getElementById:()=>back},Boss6Trial:{advance(){advanced++}}};
  vm.createContext(c);const start=game.indexOf('function showResult()'),end=game.indexOf('  if (boss4SecondTrialGameplayActive)',start);vm.runInContext(game.slice(start,end)+'return "result";}',c);
  assert.equal(c.showResult(),'result');assert(c.showResult.called);assert.equal(advanced,0);assert(c.retryButton.disabled);assert.equal(back.textContent,'BACK');assert(!c.started);
  const retry=game.slice(game.indexOf('retryButton.addEventListener'),game.indexOf('pauseButton.addEventListener',game.indexOf('retryButton.addEventListener')));assert(retry.includes('sanctuaryMode || boss6TrialMode'));
});

test('result BACK stops result music and advances once with the remaining HP',async()=>{
 let handler,calls=0,paused=0;const back={disabled:false,addEventListener:(type,fn)=>handler=fn};const c={boss6TrialMode:true,boss6TrialFailed:false,showResult:{called:true},life:742.5,document:{getElementById:()=>back},resultBGM:{currentTime:3,pause(){paused++}},Boss6Trial:{advance:async hp=>{assert.equal(hp,742.5);calls++}},console};vm.createContext(c);const start=game.indexOf('document.getElementById("selectButton").addEventListener');vm.runInContext(game.slice(start,game.indexOf('document.getElementById("pauseBack").addEventListener',start)),c);await handler();await handler();assert.equal(calls,1);assert.equal(paused,1);assert.equal(c.resultBGM.currentTime,0);assert(back.disabled);
});

test('all third-stage difficulties use F13 intro mode; only ECLIPSE reveals its name',async()=>{
 for(const choice of [0,1,2]){
  const t=setup({choice,stage:1,life:1000});await t.api.advance(900);assert(t.c.location.href.includes('song=song54&difficulty='+choice));assert(t.c.location.href.includes('f13Intro=1'));
  const next=setup({choice,stage:2,life:900}),state={choice,stage:2,life:900};let revealed=0;
  await next.api.intro(state,.7,{onReveal(){revealed++;assert(state.eclipseRevealed);}});
  assert.equal(revealed,choice===2?1:0);assert.equal(next.created.filter(n=>n.className==='boss6-eclipse-reveal').length,choice===2?1:0);assert(!next.c.document.body.classes.has('boss6TrialRevealing'));assert(!next.api.presenting);
  if(choice===2){assert(JSON.parse(next.saved.get('glassbeatBoss6TrialV1')).eclipseRevealed);const repeat=setup(state);await repeat.api.intro(state,.7);assert(!repeat.created.some(n=>n.className==='boss6-eclipse-reveal'));}
 }
});
test('F13 mystery labels and noise become ordinary ECLIPSE after the reveal',()=>{
 const c={boss6TrialMode:true,boss6TrialState:{stage:2,choice:2,eclipseRevealed:false}};vm.createContext(c);vm.runInContext(game.slice(game.indexOf('function getChartDisplayDifficulty('),game.indexOf('function getCurrentChartInfo(')),c);const chart={difficulty:'FRACTURE',displayDifficulty:'ECLIPSE'};assert.equal(c.getChartDisplayDifficulty(chart),'???');assert(c.isBoss6TrialMysteryDifficulty());c.boss6TrialState.eclipseRevealed=true;assert.equal(c.getChartDisplayDifficulty(chart),'ECLIPSE');assert(!c.isBoss6TrialMysteryDifficulty());c.boss6TrialState.choice=1;assert.equal(c.getChartDisplayDifficulty({difficulty:'EXPERT'}),'EXPERT');
});

test('F13 trial conceals its level until the central reveal',()=>{
 const c={boss6TrialMode:true,boss6TrialState:{stage:2,choice:2,eclipseRevealed:false}};vm.createContext(c);vm.runInContext(game.slice(game.indexOf('function getDisplayedChartLevel('),game.indexOf('function placeBoss3HudAtViewportRoot(')),c);assert.equal(c.getDisplayedChartLevel(14.2),'?');assert.equal(c.getDisplayedChartLevel(14.2,true),'14');c.boss6TrialState.eclipseRevealed=true;assert.equal(c.getDisplayedChartLevel(14.2),'14');
});

test('ECLIPSE travels from the HUD to the center before opening, then returns',async()=>{
 const t=setup(),moves=[],classes=[];t.c.innerWidth=1280;t.c.innerHeight=720;
 t.c.getComputedStyle=element=>({fontFamily:'Arial',fontWeight:'400',fontStyle:'normal',letterSpacing:'normal',fontSize:element===target?'18px':'64px'});
 const target={getBoundingClientRect:()=>({left:1000,top:600,width:180,height:24})};
 const make=t.c.document.createElement;t.c.document.createElement=tag=>{const n=make(tag);n.style=new Proxy({},{set(o,k,v){if(k==='transform')moves.push(v);o[k]=v;return true;}});const add=n.classList.add;n.classList.add=k=>{if(n.className==='boss6-eclipse-reveal')classes.push(k);add(k);};return n;};
 await t.api.intro({stage:2,choice:2,life:1000},.7,{target,level:'14'});
 assert.match(moves[0],/450px.*252px.*scale\(0.28125\)/);assert.equal(moves[1],'translate(-50%,-50%) scale(1)');
 assert(classes.indexOf('travelling')<classes.indexOf('opened'));assert(classes.indexOf('opened')<classes.indexOf('level-visible'));assert(classes.indexOf('level-visible')<classes.indexOf('illuminated'));assert(classes.indexOf('illuminated')<classes.indexOf('returning'));
 const heading=t.created.find(n=>n.className==='boss6-eclipse-reveal');assert.equal(heading.style.fontFamily,'Arial');assert(!heading.classes.has('travelling'));assert(!t.c.document.body.classes.has('boss6TrialRevealing'));
});

test('the real HUD difficulty node is reused through the entire reveal',async()=>{
 const t=setup(),make=t.c.document.createElement;
 const label=make('div'),parent={insertBefore(node){node.parentNode=this;this.lastInserted=node;}};
 label.parentNode=parent;label.className='trial-eclipse-noise';label.getBoundingClientRect=()=>({left:1000,top:600,width:180,height:24});
 label.getAttribute=()=>null;label.removeAttribute=()=>{};
 const level={textContent:''};label.querySelector=selector=>selector==='.boss6-eclipse-level'?level:null;
 t.c.document.createElement=tag=>{const n=make(tag);n.getBoundingClientRect=()=>({left:1020,top:600,width:160,height:24});return n;};
 t.c.getComputedStyle=()=>({font:'18px Arial',fontSize:'18px',fontFamily:'Arial',fontWeight:'400',fontStyle:'normal',letterSpacing:'normal',lineHeight:'normal'});
 let preserved=false;await t.api.intro({stage:2,choice:2,life:1000},.7,{target:label,level:'14',onReveal(value){preserved=value;}});
 assert(preserved);assert(t.sounds.some(sound=>sound.src==='sounds/noesisintro.mp3'&&sound.played));assert.equal(parent.lastInserted,label);assert.equal(level.textContent,'Lv.14');assert(label.classes.has('boss6-eclipse-disclosed'));assert(!t.created.some(n=>n.className==='boss6-eclipse-reveal'));assert(label.innerHTML.includes('boss6-eclipse-name'));assert(!t.c.document.body.classes.has('boss6TrialRevealing'));
});

test('failure on F13 resumes the same difficulty at F13 with its entry life',async()=>{
 const t=setup({choice:2,stage:2,life:1375,eclipseRevealed:true});t.api.failure();assert.equal(t.saved.size,0);
 const retry=JSON.parse(t.local.get('rhythmGame')).boss6TrialF13Retry[2];assert.equal(retry.life,1375);
 const launch=t.api.launch(2);t.created.findLast(n=>n.tag==='button'&&n.attributes['data-retry-choice']==='resume').events.click();await launch;assert(t.c.location.href.includes('song=song54&difficulty=2'));assert(t.c.location.href.includes('f13Intro=1'));assert.equal(JSON.parse(t.saved.get('glassbeatBoss6TrialV1')).life,1375);assert(JSON.parse(t.saved.get('glassbeatBoss6TrialV1')).eclipseRevealed);
 const other=setup();other.local.set('rhythmGame',t.local.get('rhythmGame'));await other.api.launch(1);assert(other.c.location.href.includes('song=song52&difficulty=1'));
 const complete=setup({choice:2,stage:2,life:1375});complete.local.set('rhythmGame',t.local.get('rhythmGame'));await complete.api.advance(900);assert.equal(JSON.parse(complete.local.get('rhythmGame')).boss6TrialF13Retry[2],undefined);assert.equal(JSON.parse(complete.local.get('rhythmGame')).boss6Unlocked,false);
});

test('trial last notes schedule the result without any clear splash or finish ring',()=>{
 let scheduled=0;const c={facilityAssistReviving:false,bulletChallenge:false,getTotalJudgementNoteCount:()=>10,chartSpawnCursor:10,chartSpawnQueue:Array(10),notes:[],chapter4StoryChallenge:false,boss6TrialMode:true,normalClearReady:false,getCurrentMs:()=>1000,trialBoundaryLastJudgedAt:null,tryShowScheduledResult(){scheduled++;},showFinishRing(){throw Error('no ring');},showFinishSplash(){throw Error('no premature clear');}};
 vm.createContext(c);vm.runInContext(game.slice(game.indexOf('function checkClear()'),game.indexOf('function applyRateColor(')),c);c.checkClear();assert(c.normalClearReady);assert.equal(scheduled,1);
 assert(game.includes('if (boss6TrialMode) {\n  resultBadge.textContent = "";'));
});

test('BOUNDARY CROSSED waits three seconds after the last judgement and plays its sound once',()=>{
 let shown=0,plays=0;const nodes=new Map();const make=()=>({setAttribute(){},classList:{add(){}},appendChild(n){this.text=n.textContent;},remove(){nodes.delete(this.id);}});
 const c={life:100,boss6TrialFailed:false,trialBoundaryStartedAt:null,trialBoundaryLastJudgedAt:2000,guardianSlipUntil:0,currentSong:"song52",boss6TrialMode:true,boss4ChaosIntroMode:false,normalClearReady:true,musicEndedAtPerformance:1,isMusicPlaybackEnded:()=>true,getChartEndTime:()=>1000,resultDelayAfterLastNoteMs:5000,resultFadeDurationMs:1000,decodedMusicBuffer:null,music:{duration:2},trialCrossedSE:{currentTime:10,play(){plays++;return Promise.resolve();}},showResult(){shown++;},document:{getElementById:id=>nodes.get(id),createElement:make,createElementNS:make,body:{appendChild(n){nodes.set(n.id,n);}}}};
 vm.createContext(c);vm.runInContext(game.slice(game.indexOf('function updateTrialBoundaryCrossed('),game.indexOf('function checkClear()')),c);
 c.tryShowScheduledResult(4999);assert.equal(nodes.size,0);assert.equal(plays,0);
 c.tryShowScheduledResult(5000);assert.equal(nodes.get('trialBoundaryCrossed').text,'BOUNDARY CROSSED');assert.equal(shown,0);assert.equal(plays,1);assert.equal(c.trialCrossedSE.currentTime,0);
 c.tryShowScheduledResult(8199);assert.equal(shown,0);assert.equal(plays,1);c.tryShowScheduledResult(8200);assert.equal(shown,1);
 c.life=0;assert.equal(c.updateTrialBoundaryCrossed(8300,1000),false);assert.equal(nodes.size,0);
 c.life=100;c.trialBoundaryStartedAt=null;c.guardianSlipUntil=9000;assert.equal(c.updateTrialBoundaryCrossed(9199,1000),false);assert.equal(plays,1);c.updateTrialBoundaryCrossed(9200,1000);assert.equal(plays,2);
 assert(game.includes('sounds/crossed.mp3'));
 let previews=0;c.currentSong='song54';c.beginBoss6TrialPreview=()=>previews++;c.tryShowScheduledResult(12400);assert.equal(previews,1);assert.equal(shown,1);
});

test('Noesis arrival shows the boundary screen before standby; SPACE only runs the band',async()=>{
 const t=setup(),stages=[];t.c.setTimeout=(fn,ms)=>{const screen=t.created.find(n=>n.className==='boss6-boundary-detected');stages.push({ms,screen:!!screen,present:screen?.classes.has('present'),leaving:screen?.classes.has('leaving'),sounds:t.sounds.length,locked:Object.keys(t.events).length});fn();return 1;};
 await t.api.entry({stage:0,choice:0},.6);
 assert(t.created.some(n=>n.textContent==='BOUNDARY DETECTED'));
 const hold=stages.find(s=>s.ms===2900);assert(hold.present);assert.equal(hold.sounds,1);assert.equal(hold.locked,5);
 const fade=stages.find(s=>s.ms===500);assert(fade.leaving);assert.equal(fade.sounds,1);
 assert.equal(t.sounds.length,1);assert.equal(t.sounds[0].src,'sounds/boon.mp3');assert.equal(t.sounds[0].volume,.6);assert(t.sounds[0].played);assert(t.created.find(n=>n.className==='boss6-boundary-detected').removed);assert.equal(Object.keys(t.events).length,0);
 const space=setup();await space.api.intro({stage:0,choice:0},.7);assert(!space.created.some(n=>n.className==='boss6-boundary-detected'));assert.equal(space.sounds[0].src,'sounds/whoosh.mp3');
 const start=game.slice(game.indexOf('async function startGame()'));assert(start.indexOf('await entry;')<start.indexOf('gameAssetsReady = true;'));
 const later=setup();assert.equal(await later.api.entry({stage:1,choice:0}),false);assert(!later.created.some(n=>n.className==='boss6-boundary-detected'));
});

test('the final carries the selected difficulty and life into boss6 without unlocking it early',async()=>{
 for(const choice of [0,1,2]){const t=setup({choice,stage:2,life:1000});assert(await t.api.enterFinal(875));assert(t.c.location.href.includes('song=boss6&difficulty='+choice));assert(t.c.location.href.includes('trialStage=3'));const state=JSON.parse(t.saved.get('glassbeatBoss6TrialV1'));assert.equal(state.life,875);assert.equal(state.stage,3);assert.equal(JSON.parse(t.local.get('rhythmGame')).boss6Unlocked,false);const params=new URLSearchParams('boss6Trial=1&trialStage=3');assert(t.api.current(params,'boss6',choice));assert.equal(await t.api.enterFinal(875),undefined);}
});
test('the final opens the fermata eye with BEYOND THE BOUNDARY, then skips the SPACE intro band',async()=>{
 const t=setup();await t.api.entry({stage:3,choice:2},.7);assert(t.created.some(n=>n.textContent==='BEYOND THE BOUNDARY'));assert(t.created.some(n=>n.tag==='svg'&&n.innerHTML.includes('boundary-eye-lower')));const count=t.created.length;assert(await t.api.intro({stage:3,choice:2},.7));assert.equal(t.created.length,count);
 const start=game.slice(game.indexOf('async function startGame()'));assert(start.includes('if(boss6TrialMode&&boss6TrialState.stage===3)'));assert(start.includes('await startGamePlay();'));
 const css=fs.readFileSync('scripts/boss6-trial.css','utf8');assert(css.includes('body.boss6TrialFinal:not(.resultProfileVisible)'));for(const id of ['#startText','#songInfo','#lifeBar','#playProfileArea','#scoreArea','#pauseButton'])assert(css.includes(id));
});

test('only the final boss6 trial continues at zero life and never triggers the failure sequence',()=>{
 let failures=0;const c={boss6TrialMode:true,currentSong:'boss6',life:0,boss6TrialFailed:false,triggerBoss6TrialFailure(){failures++;}};
 vm.createContext(c);vm.runInContext(game.slice(game.indexOf('function checkFailure()'),game.indexOf('function checkFailure()')+game.slice(game.indexOf('function checkFailure()')).indexOf('\nfunction ',1)),c);
 c.checkFailure();assert.equal(failures,0);c.currentSong='song54';c.checkFailure();assert.equal(failures,1);
 vm.runInContext(game.slice(game.indexOf('function triggerBoss6TrialFailure()'),game.indexOf('function clearGuardianSlip()')),c);c.currentSong='boss6';c.triggerBoss6TrialFailure();assert.equal(c.boss6TrialFailed,false);
});
test('the final result is reachable at zero life and its BACK does not become UNLOCK FAILED',async()=>{
 const t=setup({choice:2,stage:3,life:1000});await t.api.advance(0);assert(t.created.some(n=>n.textContent==='TRIAL 04 COMPLETE'));assert.notEqual(t.nodes.unlockFailedText.textContent,'UNLOCK FAILED');
 const c={boss6TrialMode:true,currentSong:'boss6',boss6TrialFailed:false,life:0,facilityAssistReviving:false,sanctuaryMode:false,sanctuaryGuardianEvent:false,document:{getElementById:()=>({remove(){}})},clearGuardianSlip(){},pauseMusicPlayback(){},pauseButton:{},retryButton:{}};
 vm.createContext(c);const start=game.indexOf('function showResult()'),end=game.indexOf('  if (boss4SecondTrialGameplayActive)',start);vm.runInContext(game.slice(start,end)+'return "result";}',c);assert.equal(c.showResult(),'result');assert(c.showResult.called);
});
test('the opened upper and lower eye contours are reflected about y=91',()=>{
 const text=fs.readFileSync('scripts/boss6-trial.js','utf8'),css=fs.readFileSync('scripts/boss6-trial.css','utf8');assert(text.includes('M544 91Q600 27 656 91Q600 45 544 91Z'));assert(text.includes('M544 91Q600 155 656 91Q600 137 544 91Z'));assert.equal(27+155,182);assert.equal(45+137,182);assert(css.includes('@keyframes boundaryUpperLid{from{transform:scaleY(.65)}to{transform:scaleY(1)}}'));
});

test('final boss6 keeps judgement and combo while hiding the other HUD and red life vignette',()=>{
 const css=fs.readFileSync('scripts/boss6-trial.css','utf8'),rule=css.match(/body\.boss6TrialFinal:not\(\.resultProfileVisible\) :is\(([^)]+)\)/)[1].split(',');assert(!rule.includes('#combo'));assert(!rule.includes('#result'));for(const id of ['#scoreArea','#lifeBar','#pauseButton','#songInfo','#judgeCounterPanel','#fastLate'])assert(rule.includes(id));assert(css.includes('body.boss6TrialFinal #damageVignette{display:none!important}'));
});

test('story interlude retains choice and remaining life before returning to the preview',async()=>{const t=setup({choice:2,stage:2,life:1000});assert(t.api.story(876));assert.equal(t.c.location.href,'story.html?episode=chapter6_episode12&source=boss6Trial');let state=JSON.parse(t.saved.get('glassbeatBoss6TrialV1'));assert.equal(state.life,876);assert.equal(state.choice,2);assert.equal(state.story12Read,false);assert(await t.api.resumePreview());state=JSON.parse(t.saved.get('glassbeatBoss6TrialV1'));assert(state.story12Read);assert.equal(state.stage,2);assert(t.c.location.href.includes('song=song54'));assert(t.c.location.href.endsWith('&boss6PreviewResume=1'));});

test('continuous slip keeps exact damage at high FPS while limiting HUD writes and checking failure at zero',()=>{
 let now=0,paints=0,failures=0;const c={boss6TrialMode:true,sanctuaryGuardianEvent:false,sanctuaryFailureTriggered:false,guardianSlipLast:null,guardianSlipUntil:0,guardianSlipRate:.03,guardianSlipPaintAt:-Infinity,paused:false,started:true,life:1000,damageTakenDuringPlay:0,showResult(){},getCurrentMs:()=>now,document:{body:{classList:{add(){},remove(){}}}},updateLifeBar(){paints++;},checkFailure(){failures++;}};vm.createContext(c);
 for(const name of ['clearGuardianSlip','armGuardianSlip','updateGuardianSlip']){const start=game.indexOf('function '+name+'(');vm.runInContext(game.slice(start,game.indexOf('\nfunction ',start+1)),c);}
 c.armGuardianSlip();for(let i=1;i<=720;i++)c.updateGuardianSlip(i*5000/720);assert(Math.abs(c.life-850)<.000001);assert(Math.abs(c.damageTakenDuringPlay-150)<.000001);assert(paints<=102);assert.equal(failures,0);assert.equal(c.guardianSlipLast,null);
 now=6000;c.life=1;c.armGuardianSlip();c.updateGuardianSlip(6100);assert.equal(c.life,0);assert.equal(failures,1);
});

test('only finishing the final trial unlocks its songs and the shared ECLIPSE gate',()=>{const early=setup({choice:2,stage:2,life:800});assert.equal(early.api.complete(),false);assert.notEqual(JSON.parse(early.local.get('rhythmGame')).boss6EventCompleted,true);for(const choice of [0,1,2]){const t=setup({choice,stage:3,life:1});assert(t.api.complete());const save=JSON.parse(t.local.get('rhythmGame'));for(const key of ['boss6EventCompleted','boss6Unlocked','song54Unlocked','song5EclipseUnlocked'])assert.equal(save[key],true);assert(!save.boss6TrialF13Retry);assert(!save.boss3Unlocked);assert(t.api.isEclipse({difficulty:'FRACTURE',displayDifficulty:'ECLIPSE'}));assert(t.api.isEclipse({difficulty:'eclipse'}));assert(!t.api.isEclipse({difficulty:'FRACTURE'}));}});

test('debug replay starts at 6-12 and grants unlocks only after finishing boss6',async()=>{const t=setup();assert(t.api.replayStory(2));let state=JSON.parse(t.saved.get('glassbeatBoss6TrialV1'));assert.equal(state.stage,2);assert.equal(state.life,2500);assert(state.debugReplay);assert.equal(state.choice,2);assert.equal(state.story12Read,false);assert(t.c.location.href.includes('episode=chapter6_episode12'));await t.api.resumePreview();await t.api.enterFinal(2500);assert.notEqual(JSON.parse(t.local.get('rhythmGame')).boss6EventCompleted,true);assert.equal(t.api.complete(),true);assert.equal(JSON.parse(t.local.get('rhythmGame')).boss6MaxUnlockedDifficulty,2);state=JSON.parse(t.saved.get('glassbeatBoss6TrialV1'));assert.equal(state.stage,3);assert(state.debugReplay);});

test('BACK or a lost tab resumes the post-F13 story, preview, or final from a durable checkpoint',async()=>{for(const [stage,readStory,wanted]of [[2,false,'episode=chapter6_episode12'],[2,true,'boss6PreviewResume=1'],[3,true,'trialStage=3']]){const t=setup();const save=JSON.parse(t.local.get('rhythmGame'));save.boss6TrialCheckpoint={choice:2,stage,life:777,afterF13:true,story12Read:readStory};t.local.set('rhythmGame',JSON.stringify(save));t.saved.clear();const launch=t.api.launch(2);t.created.findLast(n=>n.tag==='button'&&n.attributes['data-retry-choice']==='resume').events.click();await launch;assert(t.c.location.href.includes(wanted));assert.equal(JSON.parse(t.saved.get('glassbeatBoss6TrialV1')).life,777);}});
test('returning to an old 6-12 page after moving to boss6 resumes boss6, and an expired attempt returns to select',async()=>{const final=setup({choice:1,stage:3,life:600});assert(await final.api.resumePreview());assert(final.c.location.href.includes('song=boss6'));assert(final.c.location.href.includes('trialStage=3'));const empty=setup();assert.equal(await empty.api.resumePreview(),false);assert.equal(empty.c.location.href,'select.html?song=boss6');});

test('boss6 unlocks through the completed tier and F13 ECLIPSE requires the ECLIPSE trial',()=>{for(const choice of [0,1,2]){const t=setup({choice,stage:3,life:500});assert(t.api.complete());const save=JSON.parse(t.local.get('rhythmGame'));assert.equal(save.boss6MaxUnlockedDifficulty,choice);for(const index of [0,1,2])assert.equal(t.api.chartLocked('boss6',{difficulty:['BASIC','EXPERT','ECLIPSE'][index]},index,save),index>choice);assert.equal(t.api.chartLocked('song54',{displayDifficulty:'ECLIPSE'},2,save),choice<2);assert(!t.api.chartLocked('song54',{difficulty:'EXPERT'},1,save));assert.equal(save.song54EclipseUnlocked,choice===2);assert(!t.api.chartLocked('future',{difficulty:'ECLIPSE'},2,save));}});
test('completing a lower tier never removes a previously unlocked higher tier',()=>{const t=setup({choice:0,stage:3,life:500});const save=JSON.parse(t.local.get('rhythmGame'));save.boss6MaxUnlockedDifficulty=2;save.boss6EventCompleted=true;t.local.set('rhythmGame',JSON.stringify(save));assert(t.api.complete());assert.equal(JSON.parse(t.local.get('rhythmGame')).boss6MaxUnlockedDifficulty,2);});

test('legacy ECLIPSE completion is retained and EXPERT completion upgrades BASIC without losing it',()=>{const t=setup({choice:1,stage:3,life:500});assert.equal(t.api.maxUnlocked({boss6EventCompleted:true,boss6EclipseUnlocked:true}),2);let save=JSON.parse(t.local.get('rhythmGame'));save.boss6EventCompleted=true;save.boss6EclipseUnlocked=true;t.local.set('rhythmGame',JSON.stringify(save));assert(t.api.complete());save=JSON.parse(t.local.get('rhythmGame'));assert.equal(save.boss6MaxUnlockedDifficulty,2);assert(save.boss6TrialCompletedChoices[1]);assert(save.song54EclipseUnlocked);const expert=setup({choice:1,stage:3,life:500});save=JSON.parse(expert.local.get('rhythmGame'));save.boss6EventCompleted=true;save.boss6MaxUnlockedDifficulty=0;expert.local.set('rhythmGame',JSON.stringify(save));assert(expert.api.complete());assert.equal(JSON.parse(expert.local.get('rhythmGame')).boss6MaxUnlockedDifficulty,1);});

test('first completion queues the correct purple notice and ECLIPSE names remain secret until the ECLIPSE trial clears',()=>{for(const choice of [0,1,2]){const t=setup({choice,stage:3,life:500});t.api.complete();const save=JSON.parse(t.local.get('rhythmGame')),chart={difficulty:'FRACTURE',displayDifficulty:'ECLIPSE'};assert.equal(save.boss6EclipseNoticePending,choice===2?'ECLIPSE UNLOCKED':'??? LEVEL UNLOCKED');assert.equal(t.api.difficultyName(chart,save),choice===2?'ECLIPSE':'???');assert.equal(t.api.difficultyName(chart,save,true),choice===2?'EC':'??');assert(!t.api.chartLocked('newChapter7Song',chart,2,save));assert(t.api.chartLocked('newChapter7Song',{...chart,unlock:{type:'storyRead',storyId:'chapter7_episode3'}},2,save));save.storyRead={chapter7_episode3:true};assert(!t.api.chartLocked('newChapter7Song',{...chart,unlock:{type:'storyRead',storyId:'chapter7_episode3'}},2,save));assert(t.api.chartLocked('hiddenChapter7Song',chart,2,save,{unlock:{type:'flag',key:'hidden7Unlocked'}}));save.hidden7Unlocked=true;assert(!t.api.chartLocked('hiddenChapter7Song',chart,2,save,{unlock:{type:'flag',key:'hidden7Unlocked'}}));}});

test('after consuming the mystery notice, later ECLIPSE completion queues the named notice once',()=>{const first=setup({choice:0,stage:3,life:500});first.api.complete();const prior=JSON.parse(first.local.get('rhythmGame'));assert.equal(prior.boss6EclipseNoticePending,'??? LEVEL UNLOCKED');delete prior.boss6EclipseNoticePending;const later=setup({choice:2,stage:3,life:500});later.local.set('rhythmGame',JSON.stringify(prior));later.api.complete();let save=JSON.parse(later.local.get('rhythmGame'));assert.equal(save.boss6EclipseNoticePending,'ECLIPSE UNLOCKED');assert.equal(later.api.difficultyName({difficulty:'ECLIPSE'},save),'ECLIPSE');delete save.boss6EclipseNoticePending;later.local.set('rhythmGame',JSON.stringify(save));later.api.complete();assert(!JSON.parse(later.local.get('rhythmGame')).boss6EclipseNoticePending);});

test('second and third track failures offer resume with entry life or a full-life restart',async()=>{for(const stage of [1,2])for(const mode of ['resume','restart']){const t=setup({choice:2,stage,life:1234});t.api.failure();let settings=JSON.parse(t.local.get('rhythmGame'));assert.equal(settings.boss6TrialRetry[2].life,1234);assert.equal(settings.boss6TrialRetry[2].stage,stage);const launch=t.api.launch(2);const button=t.created.findLast(n=>n.tag==='button'&&n.attributes['data-retry-choice']===mode);assert(button);assert.equal(t.requests.length,0);button.events.click();await launch;const state=JSON.parse(t.saved.get('glassbeatBoss6TrialV1'));assert.equal(state.stage,mode==='resume'?stage:0);assert.equal(state.life,mode==='resume'?1234:2500);assert(t.c.location.href.includes('song='+ (mode==='restart'?'song52':stage===1?'song5':'song54')));if(mode==='restart')assert.equal(JSON.parse(t.local.get('rhythmGame')).boss6TrialRetry[2],undefined);}});
test('retry selection has exactly two options, no heading or cancel, and retains keyboard focus',async()=>{const t=setup({choice:1,stage:1,life:1800});t.api.failure();const launch=t.api.launch(1),buttons=t.created.filter(n=>n.tag==='button');assert.equal(buttons.length,2);assert(!t.created.some(n=>n.textContent==='キャンセル'||n.textContent==='RETRY TRIAL'));assert(t.created.some(n=>n.textContent==='CONTINUE'));assert(t.created.some(n=>n.textContent==='RESTART'));let prevented=false;t.events.keydown({key:'Escape',preventDefault(){prevented=true;}});assert(prevented);assert.equal(t.requests.length,0);buttons[1].events.click();await launch;assert(t.c.location.href.includes('song=song52'));});
test('both F13 eclipse disclosure paths play noesisintro at disclosure',()=>{assert.equal((source.match(/playEclipseRevealSound\(\);/g)||[]).length,2);assert(source.includes("new root.Audio('sounds/noesisintro.mp3')"));});

test('retry screen shows the original-life gauge, English options and a fade-in',async()=>{const t=setup({choice:2,stage:1,life:1250});t.api.failure();const launch=t.api.launch(2),overlay=t.created.find(n=>n.className==='boss6-trial-retry-choice'),bar=t.created.find(n=>n.className==='trial-retry-life-bar'),fill=t.created.find(n=>n.className==='trial-retry-life-fill');assert.equal(bar.attributes['aria-valuenow'],'1250');assert.equal(fill.style.width,'50%');assert(overlay.classes.has('visible'));assert(!t.created.some(n=>n.textContent?.includes(' / 2500')));assert(!t.created.some(n=>n.textContent==='試練を継続する'||n.textContent==='試練に再び挑む'));t.created.find(n=>n.attributes['data-retry-choice']==='restart').events.click();await launch;const css=fs.readFileSync('scripts/boss6-trial.css','utf8');assert(css.includes('transition:opacity .45s ease'));assert(css.includes('linear-gradient(90deg,#604398,#a774cf 55%,#dfbaff)'));});

test('retry overlay has a detached top-left life gauge and only two buttons in an unframed central group',async()=>{const t=setup({choice:2,stage:2,life:900});t.api.failure();const launch=t.api.launch(2),overlay=t.created.find(n=>n.className==='boss6-trial-retry-choice'),panel=t.created.find(n=>n.className==='trial-retry-options'),life=t.created.find(n=>n.className==='trial-retry-life');assert(overlay.children.includes(life));assert.equal(panel.children.length,2);assert(panel.children.every(n=>n.className==='trial-retry-option'));assert(panel.children.every(n=>n.children[0].tag==='button'));assert(!t.created.some(n=>n.textContent==='F13'));panel.children[0].children[0].events.click();await launch;const css=fs.readFileSync('scripts/boss6-trial.css','utf8');assert(fs.readFileSync('life-hud.css','utf8').includes('left: 60px;'));assert(!css.includes('.boss6-trial-retry-choice>div::before'));});

test('retry uses shared gameplay life geometry and compact hexagonal text-only buttons with external descriptions',async()=>{const t=setup({choice:2,stage:2,life:1200});t.api.failure();const launch=t.api.launch(2),options=t.created.filter(n=>n.className==='trial-retry-option');assert.equal(options.length,2);for(const option of options){const [button,description]=option.children;assert.equal(button.children.length,1);assert.equal(button.children[0].className,'trial-retry-name');assert.equal(description.className,'trial-retry-description');assert.equal(button.attributes['aria-describedby'],description.id);}assert.equal(options[0].children[0].children[0].textContent,'CONTINUE');assert.equal(options[1].children[0].children[0].textContent,'RESTART');const shared=fs.readFileSync('life-hud.css','utf8');assert(shared.includes('#lifeBar, .trial-retry-life-bar {'));assert(shared.includes('#lifeText, .trial-retry-life-label {'));assert(shared.includes('top: 6%;'));assert(shared.includes('width: 240px;'));assert(shared.includes('height: 18px;'));assert(shared.includes('font-size: 14px;'));for(const page of ['game.html','select.html'])assert(fs.readFileSync(page,'utf8').includes('href="life-hud.css?'));options[1].children[0].events.click();await launch;});

test('trial launch uses the shared common offset without overwriting song-specific values',async()=>{const t=setup(),settings=JSON.parse(t.local.get('rhythmGame'));settings.userOffsetMode='common';settings.commonUserOffset=-23;t.local.set('rhythmGame',JSON.stringify(settings));vm.runInContext(fs.readFileSync('scripts/user-offset.js','utf8'),t.c);await t.api.launch(2);assert(t.c.location.href.includes('userOffset=-23'));assert.equal(JSON.parse(t.local.get('rhythmGame')).userOffsets.song52,12);});

test('normal 6-12 replay starts the boss6 preview at the highest unlocked tier without changing trial checkpoints',async()=>{for(const highest of [0,1,2]){const t=setup(),settings=JSON.parse(t.local.get('rhythmGame'));settings.boss6MaxUnlockedDifficulty=highest;settings.boss6EventCompleted=true;settings.boss6TrialCheckpoint={choice:2,stage:1,life:800};t.local.set('rhythmGame',JSON.stringify(settings));assert(await t.api.replayPreview());const state=JSON.parse(t.saved.get('glassbeatBoss6TrialV1'));assert.equal(state.choice,highest);assert.equal(state.life,2500);assert.equal(state.stage,2);assert(state.story12Read);assert(state.storyReplay);assert(t.c.location.href.includes('boss6PreviewResume=1'));assert(t.c.location.href.includes('song=song54'));assert.equal(t.local.get('rhythmGame'),JSON.stringify(settings));const final=setup({...state,stage:3});final.local.set('rhythmGame',JSON.stringify(settings));assert(final.api.complete());assert.equal(final.local.get('rhythmGame'),JSON.stringify(settings));}});
test('6-12 replay cannot create a boss6 unlock when none exists',async()=>{const t=setup();assert.equal(await t.api.replayPreview(),false);assert.equal(t.saved.size,0);assert.equal(t.c.location.href,'select.html?song=boss6');});
