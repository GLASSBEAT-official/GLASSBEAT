const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('game.js', 'utf8');
const start = source.indexOf('function unlockSongAchievementTitles(');
const end = source.indexOf('function corruptBoss4PuzzleTrialResultText', start);
function run(song, index, result = {}, save = {}) {
  const info = JSON.parse(fs.readFileSync(`songs/${song}/info.json`, 'utf8'));
  const context = {songInfo: info, currentSong: song, life: 100, missCount: 0, goodCount: 1,
    yellowPerfectCount: 99, getTotalJudgementNoteCount: () => 100, console, ...result};
  vm.createContext(context);
  vm.runInContext(source.slice(start, end), context);
  context.unlockSongAchievementTitles(save, info.charts[index]);
  return save;
}
for (const song of ['boss6','song54']) {
  const definitions=JSON.parse(fs.readFileSync('songs/'+song+'/info.json','utf8')).achievementTitles;
  const eclipseName=condition=>definitions.find(t=>t.condition===condition&&[].concat(t.difficulty).includes('ECLIPSE')).name;
  const fc=eclipseName('fc'),ap=eclipseName('ap');
  test(`${song} ECLIPSE unlocks FC and AP separately and records its display difficulty`, () => {
    const save = run(song, 2);
    let titles = Object.values(save.unlockedTitles);
    assert(titles.some(t => t.name === fc));
    assert(!titles.some(t => t.name === ap));
    assert(titles.every(t => t.achievedDifficulty === 'ECLIPSE'));
    run(song, 2, {goodCount: 0, yellowPerfectCount: 100}, save);
    titles = Object.values(save.unlockedTitles);
    assert(titles.some(t => t.name === ap));
    const original = JSON.stringify(save);
    run(song, 2, {goodCount: 0, yellowPerfectCount: 100}, save);
    assert.equal(JSON.stringify(save), original);
  });
  test(`${song} ECLIPSE does not award FC/AP for a miss or failed clear`, () => {
    for (const result of [{missCount: 1}, {life: 0}]) {
      assert(Object.values(run(song, 2, result).unlockedTitles).every(t => !['fc', 'ap'].includes(t.condition)));
    }
  });
  test(`${song} BASIC and EXPERT retain their own achievements`, () => {
    for (const index of [0, 1]) {
      const titles = Object.values(run(song, index, {goodCount: 0}).unlockedTitles);
      assert(titles.some(t => t.condition === 'fc'));
      assert(titles.some(t => t.condition === 'ap'));
      assert(!titles.some(t => [fc, ap].includes(t.name)));
    }
  });
}
test('boss6 ECLIPSE play title unlocks even on a failed clear', () => {
  assert(Object.values(run('boss6', 2, {life: 0}).unlockedTitles).some(t => t.name === JSON.parse(fs.readFileSync('songs/boss6/info.json','utf8')).achievementTitles.find(x=>x.condition==='play').name));
});
test('song5 ECLIPSE does not receive BASIC/EXPERT titles', () => {
  assert.equal(Object.keys(run('song5', 2, {goodCount: 0}).unlockedTitles).length, 0);
});
