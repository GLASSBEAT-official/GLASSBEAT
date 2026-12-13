const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../game.js'),'utf8').replace(/\r\n/g,'\n');
function extract(name) {
  const start = source.indexOf(`function ${name}(`);
  const end = source.indexOf('\nfunction ',start + 1);
  return source.slice(start,end);
}
function setup(life = 5) {
  const elements = {};
  const element = () => ({ style: {}, classList: { add() {}, remove() {} } });
  const timers = [];
  let sounds = 0, fades = 0;
  const context = {
    boss6TrialMode:false,
    sanctuaryMode: true, selectableChallenge:false,sanctuaryBulletEvent:false,sanctuaryGuardianEvent:false,facilityAssistReviving:false,sanctuaryFailureTriggered: false, song19StoryChallenge: false,
    mapMode: false, activeMapPiece: null, life, maxLife: 2500, started: true,
    clearGuardianSlip(){},tryFacilityAssistRevive(){return false;},normalClearReady: true, keys: { a: true }, pauseButton: {}, retryButton: {},
    comboText: element(), damageTakenDuringPlay: 0, boss3Intro: false,
    activePartnerSkill: { type: 'emergencyHeal', amount: 1000, threshold: 200 },
    emergencyHealUsed: false, music: {},
    gameOverSE: { play() { sounds++; return Promise.resolve(); } },
    fadeOutAudio() { fades++; }, updateLifeBar() {},
    document: { getElementById(id) { return elements[id] ||= element(); } },
    setTimeout(f) { timers.push(f); }, location: {}, console
  };
  vm.createContext(context);
  for (const name of ['isHardGaugeActive','checkFailure','triggerSanctuaryFailure','applyEmergencyHealSkill','applyHardGaugeGoodDamage','healLife']) {
    vm.runInContext(extract(name),context);
  }
  // Exercise the result gate before unrelated result rendering begins.
  const prefix = source.slice(source.indexOf('function showResult()'),source.indexOf('  if (boss4SecondTrialGameplayActive)',source.indexOf('function showResult()')));
  vm.runInContext(prefix + '\n return "result";\n}',context);
  return { c: context, elements, timers, get sounds() { return sounds; }, get fades() { return fades; } };
}

test('all sanctuary difficulties force hard gauge without changing ordinary play', () => {
  const { c } = setup();
  assert(c.isHardGaugeActive());
  c.sanctuaryMode = false;
  assert(!c.isHardGaugeActive());
  c.mapMode = true; c.activeMapPiece = { gauge: 'hard' };
  assert(c.isHardGaugeActive());
});

test('GOOD reaching zero fails immediately, cannot revive, and returns to sanctuary once', () => {
  const t = setup(5), c = t.c;
  c.applyHardGaugeGoodDamage();
  assert.equal(c.life, 0);
  assert.equal(c.started, false);
  assert.equal(c.normalClearReady, false);
  assert.equal(c.keys.a, false);
  assert.equal(c.pauseButton.disabled, true);
  assert.equal(t.elements.unlockFailedText.textContent, 'UNLOCK FAILED');
  c.healLife(1000, { allowRevive: true });
  c.checkFailure(); c.showResult();
  assert.equal(c.life, 0);
  assert.equal(c.showResult.called, undefined);
  assert.equal(t.sounds, 1);
  assert.equal(t.fades, 1);
  assert.equal(t.timers.length, 1);
  t.timers[0]();
  assert.equal(c.location.href, 'sanctuary.html');
});

test('completed sanctuary results disable RETRY immediately', () => {
  const { c } = setup(100);
  assert.equal(c.showResult(), 'result');
  assert.equal(c.retryButton.disabled, true);
});

test('zero-life result entry takes failure route instead of saving a clear', () => {
  const { c, timers } = setup(0);
  c.showResult();
  assert.equal(c.showResult.called, undefined);
  assert.equal(c.sanctuaryFailureTriggered, true);
  assert.equal(timers.length, 1);
});

test('song57 event failure returns to its guardian passage',()=>{const t=setup(0);t.c.sanctuaryGuardianEvent=true;t.c.checkFailure();assert.equal(t.timers.length,1);t.timers[0]();assert.equal(t.c.location.href,'sanctuary.html?return=guardian-failed');});

test('song57 result SELECT and pause BACK route to the guardian passage',()=>{
 const start=source.indexOf('function goToSelect()'),end=source.indexOf('retryButton.addEventListener',start),c={boss6TrialMode:false,resultBGM:{pause(){},currentTime:0},blackOverlay:{classList:{add(){}}},setTimeout:f=>f(),getSaveData:()=>({}),mapAttemptFailed:false,currentMapPieceId:null,mapPieceWasNewlyCleared:false,sanctuaryMode:true,sanctuaryBulletEvent:false,sanctuaryGuardianEvent:true,location:{}};vm.createContext(c);vm.runInContext(source.slice(start,end),c);c.goToSelect();assert.equal(c.location.href,'sanctuary.html?return=guardian');
});
