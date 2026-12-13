const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('../scripts/sanctuary/sanctuary-polyomino.js');
const fs = require('node:fs');
const vm = require('node:vm');
const solution = [{x:0,y:0},{x:1,y:0},{x:3,y:1},{x:1,y:2},{x:0,y:3}];

test('five connected fixed-orientation pieces cover exactly 25 cells', () => {
  assert.equal(rules.pieces.length,5);
  assert.equal(rules.pieces.reduce((n,p)=>n+p.cells.length,0),25);
  for (const piece of rules.pieces) {
    const reached = new Set([piece.cells[0].join(',')]);
    for (let pass = 0; pass < piece.cells.length; pass++) for (const [x,y] of piece.cells) {
      if ([[x-1,y],[x+1,y],[x,y-1],[x,y+1]].some(p=>reached.has(p.join(',')))) reached.add([x,y].join(','));
    }
    assert.equal(reached.size,piece.cells.length);
  }
});

test('overlap, out-of-bounds and noninteger placements are rejected', () => {
  const positions = rules.initial(); positions[0] = {x:0,y:0};
  assert(!rules.canPlace(positions,1,0,0));
  assert(!rules.canPlace(positions,2,4,0));
  assert(!rules.canPlace(positions,2,-1,0));
  assert(!rules.canPlace(positions,2,0,.5));
  assert(rules.canPlace(positions,0,0,0));
  assert(rules.canPlace(positions,0,1,1));
});

test('piece shapes match the five requested numbered groups exactly', () => {
  const expected = [[1,6,7,8,11],[2,3,4,5,10],[9,14,15,20,25],[12,13,18,19,24],[16,17,21,22,23]];
  for (const piece of rules.pieces) {
    const p = solution[piece.id];
    assert.deepEqual(piece.cells.map(([dx,dy])=>(p.y+dy)*5+p.x+dx+1),expected[piece.id]);
  }
});

test('a full valid board is solved; partial or corrupt saves are not', () => {
  assert(rules.isSolved(solution));
  assert(!rules.isSolved(rules.initial()));
  assert(!rules.valid(solution.slice(1)));
  assert(!rules.valid(solution.map(()=>({x:0,y:0}))));
  assert(!rules.valid([{},null,null,null,null]));
});

test('the difficult layout has exactly one solution without rotations', () => {
  let solutions = 0;
  function search(positions) {
    if (rules.isSolved(positions)) { solutions++; return; }
    const occupied = new Set();
    positions.forEach((p,id)=>{if(p)rules.pieces[id].cells.forEach(([dx,dy])=>occupied.add((p.y+dy)*5+p.x+dx));});
    let empty = 0; while (occupied.has(empty)) empty++;
    rules.pieces.forEach(piece=>{
      if(positions[piece.id])return;
      for(let y=0;y<5;y++)for(let x=0;x<5;x++){
        if(!piece.cells.some(([dx,dy])=>(y+dy)*5+x+dx===empty)||!rules.canPlace(positions,piece.id,x,y))continue;
        const next=positions.slice();next[piece.id]={x,y};search(next);
      }
    });
  }
  search(rules.initial()); assert.equal(solutions,1);
});

function controller(saved = null,random = () => 0) {
  let stored = saved, completed = 0;
  const storage = new Map();
  if (saved) storage.set(saved.startsWith('[') ? 'glassbeatSanctuaryLyraPolyominoV2' : 'glassbeatSanctuaryLyraPolyominoV3',saved);
  class Element {
    constructor() {
      this.children=[];this.dataset={};this.style={setProperty(k,v){this[k]=v;}};
      this.className='';this.handlers={};
      this.classList={add:(v)=>{this.className+=' '+v;},remove:v=>{this.className=this.className.split(' ').filter(x=>x!==v).join(' ');},toggle:(v,on)=>{this.classList.remove(v);if(on)this.classList.add(v);}};
    }
    set innerHTML(value) {
      this.html=value;this.children=[];
      if(value.includes('class="poly-board')){const b=new Element();b.className='poly-board';this.appendChild(b);}
      if(value.includes('class="poly-rotation-zone')){
        for(const direction of [1,-1]){const zone=new Element();zone.className='poly-rotation-zone '+(direction===1?'poly-rotation-cw':'poly-rotation-ccw');zone.dataset.turn=String(direction);this.appendChild(zone);}
      }
    }
    appendChild(node){node.parent=this;this.children.push(node);}
    replaceChildren(){this.children=[];}
    remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);}
    setAttribute(){}
    focus(){}
    closest(){return null;}
    addEventListener(type,f){this.handlers[type]=f;}
    querySelector(selector){
      for(const child of this.children){
        if(selector.startsWith('.')&&child.className.split(' ').includes(selector.slice(1)))return child;
        const id=selector.match(/data-poly-piece="(\d+)"/);
        if(id&&child.dataset.polyPiece===id[1])return child;
        const nested=child.querySelector(selector);if(nested)return nested;
      }return null;
    }
    querySelectorAll(selector){
      const result=[];
      for(const child of this.children){
        if(selector==='[data-poly-piece]'&&child.dataset.polyPiece!==undefined)result.push(child);
        else if(selector.startsWith('.')&&child.className.split(' ').includes(selector.slice(1)))result.push(child);
        result.push(...child.querySelectorAll(selector));
      }return result;
    }
    getBoundingClientRect(){
      if(this.className.split(' ').includes('poly-rotation-zone')){const left=this.dataset.turn==='-1'?-20:400;return{left,top:170,width:96,height:96/Math.sqrt(.75),right:left+96,bottom:170+96/Math.sqrt(.75)};}
      if(this.className==='poly-board')return{left:100,top:100,width:250,height:250,right:350,bottom:350};
      if(this===tray)return{left:0,top:480,right:800,bottom:650,width:800,height:170};
      const placed=this.className.includes('poly-placed');
      const left=placed?100+parseFloat(this.style.left):20,top=placed?100+parseFloat(this.style.top):500;
      return{left,top,width:parseFloat(this.style.width)||0,height:parseFloat(this.style.height)||0};
    }
    setPointerCapture(){this.capture=true;}
    hasPointerCapture(){return!!this.capture;}
    releasePointerCapture(){this.capture=false;}
  }
  const host=new Element(),tray=new Element(),body=new Element();
  const windowHandlers={};
  const c={Math:Object.assign(Object.create(Math),{random}),document:{createElement:()=>new Element(),body},window:{innerWidth:800,innerHeight:700,addEventListener(t,f){windowHandlers[t]=f;}},getComputedStyle:()=>({getPropertyValue:()=> '20px'}),localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>{stored=v;storage.set(k,v);}},console};
  vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../scripts/sanctuary/sanctuary-polyomino.js'),'utf8'),c);
  const api=c.SanctuaryLyraPuzzle;api.mount(host,tray,()=>completed++);
  const find=id=>host.querySelector(`[data-poly-piece="${id}"]`)||tray.querySelector(`[data-poly-piece="${id}"]`);
  const event=(x,y)=>({pointerId:1,isPrimary:true,pointerType:'mouse',button:0,clientX:x,clientY:y,preventDefault(){}});
  return{api,host,tray,body,find,get saved(){const value=JSON.parse(stored);return value?.positions||value;},get raw(){return JSON.parse(stored);},get completed(){return completed;},
    drag(id){const n=find(id),r=n.getBoundingClientRect();n.handlers.pointerdown(event(r.left+10,r.top+10));windowHandlers.pointermove(event(r.left+50,r.top+20));return{key(key){windowHandlers.keydown({key,preventDefault(){}});},move(x,y){windowHandlers.pointermove(event(x,y));},endAt(x,y){windowHandlers.pointerup(event(x,y));},endFloor(){windowHandlers.pointerup(event(400,550));},cancel(){windowHandlers.pointercancel(event(0,0));},loseCapture(){host.releasePointerCapture(1);},resize(){windowHandlers.resize();},otherPointerUp(){windowHandlers.pointerup({...event(400,550),pointerId:2});}};},
    tap(id){const n=find(id),r=n.getBoundingClientRect();n.handlers.pointerdown(event(r.left+10,r.top+10));windowHandlers.pointerup(event(r.left+10,r.top+10));},
    rotate(direction=1){host.querySelector(direction===-1?'.poly-rotation-ccw':'.poly-rotation-cw').handlers.click();},
    drop(id,x,y){const n=find(id),r=n.getBoundingClientRect();n.handlers.pointerdown(event(r.left+10,r.top+10));const shape=rules.getPiece(id,JSON.parse(stored)?.turns?.[id]||0);const gripX=10/(r.width/shape.width),gripY=10/(r.height/shape.height);windowHandlers.pointerup(event(100+x*50+gripX*50,100+y*50+gripY*50));},
    floor(id){const n=find(id),r=n.getBoundingClientRect();n.handlers.pointerdown(event(r.left+10,r.top+10));windowHandlers.pointerup(event(400,550));}
  };
}
test('dragging snaps onto the board, rejects overlap and allows return to the floor',()=>{
  const ui=controller();ui.drop(1,0,0);
  assert.deepEqual(ui.saved[1],{x:0,y:0});
  ui.drop(0,0,0);assert.equal(ui.saved[0],null);
  assert.equal(ui.body.children.length,0);
  ui.floor(1);assert.equal(ui.saved[2],null);
});

test('quarter turns preserve each shape and return to the original after four turns',()=>{
  const canonical=cells=>cells.map(p=>p.join(',')).sort();
  for(const piece of rules.pieces){
    for(let turn=0;turn<4;turn++)assert.equal(rules.getPiece(piece.id,turn).cells.length,5);
    assert.deepEqual(canonical(rules.getPiece(piece.id,4).cells),canonical(piece.cells));
  }
  assert.equal(rules.getPiece(1,1).width,2);
  assert.equal(rules.getPiece(1,1).height,4);
});
test('rotated pieces obey board boundaries and collide with other rotated footprints',()=>{
  const positions=rules.initial();positions[0]={x:0,y:0};
  const turns=[0,1,0,0,0];
  assert(!rules.canPlace(positions,1,1,0,turns));
  assert(!rules.canPlace(rules.initial(),2,3,1,[0,0,1,0,0]));
});
test('tap selects without placing; the permanent rotation zone rotates and persists',()=>{
  const ui=controller();ui.tap(1);
  assert(ui.host.querySelector('.poly-rotation-zone'));
  assert.deepEqual(ui.saved,rules.initial());
  ui.rotate();assert.equal(ui.raw.turns[1],1);
  assert.equal(ui.saved[1],null);
  assert.equal(ui.find(1).style.width,'40px');
  assert.equal(ui.find(1).style.height,'80px');
  const restored=controller(JSON.stringify(ui.raw));
  assert.equal(restored.find(1).style.height,'80px');
  restored.drop(1,0,0);assert.deepEqual(restored.saved[1],{x:0,y:0});
});
test('rotation on the board refuses an invalid turn without displacing pieces',()=>{
  const ui=controller();ui.drop(2,3,1);ui.tap(2);ui.rotate();
  assert.equal(ui.raw.turns[2],0);
  assert.deepEqual(ui.saved[2],{x:3,y:1});
  assert(ui.host.querySelector('.poly-rotation-zone').className.includes('rotation-blocked'));
  ui.api.stop();assert.equal(ui.body.children.length,0);
});

test('one permanent zone replaces individual buttons; R still rotates while dragging',()=>{
  const ui=controller();
  assert.equal(ui.tray.querySelectorAll('.poly-floor-rotate').length,0);
  assert(ui.host.querySelector('.poly-rotation-zone'));
  const drag=ui.drag(1);
  assert.equal(ui.body.querySelector('.poly-drag-rotation'),null);
  assert.equal(ui.body.querySelector('.poly-drag-ghost').style.width,'200px');
  drag.key('r');
  assert.equal(ui.body.querySelector('.poly-drag-ghost').style.width,'100px');
  assert.equal(ui.body.querySelector('.poly-drag-ghost').style.height,'200px');
  drag.endFloor();
  assert.equal(ui.raw.turns[1],1);
  assert.equal(ui.saved[1],null);
  assert.equal(ui.body.children.length,0);
});
test('a cancelled rotated drag restores its original orientation',()=>{
  const ui=controller(),drag=ui.drag(1);
  drag.key('r');drag.cancel();
  assert.equal(ui.body.children.length,0);
  assert.equal(ui.find(1).style.width,'80px');
  assert.deepEqual(ui.saved,rules.initial());
  ui.drop(1,1,0);
  assert.equal(ui.raw.turns[1],0);
});

test('entering the hexagon rotates once; leaving and reentering rotates again',()=>{
  const ui=controller(),drag=ui.drag(1);
  drag.move(448,225);
  assert.equal(ui.body.querySelector('.poly-drag-ghost').style.width,'100px');
  drag.move(448,226);
  assert.equal(ui.body.querySelector('.poly-drag-ghost').style.width,'100px');
  drag.move(370,225);drag.move(448,225);
  assert.equal(ui.body.querySelector('.poly-drag-ghost').style.width,'200px');
  drag.endAt(448,225);
  assert.equal(ui.raw.turns[1],2);
  assert.equal(ui.saved[1],null);
});
test('a placed piece can return to the floor well outside the original tray bounds',()=>{
  const ui=controller();ui.drop(2,3,1);
  const drag=ui.drag(2);drag.endAt(785,450);
  assert.equal(ui.saved[2],null);
  assert(ui.tray.querySelector('[data-poly-piece="2"]'));
});
test('near-board invalid drops keep a placed piece instead of returning it to the floor',()=>{
  const ui=controller();ui.drop(2,3,1);
  const drag=ui.drag(2);drag.endAt(785,390);
  assert.deepEqual(ui.saved[2],{x:3,y:1});
  assert(ui.host.querySelector('[data-poly-piece="2"]'));
});
test('slightly overhanging pieces snap into legal edge positions',()=>{
  const ui=controller();ui.drop(1,-.6,0);
  assert.deepEqual(ui.saved[1],{x:0,y:0});
  const other=controller();other.drop(2,3,1.6);
  assert.deepEqual(other.saved[2],{x:3,y:1});
});
test('nearby fitting placements are preferred over an overlapping rounded position',()=>{
  const ui=controller();ui.drop(0,0,0);ui.drop(1,.4,0);
  assert.deepEqual(ui.saved[1],{x:1,y:0});
});
test('floor return requires both the pointer and entire piece to leave the board below',()=>{
  assert(!rules.isFloorReturn(410,330,350,50));
  assert(!rules.isFloorReturn(390,380,350,50));
  assert(rules.isFloorReturn(450,420,350,50));
});
test('rotation hit testing follows the regular hexagon rather than its rectangle',()=>{
  const rect={left:0,top:0,width:96,height:96/Math.sqrt(.75)};
  assert(rules.pointInRotationZone(48,50,rect));
  assert(!rules.pointInRotationZone(1,1,rect));
  assert(!rules.pointInRotationZone(95,1,rect));
});
test('left zone rotates counterclockwise and right zone undoes that rotation',()=>{
  const ui=controller();
  assert.equal(ui.host.querySelectorAll('.poly-rotation-zone').length,2);
  const drag=ui.drag(1);
  drag.move(28,225);drag.move(29,225);
  drag.endFloor();
  assert.equal(ui.raw.turns[1],3);
  const next=ui.drag(1);next.move(448,225);next.endFloor();
  assert.equal(ui.raw.turns[1],0);
});
test('the selected-piece left button also saves a counterclockwise rotation',()=>{
  const ui=controller();ui.tap(1);ui.rotate(-1);
  assert.equal(ui.raw.turns[1],3);
  assert.equal(ui.saved[1],null);
});
test('initial orientations are randomized and saved even before a piece is moved',()=>{
  const a=controller(null,()=>0),b=controller(null,()=>.99);
  assert.deepEqual(a.raw.turns,[0,0,0,0,0]);
  assert.deepEqual(b.raw.turns,[3,3,3,3,3]);
  const restored=controller(JSON.stringify(b.raw),()=>0);
  assert.equal(restored.find(1).style.width,'40px');
  restored.api.reset();assert.deepEqual(restored.raw.turns,[0,0,0,0,0]);
});
test('rotating and losing pointer capture do not end the hold or return the piece',()=>{
  const ui=controller(),drag=ui.drag(1);
  drag.move(448,225);drag.loseCapture();drag.move(460,250);
  assert(ui.body.querySelector('.poly-drag-ghost'));
  assert.deepEqual(ui.saved,rules.initial());
  assert.equal(ui.raw.turns[1],0);
  drag.otherPointerUp();assert(ui.body.querySelector('.poly-drag-ghost'));
  drag.move(420,300);assert(ui.body.querySelector('.poly-drag-ghost'));
  drag.endFloor();
  assert.equal(ui.raw.turns[1],1);
  assert.equal(ui.body.children.length,0);
});
test('viewport resize during a rotated hold waits until the actual drop to rebuild',()=>{
  const ui=controller(),drag=ui.drag(1);
  drag.move(448,225);drag.resize();drag.move(480,310);
  assert(ui.body.querySelector('.poly-drag-ghost'));
  assert.deepEqual(ui.saved,rules.initial());
  drag.endFloor();assert.equal(ui.raw.turns[1],1);
  assert.equal(ui.body.children.length,0);
});
test('dragging all five pieces completes once and restores from storage',()=>{
  const ui=controller();
  solution.forEach((p,id)=>ui.drop(id,p.x,p.y));
  assert(ui.api.solved);assert.equal(ui.completed,1);assert.equal(ui.body.children.length,0);
  const restored=controller(JSON.stringify(ui.saved));assert(restored.api.solved);
  restored.api.reset();assert(!restored.api.solved);assert.deepEqual(restored.saved,rules.initial());
});
