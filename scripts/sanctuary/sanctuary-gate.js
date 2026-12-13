(function(root){
  let active = false, timers = [],opened=false,generation=0;
  try{opened=JSON.parse(localStorage.getItem('rhythmGame')||'{}').storyRead?.chapter6_episode6===true;}catch(error){console.warn('Gate state could not load:',error);}
  const gate = document.getElementById('greatGate');
  const svg = gate.querySelector('svg');
  // 枠は固定層、装飾と中央の継ぎ目は可動層に分ける。
  const aperture = 'M66 388V182Q66 120 160 51Q254 120 254 182V388Z';
  const artwork = svg.innerHTML
    .replace(/<path class="gate-stone"[^>]*\/>/, '<path class="gate-stone" d="' + aperture + '"/>')
    .replace(/<g class="gate-outline">[\s\S]*?<\/g>/, '<g class="gate-outline gate-leaf-inlay"><path d="M160 51V388M81 360V190Q81 146 144 95V360ZM176 95Q239 146 239 190V360H176Z"/></g>');
  svg.innerHTML = '<defs><clipPath id="gateAperture"><path d="' + aperture + '"/></clipPath><clipPath id="gateLeftLeaf"><rect x="0" y="0" width="160" height="400"/></clipPath><clipPath id="gateRightLeaf"><rect x="160" y="0" width="160" height="400"/></clipPath><radialGradient id="gateBeyondGlow"><stop stop-color="#243537"/><stop offset="1" stop-color="#071317"/></radialGradient></defs><path class="gate-opening" fill="url(#gateBeyondGlow)" d="M34 388V174Q34 92 160 12Q286 92 286 174V388Z"/><g class="gate-sliding-panels" clip-path="url(#gateAperture)"><g class="gate-leaf gate-leaf-left"><g clip-path="url(#gateLeftLeaf)">' + artwork + '</g><path class="gate-slide-edge" d="M160 12L169 19V388H160Z"/></g><g class="gate-leaf gate-leaf-right"><g clip-path="url(#gateRightLeaf)">' + artwork + '</g><path class="gate-slide-edge gate-slide-edge-right" d="M160 12L151 19V388H160Z"/></g></g><g class="gate-fixed-frame"><path class="gate-fixed-stone" fill-rule="evenodd" d="M34 388V174Q34 92 160 12Q286 92 286 174V388Z' + aperture + '"/><path class="gate-outline" d="M34 388V174Q34 92 160 12Q286 92 286 174V388ZM48 388V178Q48 104 160 30Q272 104 272 178V388M66 388V182Q66 120 160 51Q254 120 254 182V388"/></g>';
  // 開放後、広間側から見える回廊。扉の内側に固定し、奥ほど暗くぼかす。
  const corridorPreview='<g class="gate-corridor-preview" clip-path="url(#gateAperture)" pointer-events="none"><g filter="url(#gateCorridorBlur)"><path d="M66 51H254V388H66Z" fill="#071218"/><path d="M66 51L143 235V270L66 388ZM254 51L177 235V270L254 388Z" fill="#20333a"/><path d="M66 388L143 270H177L254 388Z" fill="#1a2c32"/><path d="M66 51H254L177 235H143Z" fill="#14232c"/><path d="M143 235H177V270H143Z" fill="#263c40"/>'+[[80,240,94,382],[106,214,165,330],[126,194,211,295],[139,181,234,275]].map(([l,r,t,b])=>'<path d="M'+l+' '+b+'V'+(t+40)+'Q'+l+' '+(t+13)+' 160 '+t+'Q'+r+' '+(t+13)+' '+r+' '+(t+40)+'V'+b+'" fill="none" stroke="#78968d" stroke-opacity=".4" stroke-width="1.3"/>').join('')+'<path d="M119 388L153 270M201 388L167 270M94 357H226M112 329H208M129 300H191" fill="none" stroke="#6a9290" stroke-opacity=".35"/><g fill="#a6e7f3"><path d="M102 233L105 243L102 253L99 243ZM218 233L221 243L218 253L215 243Z"/><path d="M132 244L134 250L132 256L130 250ZM188 244L190 250L188 256L186 250Z"/></g><path d="M153 264H167V270H153ZM155 255H165V264H155Z" fill="#829c92" opacity=".5"/><path d="M157 255Q151 244 160 238M162 255Q168 245 161 240" fill="none" stroke="#b8f0ff" stroke-width=".7" opacity=".45"/></g><path d="M66 51H254V388H66Z" fill="#030a10" opacity=".25"/></g>';
  svg.innerHTML=svg.innerHTML.replace('<defs>','<defs><filter id="gateCorridorBlur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.1"/></filter>');
  svg.innerHTML=svg.innerHTML.replace('<g class="gate-sliding-panels"',corridorPreview+'<g class="gate-sliding-panels"');
  if(opened){gate.classList.add('gate-open');document.getElementById('hallHint').hidden=true;}
  function cancel(){
    generation++;opened=false;
    root.SanctuaryEntryTransition?.cancel();
    timers.forEach(clearTimeout);timers=[];active=false;
    document.body.classList.remove('opening-great-gate','gate-rumbling');
    gate.classList.remove('gate-open');
    document.getElementById('hallHint').hidden=false;
    document.getElementById('entryVeil').classList.remove('covered');
  }
  function travelThroughGate(onArrive,sound){
    const world=document.getElementById('hallWorld'),base=world.style.transform;
    const match=base.match(/translateZ\(([-\d.]+)px\)/),start=match?Number(match[1]):420;
    world.style.transition='none';
    root.SanctuaryEntryTransition.run({sound,
      move(t){world.style.transform=base.replace(/translateZ\([^)]*\)/,'translateZ('+(start+(1090-start)*t)+'px)');},
      onArrive
    });
  }
  root.SanctuaryGate = {
    get active(){return active;},
    get opened(){return opened;},
    leave(){
      timers.forEach(clearTimeout);timers=[];active=false;
      document.body.classList.remove('opening-great-gate','gate-rumbling');
      document.getElementById('hallWorld').style.transition='none';
    },
    cancel,
    open(){
      if(active)return;
      if(opened){active=true;travelThroughGate(()=>{active=false;root.SanctuaryBeyond?.show();},true);return;}
      active=true;
      document.getElementById('hallHint').hidden=true;
      const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.body.classList.add('opening-great-gate');
      root.SanctuaryAudio?.openBigDoor();
      document.body.classList.add('gate-rumbling');
      timers.push(setTimeout(()=>{gate.classList.add('gate-open');try{localStorage.setItem('glassbeatSanctuaryGreatGateV1','open');}catch(error){console.warn('Gate unlock could not save:',error);}},reduced?0:500));
      timers.push(setTimeout(()=>{
        document.body.classList.remove('gate-rumbling');
        travelThroughGate(()=>{
          const token=generation;
          root.SanctuaryBeyond?.show({storyPending:true});
          // 到着後に台座を見せ、同じ景色の上で本文を再生する。
          timers.push(setTimeout(async()=>{
            if(token!==generation)return;
            try {
              root.SanctuaryBeyond?.freezeIntroCamera();
              const result=await root.SanctuaryStory.play('chapter6_episode6');
              if(token!==generation)return;
              opened=result?.completed===true;
              if(opened)await root.SanctuaryBeyond?.finishIntro();
              else root.SanctuaryBeyond?.abortIntro();
            } finally {
              if(token===generation){timers=[];active=false;document.body.classList.remove('opening-great-gate');}
            }
          },2000));
        },false);
      },reduced?250:4300));
    }
  };
  window.addEventListener('pagehide',cancel);
})(globalThis);
