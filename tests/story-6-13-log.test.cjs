const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('6-13 preserves every dialogue line and inline illustration in log playback',()=>{
 const source=fs.readFileSync('story.js','utf8'),script=source.match(/id": "chapter6_episode13",script:`([\s\S]*?)`}/)[1],c={};vm.createContext(c);vm.runInContext(fs.readFileSync('story-log.js','utf8'),c);vm.runInContext(source.slice(source.indexOf('function parseStoryScript('),source.indexOf('function updateStoryTextPosition(')),c);
 const steps=c.parseStoryScript(script),entries=steps.filter(x=>x.type==='log').flatMap(x=>x.entries);
 assert.equal(entries.length,(script.match(/\{speaker:/g)||[]).length);assert(entries.length>100);assert(!steps.some(x=>x.type==='text'&&x.text.trim()));
 for(const image of ['6-13C.png','6-13B.png','6-13.png'])assert(steps.some(x=>x.command==='image:images/story/'+image)||steps.some(x=>x.image==='images/story/'+image));
 assert.equal(entries.at(-1).text,'ブレイカは、部屋を飛び出した。');assert(entries.some(e=>e.speaker==='lyra'&&e.text==='会いに行ってきなよ。'));assert(entries.some(e=>e.speaker==='教団員'));
});
test('boundary dim fades separately from the seal and is removed when leaving the banner',()=>{const css=fs.readFileSync('scripts/boss6-trial.css','utf8'),game=fs.readFileSync('game.js','utf8');assert(css.includes('#trialBoundaryDim{'));assert(css.includes('@keyframes trialBoundaryDim{0%{opacity:0}22%,75%{opacity:1}100%{opacity:0}}'));assert(!css.includes('.trial-boundary-crossed::before{'));assert(game.includes("dim.id='trialBoundaryDim'"));assert(game.includes("document.getElementById('trialBoundaryDim')?.remove()"));});
