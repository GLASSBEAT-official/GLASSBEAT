const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary.js'), 'utf8');
const playSource = source.slice(source.indexOf('function getSanctuaryChartIndex('));
const song53 = require('../songs/song53/info.json');

function setup(difficulty = 'fracture', charts = song53.charts) {
  const timers = new Map();
  let timerId = 0, clicks, sounds = 0, requests = 0;
  const element = () => ({
    style: {}, classList: { add() {}, remove() {}, contains() { return false; } },
    getBoundingClientRect: () => ({ left: 100, top: 100, width: 240, height: 240 }),
    addEventListener(event, handler) { clicks = handler; }
  });
  const nodes = Object.fromEntries(['roomView','sanctuaryPlayJacket','sanctuaryPlayBlack','puzzleCaption'].map(id => [id, element()]));
  const context = {
    launchingPlay: false, enteringRoom: false, currentView: 'room', activeRoom: 0,
    launchGeneration: 0, launchTimer: null, sanctuaryDifficulty: difficulty,
    SanctuarySongPuzzle: { solved: true }, difficultyDialog: { showModal() {} },
    SanctuaryIsabelPuzzle: { solved: true },
    SanctuaryLyraPuzzle: { solved: true },
    sanctuaryStartSound: { pause() {}, play() { sounds++; return Promise.resolve(); } },
    closeDifficultyChoices() {},
    $: id => nodes[id], document: { body: element(), querySelector: element },
    localStorage: { getItem: () => JSON.stringify({ userOffsets: { song53: -12, song47: 7, song50: -4 } }) },
    fetch: async () => { requests++; return { ok: true, json: async () => ({ charts }) }; },
    requestAnimationFrame: callback => callback(),
    setTimeout(callback) { timers.set(++timerId, callback); return timerId; },
    clearTimeout(id) { timers.delete(id); },
    location: {}, console
  };
  vm.createContext(context);
  vm.runInContext(source.slice(source.indexOf('const roomSongs ='),source.indexOf('const progress =')),context);
  vm.runInContext(playSource, context);
  return { context, click: () => clicks(), get sounds() { return sounds; }, get requests() { return requests; },
    flush() { [...timers.values()].forEach(callback => callback()); timers.clear(); } };
}

test('song53 uses BASIC, EXPERT, and falls back from FRACTURE to EXPERT', async () => {
  for (const [difficulty, expected] of [['basic',0],['expert',1],['fracture',1]]) {
    const play = setup(difficulty);
    await play.click(); play.flush();
    const url = new URL(play.context.location.href, 'https://example.test/');
    assert.equal(url.searchParams.get('song'), 'song53');
    assert.equal(Number(url.searchParams.get('difficulty')), expected);
    assert.equal(url.searchParams.get('userOffset'), '-12');
    assert.equal(url.searchParams.get('mode'), 'sanctuary');
    assert.equal(play.sounds, 1);
  }
});

test('a real FRACTURE chart is preferred, using its metadata index', async () => {
  const play = setup('fracture', [{ difficulty: 'FRACTURE' }, { difficulty: 'EXPERT' }]);
  await play.click(); play.flush();
  assert.ok(play.context.location.href.includes('difficulty=0'));
});

test('double tapping starts only one request and one sound', async () => {
  const play = setup();
  await Promise.all([play.click(), play.click()]); play.flush();
  assert.equal(play.requests, 1);
  assert.equal(play.sounds, 1);
});

test('resetting while metadata is loading cancels the pending launch', async () => {
  const play = setup();
  let resolve;
  play.context.fetch = () => new Promise(done => { resolve = done; });
  const pending = play.click();
  play.context.cancelSanctuaryLaunch();
  resolve({ ok: true, json: async () => song53 });
  await pending; play.flush();
  assert.equal(play.context.location.href, undefined);
  assert.equal(play.sounds, 0);
});

test('unsolved puzzles cannot launch a song', async () => {
  const play = setup();
  play.context.SanctuarySongPuzzle.solved = false;
  await play.click(); play.flush();
  assert.equal(play.requests, 0);
  assert.equal(play.context.location.href, undefined);
});

test('Isabel launches song47, uses its offset, and falls back from FR to EX', async () => {
  const song47 = require('../songs/song47/info.json');
  const play = setup('fracture',song47.charts);
  play.context.activeRoom = 2;
  await play.click(); play.flush();
  const url = new URL(play.context.location.href,'https://example.test/');
  assert.equal(url.searchParams.get('song'),'song47');
  assert.equal(url.searchParams.get('room'),'isabel');
  assert.equal(url.searchParams.get('difficulty'),'1');
  assert.equal(url.searchParams.get('userOffset'),'7');
});
test('Lyra launches song50 with the selected difficulty and its own offset', async () => {
  const song50 = require('../songs/song50/info.json');
  const play = setup('fracture',song50.charts);play.context.activeRoom=1;
  await play.click();play.flush();
  const url=new URL(play.context.location.href,'https://example.test/');
  assert.equal(url.searchParams.get('song'),'song50');
  assert.equal(url.searchParams.get('room'),'lyra');
  assert.equal(url.searchParams.get('difficulty'),'1');
  assert.equal(url.searchParams.get('userOffset'),'-4');
});
