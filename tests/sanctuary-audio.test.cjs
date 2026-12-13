const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('puzzle rumble follows actual playback and clears on ending, errors and cancellation',()=>{
 const audio=[],states=[];
 class Audio{constructor(src){this.src=src;this.handlers={};this.paused=true;audio.push(this)}addEventListener(name,fn){this.handlers[name]=fn}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true;this.handlers.pause?.()}}
 const c={Audio,console,document:{hidden:false,addEventListener(){}},window:{addEventListener(){}},localStorage:{getItem:()=>null},SanctuaryMural:{setPuzzleRumble:state=>states.push(state)}};
 vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-audio.js'),'utf8'),c);
 const puzzle=audio.find(a=>a.src==='sounds/puzzle.mp3');c.SanctuaryAudio.solvePuzzle();assert.equal(states.length,0);
 puzzle.handlers.playing();assert.equal(states.at(-1),true);puzzle.handlers.ended();assert.equal(states.at(-1),false);
 puzzle.handlers.playing();puzzle.handlers.error();assert.equal(states.at(-1),false);
 puzzle.handlers.playing();c.SanctuaryAudio.stopPuzzle();assert.equal(states.at(-1),false);assert(puzzle.paused);
});
