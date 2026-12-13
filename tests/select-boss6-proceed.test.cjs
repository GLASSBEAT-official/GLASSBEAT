const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');const source=fs.readFileSync('select.js','utf8');
test('all current and future ECLIPSE charts require boss6 completion, while FRACTURE stays visible',()=>{let save={};const c={songList:[{id:'song5',info:{charts:[{difficulty:'BASIC'},{difficulty:'EXPERT'},{difficulty:'ECLIPSE'}]}},{id:'future',info:{charts:[{difficulty:'BASIC'},{difficulty:'FRACTURE'},{difficulty:'EXPERT'},{difficulty:'FRACTURE',displayDifficulty:'ECLIPSE'}]}}],Boss6Trial:require('../scripts/boss6-trial.js'),getSaveData:()=>save};vm.createContext(c);vm.runInContext(source.slice(source.indexOf('function isEclipseDifficultyHidden('),source.indexOf('function isSongLocked(')),c);assert(c.isEclipseDifficultyHidden('song5',2));assert(c.isEclipseDifficultyHidden('future',3));assert(!c.isEclipseDifficultyHidden('future',1));save.song5EclipseUnlocked=true;assert(c.isEclipseDifficultyHidden('song5',2));save.boss6EventCompleted=true;assert(!c.isEclipseDifficultyHidden('song5',2));assert(!c.isEclipseDifficultyHidden('future',3));});
test('Red START appears only after 6-11 and launches the chosen trial exactly once',async()=>{
 let save={},click,calls=[];const c={boss6EventDifficulty:2,stopBoss6ReturnAudio(){},Boss6Trial:{launch:async value=>calls.push(value)},getSaveData:()=>save,document:{createElement:()=>({setAttribute(){},addEventListener:(type,fn)=>click=fn})}};vm.createContext(c);vm.runInContext(source.slice(source.indexOf('function shouldShowBoss6Start('),source.indexOf('function getSongUnlockMessage(')),c);
 assert(!c.shouldShowBoss6Start('boss6'));save.storyRead={chapter6_episode11:true};assert(c.shouldShowBoss6Start('boss6'));assert(!c.shouldShowBoss6Start('song54'));const button=c.createBoss6StartButton();assert.equal(button.textContent,'START');const event={preventDefault(){},stopPropagation(){}};await click(event);await click(event);assert.deepEqual(calls,[2]);assert.equal(save.boss6Unlocked,undefined);
});

test('boss6 trial difficulty follows the list and changes every list row without losing the boss6 focus',()=>{
 let saved={boss6TrialDifficulty:2},plateChoice='',renders=0,saves=0;
 const area={children:[],appendChild(button){this.children.push(button)},set innerHTML(value){this.children=[]}};
 const c={selectedDifficulty:1,selectedScrapped:true,selectedScrappedSongId:'song5',selectedSongIndex:0,updateDifficultyColorPlate:chart=>plateChoice=chart.difficulty,getSaveData:()=>saved,setSaveData:value=>saved=JSON.parse(JSON.stringify(value)),getVisibleSongs:()=>[{id:'song5'},{id:'boss6'}],renderSongList(){renders++;},selectSong(index){assert.equal(index,1);area.innerHTML='';c.renderBoss6EventDifficulties(area);},saveLastSelection(){saves++;},document:{createElement:()=>({attributes:{},events:{},setAttribute(k,v){this.attributes[k]=v},addEventListener(k,v){this.events[k]=v}})}};
 vm.createContext(c);vm.runInContext(source.slice(source.indexOf('let boss6EventDifficulty='),source.indexOf('function shouldShowBoss6Start(')),c);
 c.renderBoss6EventDifficulties(area);assert.equal(area.children[1].attributes['aria-pressed'],'true');assert.equal(saved.boss6TrialDifficulty,1);assert.equal(plateChoice,'expert');
 assert.deepEqual(area.children.map(b=>b.attributes['aria-label']),['BASIC レベル？','EXPERT レベル？','??? レベル？']);assert(area.children[2].innerHTML.includes('boss6-secret-noise'));assert(!area.children[2].innerHTML.includes('ECLIPSE'));
 area.children[2].events.click({preventDefault(){},stopPropagation(){}});assert.equal(c.selectedDifficulty,2);assert.equal(saved.boss6TrialDifficulty,2);assert.equal(plateChoice,'eclipse');assert.equal(c.selectedSongIndex,1);assert.equal(renders,1);assert.equal(saves,1);assert(!c.selectedScrapped);assert.equal(area.children[2].attributes['aria-pressed'],'true');
 for(const index of [0,1,2]){c.selectedDifficulty=index;area.innerHTML='';c.renderBoss6EventDifficulties(area);assert.equal(area.children[index].attributes['aria-pressed'],'true');assert.equal(saved.boss6TrialDifficulty,index);}
});

test('entering the locked boss6 trial preserves third difficulty while ordinary hidden ECLIPSE remains concealed',()=>{
 const start=source.indexOf('  const boss6TrialSelection='),end=source.indexOf('  if (selectedDifficulty >=',start),code=source.slice(start,end);
 for(const [id,trial,expected]of [['boss6',true,2],['boss6',false,1],['song54',false,1]]){const c={song:{id},selectedDifficulty:2,selectedScrapped:false,selectedScrappedSongId:'',shouldShowBoss6Start:()=>trial,isSongPrerequisiteLocked:()=>true,isEclipseDifficultyHidden:()=>true};vm.createContext(c);vm.runInContext(code,c);assert.equal(c.selectedDifficulty,expected);}
 const init=source.slice(source.indexOf('    const trialChoice='),source.indexOf('    selectedScrapped = initialScrapped;',source.indexOf('    const trialChoice=')));
 for(const [initialDifficulty,expected]of [[null,2],['1',1],['0',0],['2',2]]){const c={initialSong:'boss6',initialDifficulty,getSaveData:()=>({boss6TrialDifficulty:2}),selectedDifficulty:0};vm.createContext(c);vm.runInContext(init,c);assert.equal(c.selectedDifficulty,expected);}
});

test('first select return after 6-11 plays suspense once and respects normal volume',async()=>{
 let save={storyRead:{chapter6_episode11:true},lastSelection:{songId:'song5'}},played=0;const listeners={},c={getSaveData:()=>save,mapSelectMode:false,loadSettings:()=>({musicVolume:60}),localStorage:{setItem:(k,v)=>save=JSON.parse(v)},document:{addEventListener:(type,fn)=>listeners[type]=fn,removeEventListener:type=>delete listeners[type]},window:{addEventListener(){}},Audio:class{constructor(src){this.src=src;c.audio=this;}play(){played++;return Promise.resolve();}pause(){}}};vm.createContext(c);vm.runInContext(source.slice(source.indexOf('let boss6ReturnAudio='),source.indexOf('let boss6EventDifficulty=')),c);
 assert(c.isBoss6ReturnPending());c.presentBoss6Return();assert.equal(c.audio.src,'sounds/suspense.mp3');assert.equal(c.audio.volume,.6);assert.equal(played,1);assert.equal(save.storyFlags.boss6EntryPresented,true);c.presentBoss6Return();assert.equal(played,1);
 save={storyRead:{chapter6_episode11:false}};assert(!c.isBoss6ReturnPending());save.storyRead.chapter6_episode11=true;c.mapSelectMode=true;assert(!c.isBoss6ReturnPending());
 assert(source.includes("const initialSong = boss6ReturnPending ? 'boss6'"));
});

test('the trial boss6 row shows a purple question mark on the third difficulty without exposing other hidden charts',()=>{
 const start=source.indexOf('    const trialThird='),end=source.indexOf('    const titleViewport =',start),code=source.slice(start,end);
 for(const [id,trial,showPurple]of [['boss6',true,true],['boss6',false,false],['song54',false,false]]){
  const text={innerHTML:''},c={selectedDifficulty:2,song:{id,info:{artist:'???',charts:[{difficulty:'BASIC',level:1},{difficulty:'EXPERT',level:10},{difficulty:'FRACTURE',displayDifficulty:'ECLIPSE',level:15.8}]}},shouldShowBoss6Start:()=>trial,isSongPrerequisiteLocked:()=>true,isEclipseDifficultyHidden:()=>true,isBoss3SequenceDifficultyLocked:()=>false,isBoss4DifficultyLocked:()=>false,shouldHideSongInfo:true,text,getDisplayedChartLevel:()=>{throw Error('hidden level exposed');}};
  vm.createContext(c);vm.runInContext(code,c);if(showPurple){assert(text.innerHTML.includes('songItemLevel diff-eclipse'));assert(text.innerHTML.includes('>?<span class="boss6-secret-noise"'));assert(text.innerHTML.includes('boss6-list-mystery'));assert(text.innerHTML.includes('aria-hidden="true"')); assert(!text.innerHTML.includes('songItemLevelPlaceholder'));}else assert(text.innerHTML.includes('songItemLevelPlaceholder'));
 }
});
