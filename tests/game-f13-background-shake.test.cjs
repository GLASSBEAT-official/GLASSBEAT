const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const game=fs.readFileSync('game.js','utf8');
function setup(){
 const properties={},warp={dataset:{},style:{setProperty(k,v){properties[k]=v;}},removeAttribute(){this.style.transform='';}},body={style:{backgroundImage:'inline-background'},classList:{toggle(){}}};
 const c={f13IntroMode:true,f13BackgroundShakeCues:null,offset:0,getNoteTime:(m,d)=>m*1000+d[0]/d[1]*1000,document:{body,getElementById:id=>id==='boss3TempoWarp'?warp:null},getComputedStyle:()=>({backgroundImage:'actual-trial-background'})};
 vm.createContext(c);vm.runInContext(game.slice(game.indexOf('function updateF13BackgroundShake('),game.indexOf('function updateF13HudReveal(')),c);return{c,warp,properties};
}
test('F13 shakes a single existing background smoothly and doubles its beat frequency in measure 91',()=>{
 const {c,warp,properties}=setup();c.updateF13BackgroundShake(85000);assert.equal(properties['--f13-shake-background'],'actual-trial-background');assert.equal(warp.style.transform,'translate3d(0px,0px,0) rotate(0deg) scale(1)');
 c.updateF13BackgroundShake(85125);assert.match(warp.style.transform,/translate3d\(3px/);assert.match(warp.style.transform,/scale\(1.008\)/);
 c.updateF13BackgroundShake(85250);assert.match(warp.style.transform,/scale\(1\)/);
 c.updateF13BackgroundShake(91062.5);assert.match(warp.style.transform,/scale\(1.008\)/);
 c.updateF13BackgroundShake(92000);assert(!warp.dataset.f13Shake);assert.equal(warp.style.transform,'');assert(!('--boss3-warp-opacity' in properties));
});
test('F13 no longer uses a full screen SVG displacement filter or duplicate ring layers',()=>{
 const css=fs.readFileSync('game.css','utf8'),html=fs.readFileSync('game.html','utf8');assert(!html.includes('f13BackgroundRefraction'));assert(css.includes('body.f13BackgroundShake #boss3TempoWarp::after{display:none}'));assert(!css.includes('filter:url(#f13BackgroundRefraction)'));
});
