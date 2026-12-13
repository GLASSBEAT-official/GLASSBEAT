const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('image input is discarded, held keys stay blocked after reveal, and old clicks are not replayed',()=>{
 let time=1000;const handlers={};const c={performance:{now:()=>time},document:{body:{classList:{contains:()=>true}},addEventListener:(type,fn)=>handlers[type]=fn}};vm.createContext(c);vm.runInContext(fs.readFileSync('story-input-guard.js','utf8'),c);
 function send(type,fields={}){let stopped=false,prevented=false;handlers[type]({timeStamp:time,preventDefault(){prevented=true},stopImmediatePropagation(){stopped=true},...fields});return stopped&&prevented;}
 c.StoryInputGuard.begin();assert(send('keydown',{code:'Space'}));assert(send('pointerdown',{pointerId:1}));assert(send('click'));c.StoryInputGuard.end();time=2000;assert(send('keydown',{code:'Space',repeat:true}));assert(send('keyup',{code:'Space'}));assert(send('pointerup',{pointerId:1}));time=2300;assert(send('click',{timeStamp:1050}));assert(send('keydown',{code:'Enter',repeat:true}));assert(!send('keydown',{code:'Enter',repeat:false}));assert(!send('click')); 
});
