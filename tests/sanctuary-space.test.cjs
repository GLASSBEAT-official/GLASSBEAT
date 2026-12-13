const test=require('node:test');const assert=require('node:assert/strict');const model=require('../scripts/sanctuary/sanctuary-space.js');
test('the pedestal stands on the floor directly in front of the closed end',()=>{
 const [x,y,z]=model.pedestal;assert.equal(x,0);assert.equal(y,0);
 assert(z>model.room.front&&z<model.room.back);
 assert(model.walls.some(w=>w.points.every(p=>p[2]===model.room.front)));
});
test('the junction has a cross corridor, a rear stem, and two symmetric exits',()=>{
 assert.equal(model.floors.length,4);
 assert.equal(model.entrance[0],-model.leftEntrance[0]);
 assert.equal(model.entrance[2],model.leftEntrance[2]);
 assert(model.entrance[0]>0&&model.leftEntrance[0]<0);
 assert(model.arrival[2]>model.camera.z);
 assert.equal(model.platforms,undefined);assert.equal(model.bridge,undefined);
});
test('room walls and floor clip cleanly for a complete turn',()=>{
 for(const yaw of [0,45,90,135,180,270])for(const points of [...model.floors,...model.walls.map(w=>w.points)]){
  const d=model.polygon(points,yaw);assert(!/NaN|Infinity/.test(d));
 }
});
test('turning a complete circle restores the same projection and the rear route is behind',()=>{
 for(const point of [model.pedestal,model.entrance,model.leftEntrance]){
  const a=model.project(point,0),b=model.project(point,360);
  assert(Math.abs(a[0]-b[0])<1e-8);assert(Math.abs(a[1]-b[1])<1e-8);
 }
 assert.equal(model.project(model.arrival,0),null);
 assert(Math.abs(model.project(model.arrival,180)[0]-500)<1e-8);
});
test('6-6 describes the T junction without the old floating-platform setting',()=>{
 const fs=require('node:fs');const s=fs.readFileSync(require.resolve('../story.js'),'utf8');
 const episode=s.slice(s.indexOf('{title: "6-6"'),s.indexOf('{title: "6-7"'));
 assert(episode.includes('台座の左右には'));assert(episode.includes('二手に分かれ'));
 assert(!/円形の足場|光の橋|広大な空間|壁も天井も見当たらなかった/.test(episode));
});

test('vaults meet the corridor walls and rise to the central ceiling',()=>{
 for(const x of [-760,760]){
  const left=model.vaultPoint(x,0),crown=model.vaultPoint(x,Math.PI/2),right=model.vaultPoint(x,Math.PI);
  assert.equal(left[1],model.room.vaultSpring);assert.equal(left[2],model.room.branchBack);
  assert(Math.abs(right[1]-model.room.vaultSpring)<1e-8);assert.equal(right[2],model.room.branchFront);
  assert.equal(crown[1],model.room.height);
 }
 assert(model.ceilings.some(face=>face.points.every(p=>p[1]===model.room.height)));
 assert(model.ribs.some(face=>face.points.every(p=>p[0]<0)));
 assert(model.ribs.some(face=>face.points.every(p=>p[0]>0)));
});
test('ceilings and arch ribs remain finite while looking around',()=>{
 for(const yaw of [0,45,90,180,270])for(const face of [...model.ceilings,...model.ribs]){
  assert(!/NaN|Infinity/.test(model.polygon(face.points,yaw)));
 }
});

test('branch apertures use the narrowed barrel-vault boundary',()=>{
 assert.equal(model.room.branchBack-model.room.branchFront,600);
 assert.equal(model.room.openingWidth,600);
 for(const sign of [-1,1]){
  const outline=model.passageOutline(sign);
  assert(outline.every(p=>p[0]===sign*model.room.extent));
  assert(outline.every(p=>p[2]>=model.room.branchFront&&p[2]<=model.room.branchBack));
  assert.equal(outline[0][1],0);assert.equal(outline.at(-1)[1],0);
  assert(outline.some(p=>p[1]===model.room.height));
 }
});

test('visible end openings, click outlines, and particle origins occupy the same plane',()=>{
 for(const [sign,origin]of [[1,model.entrance],[-1,model.leftEntrance]]){
  const outline=model.passageOutline(sign);
  assert(outline.every(p=>p[0]===origin[0]));
  assert.equal(origin[2],(model.room.branchFront+model.room.branchBack)/2);
  assert.equal(Math.abs(origin[0]),model.room.extent);
 }
});

test('narrower passage walls and openings move closer to the junction together',()=>{
 assert.equal(model.room.branchFront,-300);assert.equal(model.room.branchBack,300);
 for(const sign of [-1,1]){
  const opening=model.passageOutline(sign),outer=model.passageOutline(sign,true);
  const width=points=>Math.max(...points.map(p=>p[2]))-Math.min(...points.map(p=>p[2]));
  assert.equal(width(outer),600);assert.equal(width(opening),600);
  assert(opening.every(p=>p[0]===sign*1450));
 }
});

test('entrances behind the near junction wall cannot be seen or clicked through it',()=>{
 model.camera.x=0;model.camera.y=200;model.camera.z=200;
 const faces=[...model.walls,...model.ceilings,...model.ribs];
 assert.equal(model.pointVisible([1450,100,-150],faces),true);
 assert.equal(model.pointVisible([-1450,100,-150],faces),true);
 assert.equal(model.pointVisible([1450,160,450],faces),false);
 assert.equal(model.pointVisible([-1450,160,450],faces),false);
});
test('screen rays reproduce world points for occlusion-aware pointer picking',()=>{
 for(const yaw of [0,45,-45,80]){
  const point=[1450,100,-150],p=model.project(point,yaw);if(!p)continue;
  const ray=model.screenRay(p[0],p[1],yaw),t=(point[0]-model.camera.x)/ray[0];
  const result=[model.camera.x,model.camera.y,model.camera.z].map((v,i)=>v+ray[i]*t);
  result.forEach((v,i)=>assert(Math.abs(v-point[i])<1e-6));
 }
});

test('moving the near wall outward clears the previously obstructed side of each entrance',()=>{
 const faces=[...model.walls,...model.ceilings,...model.ribs];
 assert.equal(model.room.branchBack,model.room.back);
 assert.equal(model.pointVisible([1450,160,130],faces),true);
 assert.equal(model.pointVisible([-1450,160,130],faces),true);
 assert.equal(model.room.openingWidth,600);assert.equal(model.room.extent,1450);
});

test('both passage walls meet the translated opening without widening its silhouette',()=>{
 assert.equal(model.room.branchBack,300);assert.equal(model.room.branchFront,-300);
 for(const [sign,origin]of [[1,model.entrance],[-1,model.leftEntrance]]){
  const opening=model.passageOutline(sign),outer=model.passageOutline(sign,true);
  assert.deepEqual(opening,outer);
  assert.equal(origin[2],0);assert.equal(Math.abs(origin[0]),1450);
  assert.equal(Math.max(...opening.map(p=>p[2]))-Math.min(...opening.map(p=>p[2])),600);
  assert.equal(Math.max(...opening.map(p=>p[1])),400);
 }
});
