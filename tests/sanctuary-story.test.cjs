const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
function setup(){
 const listeners={},nodes=[],audio=[],animations=[];
 const document={body:{appendChild(){}},createElement(tag){const node={tag,style:{},contentWindow:{},setAttribute(){},animate(keyframes,options){animations.push({keyframes,options});return{finished:Promise.resolve(),cancel(){}}},addEventListener(){},replaceChildren(...children){this.children=children},showModal(){this.open=true},close(){this.open=false},focus(){}};nodes.push(node);return node;}};
 const c={document,location:{origin:'http://localhost'},window:{addEventListener:(name,fn)=>listeners[name]=fn},SanctuaryAudio:{suspend:()=>audio.push('pause'),resume:()=>audio.push('resume')}};
 vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-story.js'),'utf8'),c);
 return{api:c.SanctuaryStory,nodes,audio,message:listeners.message,context:c,animations};
}
test('embedded playback reuses story and accepts completion only from its own frame',async()=>{
 const t=setup(),done=t.api.play('chapter6_episode6');const frame=t.nodes[1];
 assert.equal(frame.src,'story.html?source=sanctuary&episode=chapter6_episode6');assert(t.nodes[0].open);
 const data={type:'sanctuary-story-ended',episode:'chapter6_episode6',completed:true};
 t.message({source:{},origin:'http://localhost',data});assert(t.nodes[0].open);
 t.message({source:frame.contentWindow,origin:'https://example.com',data});assert(t.nodes[0].open);
 t.message({source:frame.contentWindow,origin:'http://localhost',data});
 const result=await done;assert(result.completed);assert(!t.nodes[0].open);assert.deepEqual(t.audio,[]);
});
test('closing embedded playback resolves as cancelled without interrupting the BGM',async()=>{
 const t=setup(),done=t.api.play('chapter6_episode7');t.api.close();
 assert.equal((await done).completed,false);assert.deepEqual(t.audio,[]);
 await assert.rejects(t.api.play('../bad'));
});

test('the embedded story forwards a test reset only from the active same-origin frame',()=>{
 const t=setup();let resets=0;t.context.resetSanctuaryTestCheckpoint=()=>resets++;t.api.play('chapter6_episode6');
 const frame=t.nodes[1],data={type:'sanctuary-test-reset'};
 t.message({source:{},origin:'http://localhost',data});assert.equal(resets,0);
 t.message({source:frame.contentWindow,origin:'http://localhost',data});assert.equal(resets,1);t.api.close();
});

test('the dark overlay fades in gently and fades out quickly before completion resolves',async()=>{
 const t=setup(),done=t.api.play('chapter6_episode6');
 assert.equal(t.animations[0].options.duration,550);assert.equal(t.animations[0].keyframes[0].opacity,0);
 t.api.close(true);assert(t.nodes[0].open);
 assert.equal(t.animations[1].options.duration,140);assert.equal(t.animations[1].keyframes[1].opacity,0);
 assert.equal((await done).completed,true);assert(!t.nodes[0].open);
});
test('test reset can close immediately even during the short fade',async()=>{
 const t=setup(),done=t.api.play('chapter6_episode6');t.api.close(false);t.api.close(false,true);
 assert(!t.nodes[0].open);assert.equal((await done).completed,false);
});
