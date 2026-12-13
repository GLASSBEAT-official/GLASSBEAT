const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary.js'),'utf8');
function setup(reduced = false) {
  const nodes = {};
  function element() {
    const classes = new Set();
    return { dataset: {room:'2'},classList:{add(...xs){xs.forEach(x=>classes.add(x));},remove(...xs){xs.forEach(x=>classes.delete(x));},contains:x=>classes.has(x)},setAttribute(k,v){this[k]=v;} };
  }
  const timers = new Map(); let next = 0;
  const c = { $:id=>nodes[id] ||= element(), document:{querySelector:element},window:{matchMedia:()=>({matches:reduced})},progress:[0,0,1],isabelFogTimers:[],setTimeout(f,ms){timers.set(++next,{f,ms});return next;},clearTimeout(id){timers.delete(id);} };
  vm.createContext(c);
  vm.runInContext(source.slice(source.indexOf('const roomSongs ='),source.indexOf('const progress =')),c);
  vm.runInContext(source.slice(source.indexOf('function configureTabletSong('),source.indexOf('function playSongUnlockEffect(')),c);
  return {c,nodes,timers,advance(ms){for(const [id,timer] of [...timers])if(timer.ms<=ms){timers.delete(id);timer.f();}}};
}
test('fog covers the room before song47 replaces the solved board',()=>{
  const t=setup();t.c.playIsabelFogUnlock();
  assert(t.nodes.isabelFog.classList.contains('fog-active'));
  assert(t.nodes.roomView.classList.contains('unlocking'));
  assert.equal(t.nodes.tabletSongImage.src,'songs/song47/jacket.png');
  assert(!t.nodes.roomView.classList.contains('song-revealed'));
  t.advance(2300);
  assert(t.nodes.roomView.classList.contains('song-revealed'));
  assert(t.nodes.roomView.classList.contains('unlocking'));
  assert.equal(t.nodes.tabletSong.dataset.songId,'song47');
  t.advance(5800);
  assert(!t.nodes.isabelFog.classList.contains('fog-active'));
  assert(!t.nodes.roomView.classList.contains('unlocking'));
});
test('leaving/resetting cancels the fog and its pending jacket swap',()=>{
  const t=setup();t.c.playIsabelFogUnlock();t.c.cancelIsabelFog();
  assert.equal(t.timers.size,0);
  assert(!t.nodes.isabelFog.classList.contains('fog-active'));
  assert(!t.nodes.roomView.classList.contains('unlocking'));
  assert(!t.nodes.roomView.classList.contains('song-revealed'));
});
test('reduced-motion fog uses a short dissolve',()=>{
  const t=setup(true);t.c.playIsabelFogUnlock();t.advance(200);
  assert(t.nodes.roomView.classList.contains('song-revealed'));
  t.advance(650);assert(!t.nodes.isabelFog.classList.contains('fog-active'));
});
