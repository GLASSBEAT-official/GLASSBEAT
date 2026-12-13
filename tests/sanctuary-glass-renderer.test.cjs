const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('room geometry uses a persistent depth buffer, with depth-tested translucent effects and labels',()=>{
 const calls=[];let bufferId=0;
 const constants={VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,ARRAY_BUFFER:5,FLOAT:6,STATIC_DRAW:7,DYNAMIC_DRAW:8,DEPTH_TEST:9,LEQUAL:10,CULL_FACE:11,BLEND:12,COLOR_BUFFER_BIT:16,DEPTH_BUFFER_BIT:32,TRIANGLES:33,LINES:34,LINE_STRIP:35,POINTS:36,SRC_ALPHA:37,ONE_MINUS_SRC_ALPHA:38,TEXTURE_2D:39,TEXTURE0:40};
 const gl=new Proxy({...constants,createShader(){return{}},createProgram(){return{}},createBuffer(){return++bufferId},getShaderParameter(){return true},getProgramParameter(){return true},getUniformLocation(p,name){return name},getAttribLocation(p,name){return ['aPosition','aColor','aUV'].indexOf(name)},createTexture(){return{}}},{get(o,k){return o[k]??((...args)=>calls.push([k,...args]));}});
 const depthCanvas={setAttribute(){},getContext(type){return type==='webgl'?gl:{measureText:s=>({width:s.length*64}),fillText(){}};}};
 const c={document:{createElement(){return{...depthCanvas};}}};vm.createContext(c);vm.runInContext(fs.readFileSync('scripts/sanctuary/sanctuary-glass-renderer.js','utf8'),c);
 const overlay={clientWidth:1280,parentNode:{insertBefore(){}}},renderer=c.SanctuaryGlassRenderer.create(overlay);assert(renderer.depthTested);
 renderer.upload([{points:[[-100,0,-300],[100,0,-300],[100,200,-300],[-100,200,-300]],color:'#789a87'}]);
 const camera={x:0,y:166,z:260,yaw:0,pitch:0};renderer.begin(camera,1280,720,1,1);renderer.solid([{points:[[-10,100,-200],[10,100,-200],[0,150,-200]],color:'#789a87'}]);renderer.line([[0,100,-200],[0,150,-200]],'#aabbcc');renderer.ball([0,150,-200],3,'#aabbcc',1);renderer.text('記録',[0,180,-290],12,'#ffffff',false,.5);renderer.begin({...camera,yaw:Math.PI/2},1280,720,1,.5);
 assert(calls.some(c=>c[0]==='enable'&&c[1]===gl.DEPTH_TEST));assert(calls.some(c=>c[0]==='clear'&&c[1]===(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)));assert(calls.some(c=>c[0]==='depthMask'&&c[1]===false));assert.equal(calls.filter(c=>c[0]==='bufferData'&&c[3]===gl.STATIC_DRAW).length,1,'view rotation must not resort or reupload opaque geometry');assert(calls.some(c=>c[0]==='drawArrays'&&c[1]===gl.TRIANGLES&&c[3]===6));
});
