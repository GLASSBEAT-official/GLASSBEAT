const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const model=require('../scripts/sanctuary/sanctuary-midboss-room.js');
function renderer(){
 const nodes={};for(const id of ['midbossArchitecture','midbossScore','midbossLines','midbossParticles','midbossLaunchBeam','midbossLaunchStaff','midbossResidualLines'])nodes[id]={innerHTML:''};
 const frames=new Map();let id=0;
 const c={document:{getElementById:id=>nodes[id]},performance:{now:()=>0},requestAnimationFrame:fn=>{frames.set(++id,fn);return id},cancelAnimationFrame:id=>frames.delete(id)};
 vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-midboss-room.js'),'utf8'),c);
 return{api:c.SanctuaryMidbossRoom,nodes,frames,frame(time){for(const [id,fn]of [...frames]){frames.delete(id);fn(time)}}};
}
test('approach uses parallax rather than scaling the entire room',()=>{
 const before=model.poseAt(0),after=model.poseAt(1);
 const width=(z,pose)=>Math.abs(model.project([50,120,z],pose)[0]-model.project([-50,120,z],pose)[0]);
 const foregroundGrowth=width(0,after)/width(0,before),wallGrowth=width(-550,after)/width(-550,before);
 assert(foregroundGrowth>wallGrowth+.2);assert(after.position[2]<before.position[2]);
});
test('all room, ceiling, pillar and pedestal faces share a finite perspective projection',()=>{
 assert(model.meshes.some(face=>face.points.every(p=>p[1]===model.room.height)));
 assert(model.meshes.some(face=>face.points.every(p=>p[1]===120)));
 for(const pose of [model.poseAt(0),model.poseAt(.5),model.poseAt(1),{position:[20,190,480],target:[400,190,480],focal:620},{position:[0,190,850],target:[0,175,980],focal:620}]){
  for(const face of model.meshes)assert(!/NaN|Infinity/.test(model.polygon(face.points,pose)));
 }
});
test('the renderer projects the open score, light lines and particles with camera movement',()=>{
 const t=renderer();t.api.reset();const first=t.nodes.midbossScore.innerHTML;
 assert(first.includes('<path'));assert(t.nodes.midbossLines.innerHTML.includes('<path'));assert(t.nodes.midbossParticles.innerHTML.includes('<circle'));
 t.api.approach(1500);t.frame(750);assert.notEqual(t.nodes.midbossScore.innerHTML,first);
 const middle=t.nodes.midbossScore.innerHTML;t.frame(1500);assert.notEqual(t.nodes.midbossScore.innerHTML,middle);
 t.api.look(35,-10);assert(!/NaN|Infinity/.test(t.nodes.midbossArchitecture.innerHTML));
 t.api.beginExit();t.api.exitTurn(1);t.api.exitMove(1);assert(!/NaN|Infinity/.test(t.nodes.midbossArchitecture.innerHTML));
});
test('reset cancels a camera animation before it can modify a different view',()=>{
 const t=renderer();t.api.reset();t.api.approach(1500);t.frame(500);t.api.stop();
 const stopped=t.nodes.midbossScore.innerHTML;t.frame(2000);assert.equal(t.nodes.midbossScore.innerHTML,stopped);assert.equal(t.frames.size,0);
});
test('the inscription uses a geometric Japanese font without the previous brush face',()=>{
 const html=fs.readFileSync(require.resolve('../sanctuary.html'),'utf8'),css=fs.readFileSync(require.resolve('../sanctuary.css'),'utf8');
 assert(html.includes('family=DotGothic16'));assert(css.includes("font-family:'DotGothic16'"));assert(!css.includes('Yuji Syuku'));
});

test('launching creates a ceiling beam and five perspective staff lines without invalid geometry',()=>{
 const t=renderer();t.api.setApproach(1);t.api.beginLaunch();
 for(const progress of [0,.33,.5,.65,.8,1]){t.api.launchProgress(progress);
  for(const id of ['midbossArchitecture','midbossLaunchBeam','midbossLaunchStaff'])assert(!/NaN|Infinity/.test(t.nodes[id].innerHTML));
 }
 assert(t.nodes.midbossLaunchStaff.innerHTML.includes('<path'));t.api.cancelLaunch();
});

test('the cleared pedestal has fragmented light and a single extended trembling strand',()=>{
 const t=renderer();t.api.setApproach(1);const markup=t.nodes.midbossResidualLines.innerHTML;
 assert.equal((markup.match(/class="midboss-stuck-line"/g)||[]).length,1);
 assert.equal((markup.match(/class="midboss-broken-line"/g)||[]).length,2);
 assert(!/NaN|Infinity/.test(markup));
 t.api.look(25,-5);assert.notEqual(t.nodes.midbossResidualLines.innerHTML,markup);
});
