const test = require('node:test');
const assert = require('node:assert/strict');
const board = require('../scripts/sanctuary/sanctuary-mirrors.js');
const solution = [1,0,1,1,1,1,0,0,1,1,1,0,0,0,0,1,1,1,0,1];

test('the photographed board has a simultaneous three-ray solution', () => {
  assert.equal(board.mirrors.length, 20);
  const occupied = [...board.mirrors,...board.starts,...board.goals].map(p => `${p.r},${p.c}`);
  assert.equal(new Set(occupied).size, occupied.length);
  for (let source = 0; source < 3; source++) {
    const result = board.trace(solution, source);
    assert.equal(result.success, true);
    assert.equal(result.goal, source);
    assert.deepEqual(result.points.at(-1), board.goals[source]);
    assert.ok(result.points.length > 5);
    // No source or destination is passed through on the way to the destination.
    for (const p of result.points.slice(1,-1)) {
      assert.ok(![...board.starts,...board.goals].some(q => q.r === p.r && q.c === p.c));
    }
  }
});

test('the initial mirror layout is not already solved', () => {
  const initial = board.mirrors.map(p => p.orientation);
  assert.equal([0,1,2].every(i => board.trace(initial,i).success), false);
});

test('a wrong-number glass absorbs the ray without succeeding', () => {
  const orientations = board.mirrors.map((m,i) => (400 >> i) & 1);
  const result = board.trace(orientations,2);
  assert.equal(result.reason, 'goal');
  assert.equal(result.success, false);
  assert.notEqual(result.goal, 2);
  assert.deepEqual(result.points.at(-1), board.goals[result.goal]);
});

test('a source absorbs incoming light instead of passing it through', () => {
  const saved = board.starts[1];
  const source = board.starts[0];
  board.starts[1] = { r: source.r + source.dy, c: source.c + source.dx, dx: 1, dy: 0 };
  try {
    const result = board.trace(solution,0);
    assert.equal(result.reason, 'source');
    assert.equal(result.success, false);
    assert.equal(result.points.length, 2);
  } finally { board.starts[1] = saved; }
});

test('all mirror combinations in a representative sample terminate', () => {
  for (let mask = 0; mask < 4096; mask++) {
    const orientations = board.mirrors.map((m,i) => (mask >> i) & 1);
    for (let source = 0; source < 3; source++) {
      const result = board.trace(orientations,source);
      assert.ok(result.points.length <= 8 * 8 * 4 + 2);
      assert.ok(['goal','source','edge','loop'].includes(result.reason));
    }
  }
});
