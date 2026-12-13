const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('game.js','utf8');
const c={};vm.createContext(c);vm.runInContext(source.slice(source.indexOf('function getChartDisplayDifficulty('),source.indexOf('function getCurrentChartInfo(')),c);
test('every ECLIPSE chart uses the same name and purple styling regardless of its internal identifier',()=>{
 for(const id of ['song5','song54','boss6']){
 const chart=JSON.parse(fs.readFileSync('songs/'+id+'/info.json','utf8')).charts[2],element={style:{}};
 assert.equal(c.getChartDisplayDifficulty(chart),'ECLIPSE');c.applyChartDifficultyStyle(element,chart);assert(element.style.background.includes('#BDA3E3'));assert.equal(element.style.webkitTextFillColor,'transparent');
 }
 for(const element of ['diffEl','resultDifficulty'])assert(source.includes('applyChartDifficultyStyle('+element+','));
});
test('Noesis stays FRACTURE and ordinary difficulties clear previous gradient styling',()=>{
 const chart=JSON.parse(fs.readFileSync('songs/song52/info.json','utf8')).charts[2],element={style:{}};
 assert.equal(c.getChartDisplayDifficulty(chart),'FRACTURE');c.applyChartDifficultyStyle(element,chart);assert(element.style.background.includes('#FFB7C5'));
 for(const [difficulty,color]of [['BASIC','cyan'],['EXPERT','#FF4444'],['SCRAPPED','#888888'],['CHALLENGE','#888888']]){c.applyChartDifficultyStyle(element,{difficulty});assert.equal(element.style.background,'');assert.equal(element.style.webkitTextFillColor,'');assert.equal(element.style.color,color);}
});

test('trial two overlays shared static noise on the HUD and result labels only for the mystery difficulty',()=>{
 const context={boss6TrialMode:true,boss6TrialState:{stage:1,choice:2},document:{createElement:()=>({setAttribute(){},innerHTML:''})}};vm.createContext(context);vm.runInContext(source.slice(source.indexOf('function getChartDisplayDifficulty('),source.indexOf('function getCurrentChartInfo(')),context);
 for(const id of ['songDifficulty','resultDifficulty']){
   const classes=new Set(),element={id,style:{},textContent:'??? Lv.10+',querySelector(){return this.noise},appendChild(node){this.noise=node;node.remove=()=>this.noise=null},classList:{toggle(name,on){on?classes.add(name):classes.delete(name)}}};
   context.applyChartDifficultyStyle(element,{difficulty:'ECLIPSE'});assert(classes.has('trial-eclipse-noise'));assert.equal(element.noise.className,'boss6-secret-noise');assert.equal(element.noise.innerHTML,'<i></i><i></i><i></i>');assert.equal(element.textContent,'??? Lv.10+');const first=element.noise;context.applyChartDifficultyStyle(element,{difficulty:'ECLIPSE'});assert.equal(element.noise,first);
   context.boss6TrialState.choice=1;context.applyChartDifficultyStyle(element,{difficulty:'EXPERT'});assert(!classes.has('trial-eclipse-noise'));assert(!element.noise);context.boss6TrialState.choice=2;
 }
});
