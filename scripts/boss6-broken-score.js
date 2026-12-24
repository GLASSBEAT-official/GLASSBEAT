(function(root){
  'use strict';
  const ns='http://www.w3.org/2000/svg',cx=837,cy=375,fadeMs=900;
  let layer=null,world=null,expansionLayer=null,expansionAnimation=null,rings=[],fractures=[],viewport='',lastPaint=-Infinity;
  function node(tag,attrs,parent){
    const element=root.document.createElementNS(ns,tag);
    for(const [key,value]of Object.entries(attrs))element.setAttribute(key,String(value));
    parent.appendChild(element);return element;
  }
  const point=(r,a)=>{const t=a*Math.PI/180;return [(cx+Math.cos(t)*r).toFixed(2),(cy+Math.sin(t)*r).toFixed(2)];};
  function arc(r,a,b){const p=point(r,a),q=point(r,b);return 'M'+p.join(' ')+'A'+r+' '+r+' 0 0 1 '+q.join(' ');}
  function scoreNote(parent,transform,small=false){
    const g=node('g',{transform,class:small?'boss6-score-falling-note':'boss6-score-note'},parent);
    node('ellipse',{cx:0,cy:0,rx:7,ry:4.5,transform:'rotate(-25)',class:'score-note-head'},g);
    node('path',{d:'M5-2V-31C5-22 20-23 12-12',class:'score-note-stem'},g);
    return g;
  }
  function create(){
    layer=root.document.createElement('div');layer.id='boss6BrokenScore';layer.setAttribute('aria-hidden','true');
    expansionLayer=root.document.createElement('div');expansionLayer.className='boss6-score-expansion';layer.appendChild(expansionLayer);
    world=node('svg',{class:'boss6-score-world',viewBox:'0 0 1672 941'},expansionLayer);
    const sections=[[-14,33],[47,92],[108,158],[175,223],[239,285],[302,341]];
    for(const [index,radius]of [318,437].entries()){
      const group=node('g',{class:'boss6-score-ring'},world);rings.push(group);
      for(let line=0;line<5;line++)for(const [a,b]of sections){
        const d=arc(radius+(line-2)*7,a+line*.45,b-line*.25);
        node('path',{d,class:'score-staff-under'},group);
        node('path',{d,class:'score-staff'},group);
      }
      for(const [i,angle]of [8,61,83,123,148,196,215,256,276,321].entries()){
        const r=radius+((i%5)-2)*7,p=point(r,angle);
        scoreNote(group,'translate('+p.join(' ')+') rotate('+(angle+90+(i%3-1)*9)+')');
      }
      for(const [i,[a,b]]of sections.entries()){
        const angle=b+2,p=point(radius-22,angle),q=point(radius+9,angle+1.5),r=point(radius+27,angle-.6);
        const fracture=node('path',{d:'M'+p.join(' ')+'L'+q.join(' ')+'L'+r.join(' '),class:'boss6-score-fracture'},group);
        fractures.push({element:fracture,phase:i*.42+index*.75});
        node('path',{d:'M'+point(radius-18,a+9).join(' ')+'L'+point(radius+18,a+9).join(' '),class:'score-bar'},group);
      }
    }
    for(const side of [0,1]){
      const panel=root.document.createElement('div');panel.className='boss6-score-side '+(side?'right':'left');layer.appendChild(panel);
      const svg=node('svg',{class:'boss6-score-notation',viewBox:'0 0 300 900',preserveAspectRatio:'xMidYMid slice'},panel);
      for(let row=0;row<4;row++){
        const y=150+row*190;
        for(let line=0;line<5;line++)node('path',{d:'M12 '+(y+line*8)+'L83 '+(y+line*8-9)+'M102 '+(y+line*8+2)+'L245 '+(y+line*8+15),class:'score-side-staff'},svg);
        scoreNote(svg,'translate('+(58+row%2*90)+' '+(y+17)+') rotate('+(side?15:-15)+')');
        node('path',{d:'M87 '+(y-12)+'L99 '+(y+3)+'L91 '+(y+18)+'L103 '+(y+45),class:'score-side-tear'},svg);
      }
    }
    root.document.body.appendChild(layer);
  }
  function fit(){
    const key=root.innerWidth+':'+root.innerHeight;if(viewport===key)return;viewport=key;
    const scale=Math.max(root.innerWidth/1672,root.innerHeight/941);
    Object.assign(expansionLayer.style,{width:1672*scale+'px',height:941*scale+'px',left:(root.innerWidth-1672*scale)/2+'px',top:(root.innerHeight-941*scale)/2+'px'});
  }
  function prepare(){if(!layer){create();layer.hidden=true;}fit();}
  function update(currentMs,startMs,fadeStartMs,beatMs,exitMs=fadeMs,expand=false){
    if(currentMs<startMs||currentMs>=fadeStartMs+exitMs){if(layer)layer.hidden=true;return;}
    if(!layer)create();layer.hidden=false;fit();
    const elapsed=currentMs-startMs;
    const appear=Math.min(1,elapsed/650),disappear=1-Math.min(1,Math.max(0,(currentMs-fadeStartMs)/exitMs));
    layer.style.opacity=String(appear*disappear);
    // Expand the already-painted SVG as one composited surface, not every path.
    const exit=Math.min(1,Math.max(0,(currentMs-fadeStartMs)/exitMs));
    const expansion=expand?1+1.2*(1-Math.pow(1-exit,3)):1;
    if(expand&&exit>0&&typeof expansionLayer.animate==='function'){
      if(!expansionAnimation){expansionAnimation=expansionLayer.animate([{transform:'translateZ(0) scale(1)'},{transform:'translateZ(0) scale(2.2)'}],{duration:exitMs,easing:'cubic-bezier(.333333,1,.666667,1)',fill:'both'});expansionAnimation.pause();}
      expansionAnimation.currentTime=Math.min(exitMs,currentMs-fadeStartMs);
    }else expansionLayer.style.transform='translateZ(0) scale('+expansion.toFixed(5)+')';
    if(expand&&exit>0)return;
    // Static notation geometry updates at 30 fps.
    if(currentMs>=lastPaint&&currentMs-lastPaint<1000/30)return;lastPaint=currentMs;
    const seconds=elapsed/1000,beats=elapsed/Math.max(1,beatMs);
    rings[0].setAttribute('transform','rotate('+(seconds*2.8)+' '+cx+' '+cy+') translate('+cx+' '+cy+') scale(1.35000) translate('+(-cx)+' '+(-cy)+')');
    rings[1].setAttribute('transform','rotate('+(-seconds*1.9)+' '+cx+' '+cy+') translate('+cx+' '+cy+') scale(1.48000) translate('+(-cx)+' '+(-cy)+')');
    for(const item of fractures){
      const phase=((beats-item.phase)%4+4)%4;
      item.element.style.opacity=String(.25+.75*Math.exp(-phase*5));
    }

  }
  function reset(){expansionAnimation?.cancel();expansionAnimation=null;layer?.remove();layer=null;world=null;expansionLayer=null;rings=[];fractures=[];viewport='';lastPaint=-Infinity;}
  root.Boss6BrokenScore={prepare,update,reset};
})(globalThis);
