const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('select-chart-details.js','utf8');
function setup({locked=false,lockedIndices=[],sharedLockedIndices=[],charts}={}){
 const node=()=>({children:[],textContent:'',open:false,events:{},append(...xs){this.children.push(...xs)},appendChild(x){this.children.push(x)},replaceChildren(...xs){this.children=xs},addEventListener(k,fn){this.events[k]=fn},showModal(){this.open=true},close(){this.open=false;this.events.close?.()}}),nodes={},fetched=[];
 for(const id of ['chartDetailsDialog','chartDetailsRows','chartDetailsSong','chartDetailsButton','chartDetailsClose'])nodes[id]=node();
 const song={id:'test',info:{title:'Visible title',charts:charts||[{difficulty:'BASIC',level:8.6,file:'basic.txt'},{difficulty:'EXPERT',level:12.9,file:'expert.txt'},{difficulty:'SCRAPPED',level:15,file:'scrapped.txt'},{difficulty:'CHALLENGE',level:0,file:'challenge.txt'}]}};
 const c={Boss6Trial:{difficultyName:chart=>chart.displayDifficulty||chart.difficulty,chartLocked:(id,chart,index)=>sharedLockedIndices.includes(index)},getSaveData:()=>({}),console,document:{getElementById:id=>nodes[id],createElement:node},getVisibleSongs:()=>[song],selectedSongIndex:0,isRandomMapSelection:()=>false,isSongLocked:()=>locked,isBoss3SequenceDifficultyLocked:(id,index)=>lockedIndices.includes(index),isBoss4DifficultyLocked:()=>false,isMapDifficultyAllowed:()=>true,fetch:async path=>{fetched.push(path);return{ok:true,headers:{get:()=> 'text/plain'},text:async()=> '1,0/1,0+2\n2,0/1,1,long,3,0/1\n4,0/1,[0|4],dual'}}};vm.createContext(c);vm.runInContext(source,c);return{api:c.SelectChartDetails,nodes,fetched};
}
test('note count matches gameplay units and excludes damage and directives',()=>{
 const {api}=setup();assert.equal(api.countNotes('# comment\n@bpm,120\n1,0/1,0+2+4\n2,0/1,1,long,3,0/1\n4,0/1,[0|4],dual\n♪,5,0/1,0.5,42\n♬,6,0/1,0.5,48\ndamageCircle,7,0/1,0.5,42\ndamageLong,8,0/1,0,2,linear,9,0/1,1,2,linear'),7);
});
test('details show precise constants, hide locked charts and exclude both hidden chart types',async()=>{
 const t=setup({lockedIndices:[1]});await t.api.open();const rows=t.nodes.chartDetailsRows.children;assert.equal(rows.length,2);assert.deepEqual(rows[0].children.map(c=>c.textContent),['BASIC','8.6','4']);assert.deepEqual(rows[1].children.map(c=>c.textContent),['？','？','？']);assert.deepEqual(t.fetched,['songs/test/charts/basic.txt']);await t.api.open();assert.equal(t.fetched.length,1);
});
test('a locked song masks every field and makes no chart requests',async()=>{
 const t=setup({locked:true});await t.api.open();assert.equal(t.nodes.chartDetailsSong.textContent,'？');assert(t.nodes.chartDetailsRows.children.every(row=>row.children.every(cell=>cell.textContent==='？')));assert.equal(t.fetched.length,0);
});

test('shared unlock rules also hide partially locked boss charts',async()=>{const t=setup({sharedLockedIndices:[1]});await t.api.open();assert.deepEqual(t.nodes.chartDetailsRows.children[1].children.map(x=>x.textContent),['？','？','？']);assert.deepEqual(t.fetched,['songs/test/charts/basic.txt']);});
