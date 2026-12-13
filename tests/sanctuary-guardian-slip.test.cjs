const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('game.js','utf8').replace(/\r\n/g,'\n');
function extract(name){const start=source.indexOf('function '+name+'('),end=source.indexOf('\nfunction ',start+1);return source.slice(start,end);}
function setup(event=true){
 const classes=new Set();let now=0;
 const c={sanctuaryGuardianEvent:event,sanctuaryMode:event,sanctuaryBulletEvent:false,song19StoryChallenge:false,mapMode:false,guardianSlipUntil:0,guardianSlipLast:null,guardianSlipRate:.03,guardianSlipPaintAt:-Infinity,paused:false,started:true,life:1000,damageTakenDuringPlay:0,sanctuaryFailureTriggered:false,showResult(){},document:{body:{classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}}},getCurrentMs:()=>now,applyEmergencyHealSkill(){},updateLifeBar(){},checkFailure(){if(c.life<=0){c.sanctuaryFailureTriggered=true;c.clearGuardianSlip();}}};vm.createContext(c);for(const name of ['clearGuardianSlip','armGuardianSlip','updateGuardianSlip','isHardGaugeActive'])vm.runInContext(extract(name),c);
 return{c,classes,setTime(t){now=t;},tick(t){now=t;c.updateGuardianSlip(t);}};
}
test('song57 event uses the regular gauge, while other sanctuary events remain hard',()=>{const t=setup();assert(!t.c.isHardGaugeActive());t.c.sanctuaryGuardianEvent=false;assert(t.c.isHardGaugeActive());assert(source.includes("toggle('sanctuaryHardGauge', sanctuaryMode && !sanctuaryBulletEvent && !sanctuaryGuardianEvent)"));});
test('MISS inflicts 30 HP per second for five seconds and stops automatically',()=>{const t=setup();t.c.armGuardianSlip();assert(t.classes.has('guardianSlipActive'));t.tick(1000);assert.equal(t.c.life,970);t.tick(6000);assert.equal(t.c.life,850);assert.equal(t.c.damageTakenDuringPlay,150);assert(!t.classes.has('guardianSlipActive'));t.tick(10000);assert.equal(t.c.life,850);});
test('repeated misses refresh duration instead of multiplying damage',()=>{const t=setup();t.c.armGuardianSlip();t.c.armGuardianSlip();t.tick(2000);assert.equal(t.c.life,940);t.c.armGuardianSlip();t.tick(7000);assert.equal(t.c.life,790);assert.equal(t.c.guardianSlipLast,null);});
test('pausing, results and non-event song57 do not take slip damage',()=>{const t=setup();t.c.armGuardianSlip();t.c.paused=true;t.tick(1000);assert.equal(t.c.life,1000);t.c.paused=false;t.tick(1000);assert.equal(t.c.life,970);t.c.showResult.called=true;t.tick(2000);assert.equal(t.c.life,970);assert(!t.classes.has('guardianSlipActive'));const normal=setup(false);normal.c.armGuardianSlip();normal.tick(5000);assert.equal(normal.c.life,1000);});
test('slip damage can cause the event failure and cannot continue after zero HP',()=>{const t=setup();t.c.life=10;t.c.armGuardianSlip();t.tick(500);assert.equal(t.c.life,0);assert(t.c.sanctuaryFailureTriggered);assert(!t.classes.has('guardianSlipActive'));t.tick(1000);assert.equal(t.c.life,0);});
test('regular MISS damage is preserved and the game clock drives slip damage',()=>{assert(source.slice(source.indexOf('function applyMiss('),source.indexOf('function applyHardGaugeGoodDamage(')).includes('armGuardianSlip();'));assert(source.slice(source.indexOf('function gameLoop()'),source.indexOf('function tryShowScheduledResult(')).includes('updateGuardianSlip(currentMs);'));});


test('miss refraction selects only the missed lanes and refreshes its 1.5 second duration',()=>{
 const panes=Array.from({length:5},()=>({active:false,classList:{add(){this.owner.active=true},remove(){this.owner.active=false}}}));panes.forEach(p=>p.classList.owner=p);
 const timers=new Map();let id=0;const c={sanctuaryGuardianEvent:true,sanctuaryFailureTriggered:false,showResult(){},document:{getElementById:key=>panes[Number(key.replace('guardianLaneWarp',''))]},setTimeout(fn,ms){assert.equal(ms,1500);timers.set(++id,fn);return id},clearTimeout(id){timers.delete(id)}};vm.createContext(c);vm.runInContext(extract('distortGuardianLanes'),c);
 c.distortGuardianLanes({type:'tap',lane:2});assert.deepEqual(panes.map(p=>p.active),[false,false,true,false,false]);
 c.distortGuardianLanes({type:'dual',lanes:[1,3]});assert.deepEqual(panes.map(p=>p.active),[false,true,true,true,false]);assert.equal(timers.size,3);
 for(const fn of timers.values())fn();assert(panes.every(p=>!p.active));
 c.sanctuaryGuardianEvent=false;c.distortGuardianLanes({type:'tap',lane:0});assert(panes.every(p=>!p.active));
});
