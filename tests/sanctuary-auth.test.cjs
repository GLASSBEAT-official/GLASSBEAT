const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(store=new Map()){
 const nodes={};for(const id of ['sanctuaryAuth','authBody','authTitle','authFeedback','authClose','authCode','sanctuaryKeys','securityKeys','performanceLabKeys'])nodes[id]={innerHTML:'',open:false,value:'',addEventListener(k,f){this[k]=f},showModal(){this.open=true},close(){this.open=false}};
 const c={console,document:{getElementById:id=>nodes[id]},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)}};vm.createContext(c);vm.runInContext(fs.readFileSync('scripts/sanctuary/sanctuary-auth.js','utf8'),c);return{api:c.SanctuaryAuth,nodes,store};
}
test('only overlapping transparent holes produce the four stacked digits 6157',()=>{
 const t=setup(),{a,b,combined}=t.api.patterns;assert.equal(combined.length,31);assert(combined.every(r=>r.length===5));
 for(let y=0;y<31;y++)for(let x=0;x<5;x++)assert.equal(a[y+3][x+3]&&b[y+3][x+3],combined[y][x]);
 const digits=[['01110','10000','10000','11110','10001','10001','01110'],['00100','01100','00100','00100','00100','00100','01110'],['11111','10000','10000','11110','00001','10001','01110'],['11111','00001','00010','00100','01000','01000','01000']];
 for(let i=0;i<4;i++)assert.deepEqual(Array.from(combined.slice(i*8,i*8+7),r=>r.join('')),digits[i]);
});
test('keys persist separately and the physical machine authenticates only the correct four digits',()=>{
 const t=setup();assert(t.api.collect('desk'));assert(!t.api.collect('desk'));t.api.showKeys();assert.equal(t.nodes.authTitle.textContent,'');assert(!t.nodes.authBody.innerHTML.includes('authForm'));assert.equal(t.api.authenticate('6157').ok,false);
 assert(t.api.collect('device'));assert.equal(t.api.authenticate('1111').ok,false);assert.equal(t.api.authenticate('615').ok,false);assert.equal(t.api.authenticate('6157').ok,true);assert(t.api.unlocked);
 const reload=setup(t.store);assert(reload.api.has('desk'));assert(reload.api.has('device'));assert(reload.api.unlocked);reload.api.reset();assert(!reload.api.unlocked);assert(!reload.api.has('desk'));
});

test('two acquired plates are simultaneously visible and can be dragged into alignment without snapping',()=>{
 const t=setup();t.api.collect('desk');t.api.collect('device');t.api.showKeys();const html=t.nodes.authBody.innerHTML;
 assert(html.includes('data-auth-plate="desk"'));assert(html.includes('data-auth-plate="device"'));assert(!html.includes('重ね合わせる'));assert(html.includes('mask="url(#authMask-desk)"'));
 t.nodes.authWorkspace={getBoundingClientRect(){return{left:0,top:0,width:800,height:940}}};t.nodes.authBody.setPointerCapture=()=>{};
 const node={dataset:{authPlate:'desk'},parentNode:{appendChild(){}},setAttribute(k,v){this[k]=v}},target={closest:s=>s==='[data-auth-plate]'?node:null};
 t.nodes.authBody.pointerdown({target,pointerId:1,clientX:85,clientY:55,preventDefault(){}});
 t.nodes.authBody.pointermove({pointerId:1,clientX:455,clientY:55});assert.equal(node.transform,'translate(440 40)');
 t.nodes.authBody.pointermove({pointerId:1,clientX:454,clientY:56});assert.equal(node.transform,'translate(439 41)');
 t.nodes.authBody.pointerup({pointerId:1});t.nodes.authBody.pointermove({pointerId:1,clientX:0,clientY:0});assert.equal(node.transform,'translate(439 41)');
});

test('star registration aligns hole grids while the plate edges remain offset',()=>{
 const t=setup();t.api.collect('desk');t.api.collect('device');t.api.showKeys();const html=t.nodes.authBody.innerHTML;
 const mask=id=>html.match(new RegExp('<mask id="authMask-'+id+'"[\\s\\S]*?</mask>'))[0];
 const star=id=>mask(id).match(/<polygon data-registration-star="[^"]+" points="([^"]+)"/)[1].split(' ').map(p=>p.split(',').map(Number));
 const a=star('desk'),b=star('device'),dx=a[0][0]-b[0][0],dy=a[0][1]-b[0][1];
 assert.equal(dx,-18);assert.equal(dy,16);
 for(let i=0;i<10;i++){assert(Math.abs(a[i][0]-b[i][0]-dx)<1e-9);assert(Math.abs(a[i][1]-b[i][1]-dy)<1e-9);}
 const holes=id=>Array.from(mask(id).matchAll(/<rect x="([^"]+)" y="([^"]+)" width="18" height="18" fill="#000"/g),m=>[Number(m[1]),Number(m[2])]);
 const ah=new Set(holes('desk').map(p=>p.join(','))),bh=new Set(holes('device').map(([x,y])=>[x+dx,y+dy].join(',')));
 const combined=t.api.patterns.combined;
 for(let y=0;y<31;y++)for(let x=0;x<5;x++){const point=[72+x*20,118+y*20].join(',');assert.equal(ah.has(point)&&bh.has(point),Boolean(combined[y][x]));}
});

test('inventory action is hidden without keys and available after pickup and reload',()=>{
 const t=setup();assert.equal(t.nodes.sanctuaryKeys.hidden,true);t.api.showKeys();assert.equal(t.api.visible,false);t.api.collect('device');assert.equal(t.nodes.sanctuaryKeys.hidden,false);t.nodes.sanctuaryKeys.click();assert(t.api.visible);const reload=setup(t.store);assert.equal(reload.nodes.sanctuaryKeys.hidden,false);reload.api.reset();assert.equal(reload.nodes.sanctuaryKeys.hidden,true);assert.equal(reload.api.patterns.a.length,37);assert.equal(reload.api.patterns.a[0].length,11);
});

test('authentication hides all key buttons and keeps them hidden after reload',()=>{const t=setup();t.api.collect('desk');t.api.collect('device');assert(t.api.authenticate('6157').ok);for(const id of ['sanctuaryKeys','securityKeys','performanceLabKeys'])assert(t.nodes[id].hidden);t.api.showKeys();assert(!t.nodes.sanctuaryAuth.open);const again=setup(t.store);assert(again.nodes.sanctuaryKeys.hidden);});
