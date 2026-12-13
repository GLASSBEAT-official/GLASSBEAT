const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const editor=fs.readFileSync('editor/editor.js','utf8').replace(/\r/g,''),game=fs.readFileSync('game.js','utf8').replace(/\r/g,'');
function fn(source,name){const start=source.indexOf('function '+name+'(');assert(start>=0);let i=source.indexOf(') {',start)+2,depth=0;for(;i<source.length;i++){if(source[i]==='{')depth++;else if(source[i]==='}'&&!--depth)return source.slice(start,i+1);}throw Error(name);}
function parse(source,line,isGame=false){const start=source.indexOf('    if (line.includes("dual")) {'),end=source.indexOf('\n      continue;\n    }',start)+'\n      continue;\n    }'.length;const body=source.slice(start,end).replaceAll('continue;','return output[0];');const output=[];vm.runInNewContext("(function(){"+body+"})()",{output,line,parts:line.split(','),laneCount:5,chart:output,importedNotes:output,offset:0,getNoteTime:()=>1000,measureDivisionToPosition:()=>0});return output[0];}
test('legacy DUAL and extended/shrinking DUAL survive editor export and both parsers',()=>{
 const start=editor.indexOf('    if (note.type === "dual") {',editor.indexOf('const laneStr =')-180),end=editor.indexOf('\n    }',editor.indexOf('const laneStr ='))+6;
 for(const left of [0,1,2,3])for(const right of [0,1,2,3]){
  const note={type:'dual',lanes:[0,1,2,3,4],position:0,extendLeft:left,extendRight:right,contracting:true},lines=[];
  vm.runInNewContext(editor.slice(start,end),{note,lines,positionToMeasureDivision:()=>({measure:1,numerator:0,denominator:1})});
  for(const source of [editor,game]){const parsed=parse(source,lines[0]);assert.equal(parsed.extendLeft,left);assert.equal(parsed.extendRight,right);assert.equal(parsed.contracting,true);assert.deepEqual(Array.from(parsed.lanes),note.lanes);}
 }
 for(const source of [editor,game]){const legacy=parse(source,'1,0/1,[2],dual');assert.equal(legacy.extendLeft,0);assert.equal(legacy.extendRight,0);assert.deepEqual(Array.from(legacy.lanes),[2]);const invalid=parse(source,'1,0/1,[0|4],dual,extend=99|-2');assert.equal(invalid.extendLeft,3);assert.equal(invalid.extendRight,0);}
});
test('dragging each endpoint snaps to lanes, clamps to three, keeps timing, and records undo once',()=>{
 const note={type:'dual',lanes:[0,1,2,3,4],position:12};let undos=0;
 const c={movingNotePart:{note,part:'dualLeft',moved:false},laneCount:5,laneWidth:100,editorCanvas:{getBoundingClientRect:()=>({left:220,top:0}),scrollTop:0},window:{innerWidth:1600},yToPosition:()=>999,renderNotes(){},pushUndoState(){undos++}};
 vm.createContext(c);vm.runInContext(fn(editor,'editorLaneOrigin')+'\n'+fn(editor,'recordMovingNoteUndo')+'\n'+fn(editor,'updateMovingNotePart'),c);
 const drag=x=>c.updateMovingNotePart({clientX:550+x,clientY:100});
 drag(-140);assert.equal(note.extendLeft,1);drag(-260);assert.equal(note.extendLeft,3);drag(-900);assert.equal(note.extendLeft,3);assert.equal(undos,1);
 c.movingNotePart={note,part:'dualRight',moved:false};drag(710);assert.equal(note.extendRight,2);drag(1000);assert.equal(note.extendRight,3);assert.equal(note.position,12);
 drag(200);assert.equal(note.extendRight,0);assert.deepEqual(Array.from(note.lanes),[0,1]);assert.equal(note.extendLeft,3);
});
test('game renders extended widths and contracting targets; mirror swaps overhang',()=>{
 const destinations=[],element={style:{},classList:{add(){}},removeAttribute(){},replaceChildren(){}},c={shouldHideF13ReverseNote:()=>false,isF13SlowLong:()=>false,noteElementPool:[],document:{createElement:()=>element,getElementById:id=>({appendChild(){destinations.push(id)}})},boss4ChaosIntroMode:false,chapter4StoryChallenge:false};
 vm.createContext(c);vm.runInContext(fn(game,'isContractingDual')+'\n'+fn(game,'getDualApproachProgress')+'\n'+fn(game,'createNote')+'\n'+fn(game,'updateContractingDual'),c);
 const note={type:'dual',lanes:[0,1,2,3,4],extendLeft:2,extendRight:3};c.createNote(note);assert.equal(destinations.at(-1),'noteClipLayer');assert.equal(element.style.left,'-190px');assert.equal(element.style.width,'980px');
 c.spawnY=0;c.judgeY=550;note.contracting=true;c.createNote(note);assert.equal(element.style.width,'480px');note.y=500;c.updateContractingDual(note);assert.equal(element.style.width,'980px');assert.equal(element.style.left,'-190px');
 c.note=note;vm.runInContext(fn(editor,'mirrorCopiedNote'),c);c.laneCount=5;c.mirrorCopiedNote(note);assert.equal(note.extendLeft,3);assert.equal(note.extendRight,2);
});

test('damage positions outside the field survive export/import and long geometry agrees with gameplay',()=>{
 const c={damageMinLane:-6,damageMaxBoundary:16,damageLaneCount:10,damageLaneWidth:50,damageWidthInput:{value:2},positionToY:()=>0,getYFromTime:()=>0};vm.createContext(c);
 for(const name of ['getDamageWidth','getDamageX','getDamageLeftX','makeDamagePoint','clampDamagePoint','getDamagePointEdges'])vm.runInContext(fn(editor,name),c);
 vm.runInContext(fn(game,'getDamageLongPointEdges'),c);
 for(const lane of [-6,-2,0,10,14]){
  const p=c.makeDamagePoint(0,lane),x=Number(c.getDamageLeftX(p.damageLane));
  const a=c.getDamagePointEdges(p),b=c.getDamageLongPointEdges({x,width:p.width,hitTime:0});assert.equal(a.left,b.left);assert.equal(a.right,b.right);assert.equal(p.damageLane,lane);
 }
 const anchor='if (parts[0] === "bullet" || parts[0] === "damage"',start=game.indexOf(anchor),end=game.indexOf('\n      continue;\n    }',start)+'\n      continue;\n    }'.length;
 for(const lane of [-6,15]){
  const damageNotes=[],line='damageCircle,1,0/1,'+c.getDamageX(lane)+',42';
  vm.runInNewContext('for(const once of [0]){'+game.slice(start,end)+'}',{parts:line.split(','),damageNotes,getNoteTime:()=>0,offset:0});
  assert.equal(damageNotes[0].x,Number(c.getDamageX(lane)));assert.equal(Math.floor(damageNotes[0].x*10),lane);
 }
 const p=c.makeDamagePoint(0,99);assert.equal(p.damageLane,14);p.damageLane=-99;c.clampDamagePoint(p);assert.equal(p.damageLane,-6);
});

test('zero-width damage endpoints round-trip and render as a point in editor and game',()=>{
 const note={type:'damageLong',points:[{position:0,damageLane:2,width:0,curve:'linear'},{position:1,damageLane:4,width:2,curve:'linear'},{position:2,damageLane:6,width:0,curve:'linear'}]},lines=[];
 const start=editor.indexOf('    if (note.type === "damageLong") {',editor.indexOf('document.getElementById("exportButton")')),end=editor.indexOf('\n    }',start)+6;
 vm.runInNewContext(editor.slice(start,end),{note,lines,positionToNumber:v=>v,positionToMeasureDivision:v=>({measure:v+1,numerator:0,denominator:1}),getDamageLeftX:v=>(v/10).toFixed(2)});
 for(const source of [editor,game]){
  const a=source.indexOf('    if (parts[0] === "damageLong") {'),b=source.indexOf('\n      continue;\n    }',a)+'\n      continue;\n    }'.length,output=[];
  vm.runInNewContext('for(const once of [0]){'+source.slice(a,b)+'}',{parts:lines[0].split(','),damageMinLane:-6,damageMaxBoundary:16,damageLaneCount:10,importedNotes:output,damageNotes:output,offset:0,measureDivisionToPosition:m=>Number(m),getNoteTime:m=>Number(m)});
  assert.deepEqual(Array.from(output[0].points,p=>p.width),[0,2,0]);
 }
 const c={damageMinLane:-6,damageMaxBoundary:16,damageLaneWidth:50,positionToY:()=>0,getYFromTime:()=>0};vm.createContext(c);vm.runInContext(fn(editor,'clampDamagePoint')+'\n'+fn(editor,'getDamagePointEdges')+'\n'+fn(game,'getDamageLongPointEdges'),c);
 const p=note.points[0];c.clampDamagePoint(p);assert.equal(p.width,0);assert.equal(c.getDamagePointEdges(p).left,c.getDamagePointEdges(p).right);const g=c.getDamageLongPointEdges({x:.2,width:0});assert.equal(g.left,g.right);
});
test('dragging either damage edge can close and reopen zero-width endpoints',()=>{
 const start=editor.indexOf('  if (resizingDamagePoint) {',editor.indexOf('editorCanvas.addEventListener("mousemove"')),end=editor.indexOf('  if (!isDragging || !dragNote)',start),point={damageLane:2,width:2};
 const c={resizingDamagePoint:{point,edge:'left',fixedLeft:2,fixedRight:4},editorCanvas:{getBoundingClientRect:()=>({left:0})},editorLaneOrigin:()=>0,damageLaneWidth:50,damageMinLane:-6,damageMaxBoundary:16,clampDamagePoint(){},renderNotes(){}};vm.createContext(c);vm.runInContext('function drag(e){'+editor.slice(start,end)+'}',c);
 c.drag({clientX:200});assert.equal(point.width,0);assert.equal(point.damageLane,4);c.resizingDamagePoint={point,edge:'right',fixedLeft:4,fixedRight:4};c.drag({clientX:300});assert.equal(point.width,2);
 c.resizingDamagePoint={point,edge:'right',fixedLeft:4,fixedRight:6};c.drag({clientX:200});assert.equal(point.width,0);
});

test('damage notes can snap to all five lane centers',()=>{
 const c={selectedNoteType:'damageCircle',damageMinLane:-6,damageMaxBoundary:16,damageLaneCount:10,damageLaneWidth:50};vm.createContext(c);vm.runInContext(fn(editor,'getDamageLaneAtX')+'\n'+fn(editor,'getDamageX'),c);
 for(const type of ['damageCircle','♪','♬']) { c.selectedNoteType=type; for(let i=0;i<5;i++){const x=i*100+50;assert.equal(Number(c.getDamageX(c.getDamageLaneAtX(x)))*500,x);} }
 c.selectedNoteType='damagePoint';for(let i=0;i<5;i++){const x=i*100+50;assert.equal(c.getDamageLaneAtX(x)*50,x);}
});

test('moving dual retains its flag and overhang through editor export and gameplay import',()=>{const start=editor.indexOf('    if (note.type === "dual") {',editor.indexOf('const laneStr =')-180),end=editor.indexOf('\n    }',editor.indexOf('const laneStr ='))+6,note={type:'dual',lanes:[0,1],position:0,moving:true,extendLeft:1,extendRight:0},lines=[];vm.runInNewContext(editor.slice(start,end),{note,lines,positionToMeasureDivision:()=>({measure:12,numerator:1,denominator:4})});assert(lines[0].includes(',dual,move'));for(const source of [editor,game]){const parsed=parse(source,lines[0]);assert.equal(parsed.moving,true);assert.equal(parsed.contracting,false);assert.equal(parsed.extendLeft,1);}assert.equal(parse(game,'1,0/1,[0|1],dual').moving,false);});
test('moving dual translates at fixed width and reaches its intended lanes at the contraction cutoff',()=>{const c={spawnY:0,judgeY:550};vm.createContext(c);vm.runInContext(fn(game,'getDualApproachProgress')+'\n'+fn(game,'updateMovingDual'),c);for(const [target,width,start]of [[10,180,310],[310,180,10],[210,80,210],[-90,280,310]]){const n={type:'dual',moving:true,contractingDualTargetLeft:target,contractingDualTargetWidth:width,element:{style:{}},y:0};c.updateMovingDual(n);assert.equal(parseFloat(n.element.style.left),start);n.y=250;c.updateMovingDual(n);assert.equal(parseFloat(n.element.style.left),(start+target)/2);assert.equal(parseFloat(n.element.style.width),width);n.y=500;c.updateMovingDual(n);assert.equal(parseFloat(n.element.style.left),target);n.y=550;c.updateMovingDual(n);assert.equal(parseFloat(n.element.style.left),target);}});
