(function(root){
  let layer;
  const ns='http://www.w3.org/2000/svg';
  function svgNode(tag,attributes,parent){
    const node=document.createElementNS(ns,tag);
    for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
    parent.appendChild(node);return node;
  }
  function create(){
    layer=document.createElement('div');layer.id='noesisBackground';
    layer.setAttribute('aria-hidden','true');
    const circleSvg=svgNode('svg',{class:'noesis-great-circle',viewBox:'0 0 1000 1000'},layer);
    const ring=svgNode('g',{class:'noesis-circle'},circleSvg);
    for(const radius of [330,350,438,460])svgNode('circle',{cx:500,cy:500,r:radius},ring);
    for(let i=0;i<24;i++){
      const g=svgNode('g',{transform:`rotate(${i*15} 500 500)`},ring);
      svgNode('path',{d:'M488 110L500 88L512 110L500 132ZM500 132V151M487 143H513'},g);
    }
    svgNode('path',{d:'M500 170L786 665H214ZM500 830L214 335H786Z'},ring);
    for(const side of ['left','right']){
      const panel=document.createElement('div');panel.className='noesis-side '+side;layer.appendChild(panel);
      const svg=svgNode('svg',{viewBox:'0 0 300 900',preserveAspectRatio:'xMidYMid slice'},panel);
      for(let i=0;i<7;i++){
        const y=770-i*98;
        const group=svgNode('g',{class:'noesis-rune','data-row':i},svg);
        svgNode('path',{d:`M42 ${y+20}V${y-20}L56 ${y}L42 ${y+8}M244 ${y-20}V${y+20}L258 ${y}L244 ${y-8}`},group);
      }
      for(let i=0;i<22;i++){
        const x=22+(i*67)%256;
        svgNode('path',{class:'noesis-mote','data-index':i,d:i%4===0?`M${x-5} 0h10m-10 5h10m-10 5h10m-2-12v17`:`M${x} -3l2 3-2 3-2-3Z`},svg);
      }
    }
    document.body.appendChild(layer);
  }
  root.updateNoesisBackground=function(elapsed,beatMs,chorus){
    if(elapsed<0){if(layer)layer.hidden=true;return;}
    if(!layer)create();
    layer.hidden=false;
    const beats=elapsed/beatMs;
    layer.style.opacity=Math.min(1,elapsed/650);
    layer.style.setProperty('--noesis-pulse',chorus?(.45+.55*Math.pow(1-beats%1,3)):0);
    layer.classList.toggle('chorus',chorus);
    layer.querySelector('.noesis-circle').setAttribute('transform',`rotate(${chorus?(beats-4)*0.65:0} 500 500)`);
    layer.querySelectorAll('.noesis-rune').forEach(node=>{
      const row=Number(node.dataset.row);
      node.style.opacity=chorus?(.2+.8*Math.pow(Math.max(0,1-((beats-row*.45)%4+4)%4),2)):.15;
    });
    layer.querySelectorAll('.noesis-mote').forEach(node=>{
      const i=Number(node.dataset.index),phase=((elapsed/6500+i/22)%1);
      node.setAttribute('transform',`translate(${Math.sin(phase*6+i)*9} ${940-phase*1000})`);
      node.style.opacity=chorus?Math.sin(phase*Math.PI)*.8:0;
    });
  };
})(globalThis);
