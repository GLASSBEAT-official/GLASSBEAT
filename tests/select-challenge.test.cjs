const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('select.js','utf8'),game=fs.readFileSync('game.js','utf8');
function setup(song){let buttons=[],timers=new Map(),id=0;const area={set innerHTML(v){buttons=[]},appendChild(b){buttons.push(b)}};
 const node=()=>({classList:{add(){},toggle(){}},events:{},addEventListener(k,fn){this.events[k]=fn},innerHTML:''});
 const c={shouldShowBoss6Start:()=>false,isEclipseDifficultyHidden:()=>false,isEclipseDifficultyLocked:()=>false,Boss6Trial:{difficultyName:chart=>chart.displayDifficulty||chart.difficulty},getSaveData:()=>({}),selectedScrapped:false,selectedScrappedSongId:'',selectedDifficulty:0,mapSelectMode:false,document:{getElementById:()=>area,createElement:node,querySelector:()=>buttons.find(b=>b.innerHTML.includes('CHALLENGE'))},isMapDifficultyAllowed:()=>true,isBoss3SequenceDifficultyLocked:()=>false,isBoss4DifficultyLocked:()=>false,isRandomMapSelection:()=>false,getDisplayedChartLevel:n=>n,updateDifficultyColorPlate(){},updateBestScore(){},renderSongList(){},saveLastSelection(){},setTimeout(fn,ms){timers.set(++id,{fn,ms});return id},clearTimeout(id){timers.delete(id)}};
 vm.createContext(c);const start=source.indexOf('function getHiddenChart('),end=source.indexOf('function getDifficultyColor(',start);vm.runInContext(source.slice(start,end),c);
 c.renderDifficultyButtons(song);return{c,get buttons(){return buttons},fire(ms){const entry=[...timers].find(([,v])=>v.ms===ms);assert(entry);timers.delete(entry[0]);entry[1].fn()},timers};}
for(const id of ['song18','boss3','song48'])test(id+' reveals gray challenge after a five-second hold',()=>{
 assert(fs.existsSync('songs/'+id+'/challenge.txt'));const song={id,hasChallengeChart:true,challengeChart:{difficulty:'CHALLENGE',level:null},info:{charts:[{difficulty:'BASIC',level:5},{difficulty:'EXPERT',level:10},{difficulty:'FRACTURE',level:15}]}};
 for (const index of [0,1,2]) { const t=setup(song);t.buttons[index].events.pointerdown({type:'pointerdown',button:0});assert.equal(t.c.selectedScrapped,false);t.fire(5000);t.fire(280);assert.equal(t.c.isSelectedChallenge(song),true);assert(t.buttons[index].innerHTML.includes('CHALLENGE'));assert(t.buttons[index].innerHTML.includes('?')); }
});
test('releasing early cancels reveal and SCRAPPED remains available',()=>{
 const song={id:'song45',hasScrappedChart:true,scrappedChart:{difficulty:'SCRAPPED',level:15},info:{charts:[{difficulty:'BASIC',level:5}]}};const t=setup(song);t.buttons[0].events.pointerdown({type:'pointerdown',button:0});t.buttons[0].events.pointerup();assert.equal(t.timers.size,0);assert.equal(t.c.selectedScrapped,false);
 t.buttons[0].events.pointerdown({type:'pointerdown',button:0});t.fire(5000);t.fire(280);assert(t.buttons[0].innerHTML.includes('SCRAPPED'));assert.equal(t.c.isSelectedChallenge(song),false);
});
test('selectable challenge uses its own chart metadata and finishes without a story event',async()=>{
 const c={selectableChallenge:true,enemylessBulletChallenge:true,scrappedDifficulty:false,showResult(){c.result=true}};vm.createContext(c);const start=game.indexOf('function getCurrentChartInfo('),end=game.indexOf('const music =',start);vm.runInContext(game.slice(start,end),c);assert.equal(c.getCurrentChartInfo().difficulty,'CHALLENGE');assert.equal(c.getCurrentChartInfo().file,'challenge.txt');
 const a=game.indexOf('async function startBulletFinalEvent('),b=game.indexOf('  if (bulletFinalEventStarted)',a);vm.runInContext(game.slice(a,b)+'}',c);await c.startBulletFinalEvent();assert.equal(c.result,true);
 assert(source.includes('&bulletChallenge=1&challenge=1'));assert(game.includes('heartPlayer.classList.remove("hidden")'));
});

test('standalone challenge ignores enemy life but waits for every rhythm and damage note',()=>{
 const start=game.indexOf('function checkClear()'),end=game.indexOf('if (getTotalJudgementNoteCount()',start);
 for(const [selectableChallenge,enemylessBulletChallenge] of [[true,true],[false,false],[false,true]]){
  const c={bulletChallenge:true,selectableChallenge,enemylessBulletChallenge,facilityAssistReviving:false,bulletChallengeCleared:false,chart:[{}],chartSpawnCursor:1,chartSpawnQueue:[{}],notes:[{active:true}],damageNotes:[{spawned:true,active:true}],enemyLife:450,showResult(){c.result=true},showBulletEnemyFailure(){c.failure=true},startBulletFinalEvent(){c.event=true}};vm.createContext(c);vm.runInContext(game.slice(start,end)+'}',c);
  c.checkClear();assert(!c.result);c.notes[0].active=false;c.checkClear();assert(!c.result);c.damageNotes[0].active=false;c.checkClear();assert.equal(Boolean(c.result),enemylessBulletChallenge);assert.equal(Boolean(c.failure),!enemylessBulletChallenge);assert(!c.event);
 }
});
test('boss3 standalone branches at measure 66 to the highest unlocked chart',async()=>{
 const a=game.indexOf('function getBoss3BranchDifficultyIndex()'),b=game.indexOf('async function loadSongInfo()',a);
 const start=game.indexOf('async function loadChart()'),end=game.indexOf('  const lines = text.split',start);
 for(const maximum of [0,1,2]){
  const c={selectableChallenge:true,boss3Intro:false,bulletChallenge:true,currentSong:'boss3',BOSS3_INTRO_CHART_FILE:'challenge.txt',BOSS3_BRANCH_MEASURE:66,boss3BranchDifficultyIndex:null,songInfo:{charts:['basic','expert','fracture'].map(file=>({file:file+'.txt',difficulty:file}))},localStorage:{getItem:()=>JSON.stringify({song19MaxClearedDifficulty:maximum})},console:{info(){}},fetch:async path=>({ok:true,text:async()=>path.endsWith('/challenge.txt')?'@bpm,160\n65,0/1,0\n66,0/1,1':'65,0/1,3\n66,0/1,'+(maximum+2)})};
  vm.createContext(c);vm.runInContext(game.slice(a,b)+game.slice(start,end)+'return text;}',c);const text=await c.loadChart();assert.equal(c.boss3BranchDifficultyIndex,maximum);assert(text.includes('65,0/1,0'));assert(!text.includes('66,0/1,1'));assert(text.includes('66,0/1,'+(maximum+2)));assert(!text.includes('65,0/1,3'));
 }
});

test('only the single music note heals 100 HP when collected',()=>{
 const start=game.indexOf('function collectMusicNote('),end=game.indexOf('function checkDamageNoteCollision(',start);
 for(const symbol of ['♪','♬']){const heals=[],c={recordComboJudgement(){},score:0,perfectScore:100,yellowPerfectCount:0,combo:0,maxCombo:0,setTimeout(){},showJudgeText(){},applyJudgementRecoverySkill(){},healLife:(amount,options)=>heals.push({amount,options}),updateComboText(){},updateComboGlow(){},updateJudgeCounters(){},updateScore(){},checkClear(){}};vm.createContext(c);vm.runInContext(game.slice(start,end),c);c.collectMusicNote({active:true,symbol});assert.equal(c.combo,1);assert.equal(heals.length,symbol==='♪'?1:0);if(heals.length){assert.equal(heals[0].amount,100);assert.equal(heals[0].options.allowRevive,true);}}
});

test('temporary D F G H J bindings apply only to the facility event without saving settings',()=>{
 const start=game.indexOf('function createCustomKeyBinding('),end=game.indexOf('const laneKeys =',start);
 for(const [facility,requested,expected]of [[true,true,'dfghj'],[true,false,'ghjkl'],[false,true,'ghjkl']]){
  const c={sanctuaryBulletEvent:facility,params:new URLSearchParams(requested?'temporaryKeys=dfghj':''),keyLayout:'default',savedCustomKeyBindings:null};vm.createContext(c);vm.runInContext(game.slice(start,end)+'globalThis.result=keyBindings.map(b=>b.key).join("");',c);assert.equal(c.result,expected);
 }
});

test('facility assist pauses for sanctuary dialogue, revives once at half HP and resumes the clock',async()=>{
 let close,now=1000;const calls=[],c={facilityAssistEnabled:true,facilityAssistUsed:false,facilityAssistReviving:false,sanctuaryFailureTriggered:false,showResult:{called:false},paused:false,pauseStartedAt:0,performance:{now:()=>now},keys:{d:true},musicStarted:true,pauseMusicPlayback:()=>calls.push('pause'),document:{body:{classList:{add(){},remove(){}}}},SanctuaryRoomDialogue:{say(index,lines){assert.equal(index,1);assert.equal(lines.length,1);assert.equal(typeof lines[0],'string');assert(lines[0].length>0);return new Promise(resolve=>close=resolve)}},life:0,maxLife:2500,updateLifeBar(){},spawnLifeHealParticles:()=>calls.push('heal'),started:true,gameStartTime:100,musicEndedAtPerformance:200,lastBulletDamageAt:0,lastHeartKeyboardMoveAt:0,heartPlayer:{classList:{add(){},remove(){}}},setTimeout(){},bulletInvincibleMs:1500,isMusicPlaybackEnded:()=>false,playMusicPlayback:()=>calls.push('resume')};
 vm.createContext(c);const a=game.indexOf('function tryFacilityAssistRevive()'),b=game.indexOf('function checkFailure()',a);vm.runInContext(game.slice(a,b),c);assert.equal(c.tryFacilityAssistRevive(),true);assert(c.paused);assert.equal(c.keys.d,false);assert.equal(c.tryFacilityAssistRevive(),false);now=2600;close(true);await new Promise(resolve=>setImmediate(resolve));assert.equal(c.life,Math.round(2500/2));assert.equal(c.paused,false);assert.equal(c.facilityAssistReviving,false);assert.equal(c.gameStartTime,1700);assert.equal(c.musicEndedAtPerformance,1800);assert.deepEqual(calls,['pause','heal','resume']);assert.equal(c.tryFacilityAssistRevive(),false);
});

test('all heart challenges shrink damage collision at low speed while music collection stays unchanged',()=>{
 const extract=name=>{const a=game.indexOf('function '+name+'('),b=game.indexOf('\nfunction ',a+1);assert(a>=0&&b>a);return game.slice(a,b)};
 for(const shape of ['circle','diamond','damageLong','musicNote'])for(const speed of [5,10,20]){
  let hits=0,collected=0;const note=shape==='damageLong'?{active:true,type:'damageLong',currentEdges:[{left:0,right:100,center:50,y:-100},{left:0,right:100,center:50,y:100}]}:{active:true,type:shape==='musicNote'?'musicNote':'damage',shape,x:.06,y:0,size:42};
  const c={speed,isHeartDodgeModeActive:()=>true,heartX:0,heartCenterY:0,heartPlayer:{},life:100,selectableChallenge:false,damageNotes:[note],damageHitboxInsetPx:10,applyBulletDamage:()=>hits++,collectMusicNote:()=>collected++};vm.createContext(c);
  vm.runInContext(['pointToSegmentDistance','getDamageCollisionScale','heartHitsDamageLong','checkDamageNoteCollision'].map(extract).join('\n'),c);c.checkDamageNoteCollision();
  if(shape==='musicNote'){assert.equal(collected,1);assert.equal(hits,0);}else assert.equal(hits,speed>=10?1:0);
  assert.equal(c.getDamageCollisionScale(),speed===5?.5:1);c.isHeartDodgeModeActive=()=>false;assert.equal(c.getDamageCollisionScale(),1);
 }
});

test('assist levels preserve prior benefits and only level three removes ordinary miss damage',()=>{
 const a=game.indexOf('const facilityAssistLevel ='),b=game.indexOf('let facilityAssistUsed',a),invincibility=game.match(/const bulletInvincibleMs =[^;]+;/)[0];
 const start=game.indexOf('function applyMiss('),end=game.indexOf('function applyHardGaugeGoodDamage(',start);
 for(const level of [0,1,2,3]){
  const c={sanctuaryBulletEvent:true,params:new URLSearchParams('facilityAssistLevel='+level)};vm.createContext(c);vm.runInContext(game.slice(a,b)+invincibility+'globalThis.values=[facilityAssistLevel,facilityAssistEnabled,bulletInvincibleMs];',c);assert.deepEqual(Array.from(c.values),[level,level>=1,level>=2?1500:900]);
  const m={recordComboJudgement(){},armGuardianSlip(){},facilityAssistLevel:level,mapMode:false,combo:9,song35FinalTrialDistortionActive:false,comboText:{},song35StoryChallenge:false,boss3Intro:false,isHardGaugeActive:()=>false,damageTakenDuringPlay:0,life:1000,applyEmergencyHealSkill(){},updateLifeBar(){},checkFailure(){},missCount:0,updateComboGlow(){},updateJudgeCounters(){}};vm.createContext(m);vm.runInContext(game.slice(start,end),m);m.applyMiss(false);assert.equal(m.life,level>=3?1000:930);assert.equal(m.combo,0);assert.equal(m.missCount,1);
 }
 const c={sanctuaryBulletEvent:false,params:new URLSearchParams('facilityAssistLevel=3')};vm.createContext(c);vm.runInContext(game.slice(a,b)+'globalThis.level=facilityAssistLevel;',c);assert.equal(c.level,0);
});

test('cleared facility SELECT opens story6-8, leaving ordinary CHALLENGE unaffected',()=>{
 const a=game.indexOf('document.getElementById("selectButton").addEventListener("click", async () => {'),b=game.indexOf('  if (boss5IntroMode)',a);
 for(const [event,life,expected] of [[true,100,true],[false,100,false],[true,0,false]]){
  let handler;const c={boss6TrialMode:false,sanctuaryMode:false,sanctuaryBulletEvent:event,life,resultBGM:{pause(){},currentTime:10},blackOverlay:{classList:{add(){}}},setTimeout:fn=>fn(),location:{href:'game.html'},document:{getElementById:()=>({addEventListener:(name,fn)=>handler=fn})}};vm.createContext(c);vm.runInContext(game.slice(a,b)+'});',c);handler();assert.equal(c.location.href.includes('episode=chapter6_episode8'),expected);
 }
 assert(game.includes('if (sanctuaryMode || boss6TrialMode) retryButton.disabled = true;'));
});
