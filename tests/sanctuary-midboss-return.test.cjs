const test=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-midboss-return.js'),'utf8');
function run(saved){const calls=[];let removed=false;const c={sessionStorage:{getItem:()=>JSON.stringify(saved),removeItem:()=>removed=true},SanctuaryMidboss:{open:o=>calls.push(o)},console};vm.createContext(c);vm.runInContext(source,c);return{calls,removed};}
test('a passed Noesis resumes the post-performance conversation once',()=>{const t=run({song:'song52',completed:true,at:Date.now()});assert.equal(t.calls[0].resumeCompleted,true);assert(t.removed);});
test('failed or abandoned runs return to retry rather than granting completion',()=>{const t=run({song:'song52',completed:false,at:Date.now()});assert.equal(t.calls[0].resumeCompleted,false);});
test('expired or unrelated return markers cannot start the event',()=>{assert.equal(run({song:'song52',completed:true,at:Date.now()-21600001}).calls.length,0);assert.equal(run({song:'song53',at:Date.now()}).calls.length,0);});
test('only a living song52 sanctuary result marks Noesis complete',()=>{
 const source=fs.readFileSync(require.resolve('../game.js'),'utf8');const start=source.indexOf("  if(sanctuaryMode&&currentSong==='song52'");const end=source.indexOf('  const sanctuaryRoom =',start);const snippet=source.slice(start,end);
 for(const [song,room,life,expected]of [['song52','noesis',10,1],['song52','noesis',0,0],['song53','noesis',10,0],['song52','lyra',10,0]]){
  const writes=[];vm.runInNewContext(snippet,{sanctuaryMode:true,currentSong:song,params:new URLSearchParams({room}),life,localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{setItem:(k,v)=>writes.push(JSON.parse(v))},console});assert.equal(writes.length,expected);if(expected)assert.equal(writes[0].completed,true);
 }
});
