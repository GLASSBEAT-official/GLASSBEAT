const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const rules = require('../scripts/sanctuary/sanctuary-lights-out.js');

test('starts with black corners and a white locked center', () => {
  assert.deepEqual(rules.initial(),[false,true,false,true,true,true,false,true,false]);
  assert(!rules.isSolved(rules.initial()));
});
test('press toggles only self and orthogonal neighbors, never the center', () => {
  const before = rules.initial();
  const after = rules.press(before,1);
  assert.deepEqual(after,[true,false,true,true,true,true,false,true,false]);
  assert.deepEqual(before,rules.initial());
  assert.deepEqual(rules.press(before,4),before);
});
test('corner press does not wrap around edges or touch diagonal cells', () => {
  assert.deepEqual(rules.press(rules.initial(),0),[true,false,false,false,true,true,false,true,false]);
});
test('all combinations preserve the locked center; valid presses are reversible', () => {
  for (let mask = 0; mask < 256; mask++) {
    let cells = rules.initial();
    const indices = [0,1,2,3,5,6,7,8];
    indices.forEach((index,bit) => { if (mask & (1 << bit)) cells = rules.press(cells,index); });
    assert.equal(cells[4],true);
    for (const index of indices) assert.deepEqual(rules.press(rules.press(cells,index),index),cells);
  }
});
test('all white is reachable without unlocking or pressing the center', () => {
  const cells = [0,2,6,8].reduce((state,index) => rules.press(state,index),rules.initial());
  assert(rules.isSolved(cells));
});

function browser(saved,postExploration=false) {
  let stored = saved, completed = 0;
  const buttons = Array.from({length:9},(_,index) => ({ dataset: {lightCell: String(index)},
    classList: { toggle() {} }, setAttribute(k,v) {this[k]=v;}, addEventListener(t,f) { this[t] = f; }
  }));
  const host = { querySelector: () => ({classList:{toggle(){}}}), querySelectorAll: () => buttons };
  const context = { SanctuaryBetrayalEnding:{complete:postExploration},localStorage:{getItem:()=>stored,setItem:(key,v)=>stored=v},console };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-lights-out.js'),'utf8'),context);
  const puzzle = context.SanctuaryIsabelPuzzle;
  puzzle.mount(host,()=>completed++);
  return { puzzle,buttons,host,get stored(){return stored},get completed(){return completed} };
}
test('browser interaction saves success once and keeps the center disabled', () => {
  const ui = browser(null);
  assert(ui.buttons[4].disabled);
  ui.buttons[4].click();
  for (const index of [0,2,6,8]) ui.buttons[index].click();
  assert(ui.puzzle.solved);
  assert.equal(ui.completed,1);
  ui.buttons[0].click(); assert.equal(ui.completed,1);
  const restored = browser(ui.stored);
  assert(restored.puzzle.solved);
  restored.puzzle.reset();
  assert(!restored.puzzle.solved);
  assert.deepEqual(JSON.parse(restored.stored),rules.initial());
});
test('a saved board with a black center is rejected', () => {
  const ui = browser(JSON.stringify(Array(9).fill(false)));
  assert(!ui.puzzle.solved);
  for (const index of [0,2,6,8]) ui.buttons[index].click();
  assert(ui.puzzle.solved);
});

test('practice starts unsolved, preserves clear data and has no unlock callback',()=>{const saved=JSON.stringify(Array(9).fill(true)),ui=browser(saved);ui.puzzle.beginPractice();ui.puzzle.mount({querySelector:()=>({classList:{toggle(){}}}),querySelectorAll:()=>ui.buttons},()=>{});assert.equal(ui.puzzle.solved,true);assert.equal(ui.buttons[0].disabled,false);assert.equal(ui.buttons[0]['aria-pressed'],'false');for(const i of [0,2,6,8])ui.buttons[i].click();assert.equal(ui.stored,saved);assert.equal(ui.completed,0);ui.puzzle.endPractice();assert.equal(ui.puzzle.solved,true);});

test('post-exploration Isabel board unlocks only the center and replaces its lock with a red invitation',()=>{const saved=JSON.stringify(Array(9).fill(true)),ui=browser(saved,true);ui.puzzle.beginPractice();ui.puzzle.mount(ui.host,()=>{throw Error('no unlock event');});assert(ui.host.innerHTML.includes('isabel-red-invitation'));assert(!ui.host.innerHTML.includes('class="isabel-lock"'));assert(!ui.host.innerHTML.includes('中央は白で固定'));assert.equal(ui.buttons[4].disabled,false);assert(ui.buttons.every((b,i)=>i===4||b.disabled));ui.buttons[0].click();ui.buttons[4].click();assert(ui.buttons.every(b=>b['aria-pressed']==='false'));assert(ui.buttons.every(b=>b.disabled));assert.equal(ui.puzzle.resetPractice(),true);assert.equal(ui.buttons[4].disabled,false);assert.deepEqual(ui.buttons.map(b=>b['aria-pressed']==='true'),rules.initial());assert.equal(ui.stored,saved);assert.equal(ui.puzzle.solved,true);});
