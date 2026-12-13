const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary.js'),'utf8');
function setup(reduced=false){
  const nodes={};let next=0;const timers=new Map();
  function element(){const classes=new Set();return{dataset:{room:'1'},classList:{add(...xs){xs.forEach(x=>classes.add(x));},remove(...xs){xs.forEach(x=>classes.delete(x));},contains:x=>classes.has(x)},setAttribute(k,v){this[k]=v;}};}
  const c={$:id=>nodes[id]||=(element()),document:{querySelector:element},window:{matchMedia:()=>({matches:reduced})},progress:[0,1,0],lyraRecessTimers:[],setTimeout(f,ms){timers.set(++next,{f,ms});return next;},clearTimeout(id){timers.delete(id);}};
  vm.createContext(c);
  vm.runInContext(source.slice(source.indexOf('const roomSongs ='),source.indexOf('const progress =')),c);
  vm.runInContext(source.slice(source.indexOf('function configureTabletSong('),source.indexOf('function revealIsabelSong(')),c);
  return{c,nodes,timers,advance(ms){for(const[id,t]of [...timers])if(t.ms<=ms){timers.delete(id);t.f();}}};
}
test('Lyra recesses the board before the jacket emerges and releases input afterwards',()=>{
  const t=setup();t.c.playLyraRecessUnlock();
  assert(t.nodes.roomView.classList.contains('lyra-recess-active'));
  assert(t.nodes.roomView.classList.contains('unlocking'));
  assert.equal(t.nodes.tabletSongImage.src,'songs/song50/jacket.png');
  assert(!t.nodes.roomView.classList.contains('song-revealed'));
  t.advance(1900);
  assert(t.nodes.roomView.classList.contains('lyra-jacket-revealing'));
  assert.equal(t.nodes.tabletSong['aria-hidden'],'false');
  t.advance(4300);
  assert(t.nodes.roomView.classList.contains('lyra-song-ready'));
  assert(!t.nodes.roomView.classList.contains('unlocking'));
  assert(!t.nodes.roomView.classList.contains('lyra-recess-active'));
  assert.equal(t.nodes.tabletSong.dataset.songId,'song50');
});
test('leaving or resetting cancels all pending Lyra reveal stages',()=>{
  const t=setup();t.c.playLyraRecessUnlock();t.c.cancelLyraRecess();
  assert.equal(t.timers.size,0);
  assert(!t.nodes.roomView.classList.contains('unlocking'));
  assert(!t.nodes.roomView.classList.contains('song-revealed'));
});
test('restored unlock shows the jacket without replaying the recess sequence',()=>{
  const t=setup();t.c.revealLyraSong();
  assert(t.nodes.roomView.classList.contains('song-restored'));
  assert(t.nodes.roomView.classList.contains('lyra-song-ready'));
  assert.equal(t.timers.size,0);
});
test('reduced motion uses short fades and still reveals the song',()=>{
  const t=setup(true);t.c.playLyraRecessUnlock();t.advance(500);
  assert(t.nodes.roomView.classList.contains('lyra-song-ready'));
  assert(!t.nodes.roomView.classList.contains('unlocking'));
});
