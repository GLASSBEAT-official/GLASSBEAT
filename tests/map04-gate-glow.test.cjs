const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('unlock-map.js','utf8');
test('map4 gate glows before boss5 clear and stops after a cleared record exists',()=>{
 for(const cleared of [false,true]){
  const classes=new Set();let created=0;const node=()=>({classList:{add(...values){values.forEach(v=>classes.add(v))},toggle(k,on){if(on)classes.add(k);else classes.delete(k)}},setAttribute(){},style:{setProperty(){}},append(){},appendChild(){}}),board=node();
  const c={console,localStorage:{getItem:()=>JSON.stringify({boss5:{0:{played:true,bestScore:950000,cleared}}})},map04GateActive:false,pendingMap04GateAfterResearch:true,isMap04FullyRestored:()=>true,document:{getElementById:()=>board,createElement(){created++;return node()}}};
  vm.createContext(c);vm.runInContext(source.slice(source.indexOf('function hasBoss5Clear()'),source.indexOf('function enterMap04Gate()')),c);c.activateMap04Gate();assert.equal(c.map04GateActive,true);assert.equal(classes.has('map04GateCleared'),cleared);assert.equal(created,cleared?0:19);
 }
});
