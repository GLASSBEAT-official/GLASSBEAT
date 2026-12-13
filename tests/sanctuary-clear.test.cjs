const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary.js'),'utf8');
const functions = source.slice(source.indexOf('function cancelClearPresentation()'),source.indexOf('function getSanctuaryChartIndex('));
function setup(reduced = false) {
  function element() {
    const classes = new Set();
    return { classList: { add(...xs) { xs.forEach(x => classes.add(x)); }, remove(...xs) { xs.forEach(x => classes.delete(x)); }, toggle(x,on){on?classes.add(x):classes.delete(x);}, contains: x => classes.has(x) } };
  }
  const door = element(), thread = element(), body = element(),gate = element();
  door.classList.add('clear-pending');
  const timers = new Map();
  let next = 0, rendered = 0;
  const c = { yaw: 0, roomAngles: [-72,0,144], pendingClearRoom: 0,
    progress:[2,0,0],$:()=>gate,
    clearPresentationActive: false, clearPresentationTimers: [], difficultyDialog: { open: false },
    rotateHall() {}, renderHall() { rendered++; },
    document: { body, querySelectorAll: () => [thread], querySelector: selector => selector.startsWith('.room-door') ? door : thread },
    window: { matchMedia: () => ({ matches: reduced }) },
    setTimeout(f, ms) { timers.set(++next,{ f,ms }); return next; }, clearTimeout(id) { timers.delete(id); }
  };
  vm.createContext(c); vm.runInContext(functions,c);
  vm.runInContext(source.slice(source.indexOf('function updateGateReadiness('),source.indexOf('function openRoom(')),c);
  return { c,door,thread,body,gate,timers,get rendered() { return rendered; },
    advance(ms) { for (const [id,timer] of [...timers]) if (timer.ms <= ms) { timers.delete(id); timer.f(); } } };
}
test('clear return faces the cleared room, traces first, then lights the lamp', () => {
  const t = setup(); t.c.playClearPresentation(0);
  assert.equal(t.c.yaw,72);
  assert(t.door.classList.contains('clear-pending'));
  t.advance(1400);
  assert(t.door.classList.contains('clear-tracing'));
  assert(t.body.classList.contains('clear-shaking'));
  assert(t.door.classList.contains('clear-pending'));
  t.advance(3150);
  assert(!t.door.classList.contains('clear-pending'));
  assert(t.door.classList.contains('clear-lamp-ignition'));
  assert(t.thread.classList.contains('complete'));
  t.advance(4550);
  assert(!t.c.clearPresentationActive);
  assert.equal(t.c.pendingClearRoom,null);
  assert.equal(t.rendered,1);
});
test('reset cancels pending effects and releases the view', () => {
  const t = setup(); t.c.playClearPresentation(0); t.c.cancelClearPresentation();
  assert.equal(t.timers.size,0);
  assert(!t.c.clearPresentationActive);
  assert(!t.body.classList.contains('clear-presentation'));
});
test('reduced motion skips shake but preserves lamp and gate completion', () => {
  const t = setup(true); t.c.playClearPresentation(0); t.advance(500);
  assert(!t.body.classList.contains('clear-shaking'));
  assert(t.thread.classList.contains('complete'));
  t.advance(700); assert(!t.c.clearPresentationActive);
});
test('the central diamond lights only when all rooms are clear and the last lamp ignites',()=>{
  const t=setup();t.c.progress=[2,2,2];
  t.c.updateGateReadiness();assert(!t.gate.classList.contains('all-rooms-cleared'));
  t.c.playClearPresentation(0);t.advance(1400);
  assert(!t.gate.classList.contains('all-rooms-cleared'));
  t.advance(3150);assert(t.gate.classList.contains('all-rooms-cleared'));
  t.advance(4550);t.c.updateGateReadiness();assert(t.gate.classList.contains('all-rooms-cleared'));
  t.c.progress=[0,0,0];t.c.updateGateReadiness();assert(!t.gate.classList.contains('all-rooms-cleared'));
});
test('a normal revisit restores the completed seal but two cleared rooms do not',()=>{
  const t=setup();t.c.pendingClearRoom=null;t.c.progress=[2,2,1];t.c.updateGateReadiness();
  assert(!t.gate.classList.contains('all-rooms-cleared'));
  t.c.progress=[2,2,2];t.c.updateGateReadiness();assert(t.gate.classList.contains('all-rooms-cleared'));
});
test('each of the three gate curves is bound to exactly one room, including Lyra',()=>{
  const html=fs.readFileSync(require.resolve('../sanctuary.html'),'utf8');
  assert.equal((html.match(/class="gate-thread /g)||[]).length,3);
  for(let i=0;i<3;i++){
    const match=html.match(new RegExp(`class="gate-thread thread-${i}" d="([^"]+)"`));
    assert(match);assert(/[CQT]/.test(match[1]));
  }
});
