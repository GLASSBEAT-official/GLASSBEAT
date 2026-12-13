const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('game.js','utf8');
function setup(){
 let plays=0,videoPlays=0,pausedMusic=0,pausedCrossed=0;const timers=[],nodes=[];
 const c={URLSearchParams,location:{search:'?boss6PreviewResume=1'},boss6TrialState:{story12Read:true,choice:2},getDisplayedChartLevel:String,boss6PreviewActive:false,boss6PreviewLeaving:false,boss6PreviewAudio:null,boss6TrialMode:true,currentSong:'song54',boss6TrialFailed:false,life:1000,Boss6Trial:{presenting:false},started:true,starting:false,paused:false,normalClearReady:true,keys:{a:true},pauseButton:{disabled:false},musicVolume:.7,clearGuardianSlip(){},pauseMusicPlayback(){pausedMusic++;},trialCrossedSE:{pause(){pausedCrossed++;}},document:{documentElement:{classList:{remove(){}}},getElementById:()=>null,createElement(tag){const n={tag,style:{},events:{},setAttribute(){},appendChild(){},addEventListener(k,fn){this.events[k]=fn;},pause(){this.paused=true;},play(){videoPlays++;this.events.playing?.();return Promise.resolve();},classList:{add(k){n.visible=k==='visible';}}};nodes.push(n);return n;},body:{appendChild(){}}},requestAnimationFrame:fn=>fn(),setTimeout(fn,ms){timers.push({fn,ms});},Audio:class{constructor(src){this.src=src;this.events={};}addEventListener(k,fn){this.events[k]=fn;}pause(){this.paused=true;}play(){plays++;return Promise.resolve();}},console};
 c.Boss6PreviewSecond={play(options){c.second=options;options.onVideo(c.boss6PreviewVideo);},fadeOut(){}};
 vm.createContext(c);vm.runInContext(source.slice(source.indexOf('function beginBoss6TrialPreview()'),source.indexOf('function updateTrialBoundaryCrossed(')),c);return{c,timers,nodes,get plays(){return plays;},get videoPlays(){return videoPlays;},get pausedMusic(){return pausedMusic;},get pausedCrossed(){return pausedCrossed;}};
}
test('F13 fades to lasting black before playing boss6preview once and freezes gameplay',()=>{
 const t=setup(),c=t.c;assert(c.beginBoss6TrialPreview());assert(c.boss6PreviewActive);assert(!c.started);assert(c.starting);assert(c.paused);assert(!c.keys.a);assert(c.pauseButton.disabled);assert.equal(t.pausedMusic,1);assert.equal(t.pausedCrossed,1);assert.equal(t.nodes[0].id,'boss6TrialPreviewBlackout');assert(t.nodes[0].visible);assert.equal(t.plays,0);assert.equal(t.timers[0].ms,900);
 assert.equal(c.beginBoss6TrialPreview(),false);assert.equal(t.timers.length,1);t.timers[0].fn();assert.equal(t.plays,0);assert.equal(t.timers[1].ms,1500);assert.equal(t.videoPlays,0);t.timers[1].fn();assert.equal(t.plays,1);assert.equal(c.boss6PreviewAudio.src,'sounds/boss6preview.mp3');assert.equal(c.boss6PreviewAudio.volume,.7);assert.equal(t.timers[2].ms,2000);assert.equal(t.videoPlays,0);t.timers[2].fn();assert.equal(t.videoPlays,1);assert.equal(c.boss6PreviewVideo.src,'assets/bg/boss6.mp4');assert(c.boss6PreviewVideo.muted);assert(c.boss6PreviewVideo.playsInline);assert(c.boss6PreviewVideo.visible);assert.equal(t.nodes.length,2);
});
test('preview is unavailable outside a live F13 trial or during its intro',()=>{
 for(const patch of [{boss6TrialMode:false},{currentSong:'song52'},{life:0},{boss6TrialFailed:true},{Boss6Trial:{presenting:true}}]){const t=setup();Object.assign(t.c,patch);assert.equal(t.c.beginBoss6TrialPreview(),false);assert.equal(t.nodes.length,0);}
});
test('Ctrl+Shift+C on trial F13 is captured before the ordinary force-clear shortcut',()=>{
 let handler,calls=0;const c={boss6PreviewActive:false,boss6TrialMode:true,currentSong:'song54',debugReplayBoss6FromF13(){calls++;},window:{addEventListener(type,fn,options){assert(options.capture);handler=fn;}}};vm.createContext(c);const start=source.indexOf('// TODO(boss4):');vm.runInContext(source.slice(start,source.indexOf('function spawnSong35LightLine(',start)),c);
 let stopped=0;handler({ctrlKey:true,shiftKey:true,code:'KeyC',repeat:false,preventDefault(){},stopImmediatePropagation(){stopped++;}});assert.equal(calls,1);assert.equal(stopped,1);c.boss6PreviewActive=true;handler({code:'Space',preventDefault(){},stopImmediatePropagation(){stopped++;}});assert.equal(stopped,2);assert.equal(calls,1);
});

test('the preview audio ending fades the movie to black before entering the final exactly once',async()=>{
 const t=setup(),c=t.c;let entered=0;c.Boss6Trial.enterFinal=async life=>{assert.equal(life,1000);entered++;};
 c.beginBoss6TrialPreview();t.timers[0].fn();t.timers[1].fn();t.timers[2].fn();
 assert.equal(entered,0);c.boss6PreviewVideo.events.ended();assert(c.second);c.second.onEnded();assert(!c.boss6PreviewLeaving);c.boss6PreviewAudio.events.ended();assert(c.boss6PreviewLeaving);assert.equal(t.timers[3].ms,1050);assert.equal(entered,0);
 c.finishBoss6TrialPreview();assert.equal(t.timers.length,4);await t.timers[3].fn();assert.equal(entered,1);assert(c.boss6PreviewVideo.paused);assert(c.boss6PreviewAudio.paused);
});

test('before story 6-12, blackout routes to the story without playing preview or video',()=>{const t=setup();t.c.location.search='';let routed=0;t.c.Boss6Trial.story=life=>{assert.equal(life,1000);routed++;};assert(t.c.beginBoss6TrialPreview());assert.equal(t.nodes.length,1);assert.equal(t.timers[0].ms,900);t.timers[0].fn();assert.equal(routed,1);assert.equal(t.plays,0);assert.equal(t.videoPlays,0);});

test('preview audio ending starts blackout immediately even while boss6B is still playing',()=>{const t=setup(),c=t.c;c.beginBoss6TrialPreview();t.timers[0].fn();t.timers[1].fn();t.timers[2].fn();c.boss6PreviewVideo.events.ended();assert(c.second);assert(!c.boss6PreviewLeaving);c.boss6PreviewAudio.events.ended();assert(c.boss6PreviewLeaving);assert.equal(t.timers.at(-1).ms,1050);});
