const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(){let screen,hits=0,misses=0,complete=0;const c={};vm.createContext(c);vm.runInContext(fs.readFileSync('scripts/sanctuary/sanctuary-security-timing.js','utf8'),c);const game=c.SanctuarySecurityTiming.create({render:s=>screen=s,onHit:()=>hits++,onMiss:()=>misses++,onComplete:()=>complete++});return{game,get screen(){return screen},get hits(){return hits},get misses(){return misses},get complete(){return complete}}}

test('success accelerates remaining lights, locks rows and keeps all lights green on completion',()=>{
 const t=setup();t.game.start(0);t.game.update(920);const before=t.screen.positions[2];t.game.press(920);t.game.update(1020);assert(Math.abs(t.screen.positions[2]-before)>100/1700*1.3);assert.equal(t.hits,1);
 let now=1020;
 while(t.game.phase!=='complete'&&now<20000){now+=5;t.game.update(now);if(t.game.phase==='running'&&Math.abs(t.screen.positions[t.game.row]-t.screen.centers[t.game.row])<.02)t.game.press(now);}
 assert.equal(t.complete,1);assert.equal(t.hits,3);assert(t.screen.positions.every((p,i)=>Math.abs(p-t.screen.centers[i])<=.06));const final=[...t.screen.positions];t.game.update(now+5000);assert.deepEqual([...t.screen.positions],final);t.game.press(now+6000);assert.equal(t.complete,1);
});
test('a failed second stop clears locks and speed then restarts at the top',()=>{
 const t=setup();t.game.start(0);t.game.press(920);let now=1170;t.game.update(now);
 while(Math.abs(t.screen.positions[1]-t.screen.centers[1])<.1){now+=50;t.game.update(now)}
 t.game.press(now);assert.equal(t.game.phase,'miss');assert.equal(t.misses,1);assert.equal(t.complete,0);t.game.press(now+10);assert.equal(t.misses,1);t.game.update(now+700);assert.equal(t.game.row,0);assert.equal(t.screen.positions[0],0);const initial=t.screen.positions[2];t.game.update(now+800);assert(Math.abs(Math.abs(t.screen.positions[2]-initial)-100/1700)<.001);t.game.stop();t.game.press(now+900);assert.equal(t.game.phase,'idle');
});
