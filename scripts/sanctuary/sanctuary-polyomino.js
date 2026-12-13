(function (root) {
  // 左上から横に1〜25と数えた指定の5ピース。90度回転可能、反転なし。
  const pieces = [
    [1,6,7,8,11], [2,3,4,5,10], [9,14,15,20,25],
    [12,13,18,19,24], [16,17,21,22,23]
  ].map((numbers,id) => {
    const coordinates = numbers.map(n => [(n-1)%5,Math.floor((n-1)/5)]);
    const minX = Math.min(...coordinates.map(c=>c[0])), minY = Math.min(...coordinates.map(c=>c[1]));
    const cells = coordinates.map(([x,y])=>[x-minX,y-minY]);
    return { id,cells,width:Math.max(...cells.map(c=>c[0]))+1,height:Math.max(...cells.map(c=>c[1]))+1 };
  });
  const initial = () => pieces.map(() => null);
  function getPiece(id,turn = 0) {
    if (!pieces[id]) return null;
    let cells = pieces[id].cells.map(p => p.slice());
    for (let n = 0; n < ((turn % 4) + 4) % 4; n++) {
      cells = cells.map(([x,y]) => [-y,x]);
      const minX = Math.min(...cells.map(p=>p[0])), minY = Math.min(...cells.map(p=>p[1]));
      cells = cells.map(([x,y])=>[x-minX,y-minY]);
    }
    return {id,cells,width:Math.max(...cells.map(p=>p[0]))+1,height:Math.max(...cells.map(p=>p[1]))+1};
  }
  function canPlace(positions,id,x,y,turns = []) {
    const piece = getPiece(id,turns[id] || 0);
    if (!piece || !Number.isInteger(x) || !Number.isInteger(y)) return false;
    if (piece.cells.some(([dx,dy]) => x+dx < 0 || x+dx >= 5 || y+dy < 0 || y+dy >= 5)) return false;
    const occupied = new Set();
    positions.forEach((p,i) => { if (p && i !== id) getPiece(i,turns[i] || 0).cells.forEach(([dx,dy]) => occupied.add((p.y+dy)*5+p.x+dx)); });
    return piece.cells.every(([dx,dy]) => !occupied.has((y+dy)*5+x+dx));
  }
  function valid(positions,turns = []) {
    return Array.isArray(turns) && (turns.length === 0 || (turns.length === pieces.length && turns.every(t=>Number.isInteger(t)&&t>=0&&t<4)))
      && Array.isArray(positions) && positions.length === pieces.length
      && positions.every((p,i) => p === null || (typeof p === 'object' && Number.isInteger(p.x) && Number.isInteger(p.y)))
      && positions.every((p,i) => !p || canPlace(positions,i,p.x,p.y,turns));
  }
  const isSolved = (positions,turns = []) => valid(positions,turns) && positions.every(Boolean);
  function pointInRotationZone(x,y,rect) {
    const dx = Math.abs(x-(rect.left+rect.width/2)), dy = Math.abs(y-(rect.top+rect.height/2));
    return dx <= rect.width/2 && dy <= rect.height/2-dx/Math.sqrt(3);
  }
  function nearestPlacement(positions,id,x,y,turns = []) {
    let result = null, distance = .95;
    for (let row = 0; row < 5; row++) for (let col = 0; col < 5; col++) {
      const delta = Math.hypot(col-x,row-y);
      if (delta <= distance && canPlace(positions,id,col,row,turns)) {
        result = {x:col,y:row};distance = delta;
      }
    }
    return result;
  }
  function isFloorReturn(pointerY,pieceTop,boardBottom,unit) {
    return pointerY > boardBottom+unit && pieceTop > boardBottom+unit*.15;
  }
  const rules = { pieces,initial,getPiece,canPlace,valid,isSolved,pointInRotationZone,nearestPlacement,isFloorReturn };
  if (typeof module !== 'undefined' && module.exports) { module.exports = rules; return; }
  const storageKey = 'glassbeatSanctuaryLyraPolyominoV3';
  let positions = initial(), host = null, tray = null, onSolved, drag = null;
  let resizePending = false;
  let turns = pieces.map(()=>0), selectedId = null;
  let practiceBackup=null;
  let restored = false;
  const complete = () => isSolved(positions,turns);
  const fits = (id,x,y) => canPlace(positions,id,x,y,turns);
  let floorOrder = pieces.map(piece => piece.id);
  function shuffleFloor() {
    floorOrder = pieces.map(piece => piece.id);
    for (let i = floorOrder.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [floorOrder[i],floorOrder[j]] = [floorOrder[j],floorOrder[i]];
    }
  }
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (saved && Array.isArray(saved.turns) && saved.turns.length === pieces.length && valid(saved.positions,saved.turns)) { positions = saved.positions; turns = saved.turns; restored = true; }
    else if (!saved) {
      const legacy = JSON.parse(localStorage.getItem('glassbeatSanctuaryLyraPolyominoV2') || 'null');
      if (valid(legacy)) { positions = legacy; restored = true; }
    }
  } catch (error) { console.warn('Lyra puzzle could not load:',error); }
  if (!restored) { turns = pieces.map(()=>Math.floor(Math.random()*4)); save(); }
  function save() {
    if(practiceBackup)return;
    try { localStorage.setItem(storageKey,JSON.stringify({positions,turns})); }
    catch (error) { console.warn('Lyra puzzle could not save:',error); }
  }
  function pieceMarkup(piece) {
    return piece.cells.map(([x,y]) => `<span class="poly-block" style="grid-column:${x+1};grid-row:${y+1}"></span>`).join('');
  }
  function makePiece(id,unit,extra = '') {
    const piece = getPiece(id,turns[id]), node = document.createElement('div');
    node.className = 'poly-piece poly-color-' + id + (extra ? ' '+extra : '');
    node.style.setProperty('--poly-unit',unit+'px');
    node.style.width = piece.width*unit+'px'; node.style.height = piece.height*unit+'px';
    node.style.gridTemplateColumns = `repeat(${piece.width},1fr)`;
    node.style.gridTemplateRows = `repeat(${piece.height},1fr)`;
    node.innerHTML = pieceMarkup(piece);
    return node;
  }
  function boardGeometry() {
    const rect = host.querySelector('.poly-board').getBoundingClientRect();
    return { rect,unit:rect.width/5 };
  }
  function selectPiece(id) {
    if (!host || drag || complete()) return;
    selectedId = id;
    host.querySelectorAll('[data-poly-piece]').forEach(node=>node.classList.toggle('poly-selected',Number(node.dataset.polyPiece) === id));
    tray.querySelectorAll('[data-poly-piece]').forEach(node=>node.classList.toggle('poly-selected',Number(node.dataset.polyPiece) === id));
    host.querySelectorAll('.poly-rotation-zone').forEach(zone=>{
      zone.classList.add('has-selection');
      zone.setAttribute('aria-label',`ピース${id+1}を${zone.dataset.turn === '-1' ? '左' : '右'}に90度回転。ドラッグ中はこのエリアへ移動`);
    });
  }
  function clearSelection() {
    selectedId = null;
    host?.querySelectorAll('.poly-rotation-zone').forEach(zone=>zone.classList.remove('has-selection'));
    if (host) host.querySelectorAll('.poly-selected').forEach(node=>node.classList.remove('poly-selected'));
    if (tray) tray.querySelectorAll('.poly-selected').forEach(node=>node.classList.remove('poly-selected'));
  }
  function rotateSelected(direction = 1) {
    if (selectedId === null || drag || complete()) return;
    const id = selectedId, next = turns.slice(); next[id] = (next[id]+direction+4)%4;
    const position = positions[id];
    if (position && !canPlace(positions,id,position.x,position.y,next)) {
      const zone = host.querySelector(direction === -1 ? '.poly-rotation-ccw' : '.poly-rotation-cw');
      zone.title = 'この位置では回転できません。床へ戻して回転できます。';
      zone.classList.remove('rotation-blocked');void zone.offsetWidth;zone.classList.add('rotation-blocked');
      return;
    }
    turns = next; save(); render(); selectPiece(id);pulseRotationZone(direction);
    host.querySelector(direction === -1 ? '.poly-rotation-ccw' : '.poly-rotation-cw').focus({preventScroll:true});
  }
  function pulseRotationZone(direction = 1) {
    const zone = host.querySelector(direction === -1 ? '.poly-rotation-ccw' : '.poly-rotation-cw');
    zone.classList.remove('zone-turning');void zone.offsetWidth;zone.classList.add('zone-turning');
  }
  function rotateDrag(direction = 1) {
    if (!drag) return;
    pulseRotationZone(direction);
    const old = getPiece(drag.id,turns[drag.id]);
    turns[drag.id] = (turns[drag.id]+direction+4)%4;
    const {unit} = boardGeometry();
    drag.preview.remove();drag.preview = makePiece(drag.id,unit,'poly-preview');
    host.querySelector('.poly-board').appendChild(drag.preview);
    if (drag.pointerId !== undefined) {
      const gripX = direction === 1 ? old.height-drag.gripY : drag.gripY;
      drag.gripY = direction === 1 ? drag.gripX : old.width-drag.gripX;drag.gripX = gripX;
      drag.moved = true;drag.node.classList.add('poly-held');
      drag.ghost.remove();drag.ghost = makePiece(drag.id,unit,'poly-drag-ghost');
      drag.ghost.setAttribute('aria-hidden','true');document.body.appendChild(drag.ghost);
      move({pointerId:drag.pointerId,clientX:drag.lastX,clientY:drag.lastY});
    } else preview();
  }
  function cleanup(keepRotation = false) {
    if (!drag) return;
    const active = drag; drag = null;
    if (!keepRotation) turns[active.id] = active.originalTurn;
    if (active.pointerId !== undefined && active.captureTarget.hasPointerCapture(active.pointerId)) active.captureTarget.releasePointerCapture(active.pointerId);
    active.node.classList.remove('poly-held');
    active.ghost?.remove(); active.preview.remove();
    host?.querySelectorAll('.poly-rotation-zone').forEach(zone=>zone.classList.remove('zone-active'));
    tray?.classList.remove('poly-return-ready');
    if (resizePending) {
      resizePending = false;
      if (host && !host.closest('[hidden]')) render();
    }
  }
  function preview() {
    if (!drag) return;
    const {unit} = boardGeometry(), p = drag.candidate;
    const allowed = fits(drag.id,p.x,p.y);
    const piece = getPiece(drag.id,turns[drag.id]);
    drag.preview.style.width = piece.width*unit+'px';drag.preview.style.height = piece.height*unit+'px';
    drag.preview.style.left = p.x*unit+'px'; drag.preview.style.top = p.y*unit+'px';
    drag.preview.classList.toggle('poly-invalid',!allowed);
  }
  function commit(id,position) {
    const wasSolved = complete();
    const selection = selectedId;
    positions[id] = position; save(); cleanup(true); render();
    if (!wasSolved && complete()) onSolved();
    else {
      if (selection !== null) selectPiece(selection);
      (host.querySelector(`[data-poly-piece="${id}"]`) || tray.querySelector(`[data-poly-piece="${id}"]`))?.focus({preventScroll:true});
    }
  }
  function begin(id,node,event) {
    if (drag || complete()) return;
    if (event && (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0))) return;
    clearSelection();
    const {unit} = boardGeometry();
    const candidate = positions[id] ? {...positions[id]} : {x:0,y:0};
    const previewNode = makePiece(id,unit,'poly-preview');
    host.querySelector('.poly-board').appendChild(previewNode);
    drag = {id,node,preview:previewNode,candidate,moved:!event,originalTurn:turns[id]};
    previewNode.hidden = !!event;
    if (!event) node.classList.add('poly-held');
    if (event) {
      event.preventDefault();
      const rect = node.getBoundingClientRect();
      drag.gripX = (event.clientX-rect.left)/(rect.width/getPiece(id,turns[id]).width);
      drag.gripY = (event.clientY-rect.top)/(rect.height/getPiece(id,turns[id]).height);
      drag.pointerId = event.pointerId;
      drag.captureTarget = host;
      drag.startX = event.clientX; drag.startY = event.clientY;
      drag.lastX = event.clientX;drag.lastY = event.clientY;
      drag.ghost = makePiece(id,unit,'poly-drag-ghost');
      drag.ghost.hidden = true;
      drag.ghost.setAttribute('aria-hidden','true'); document.body.appendChild(drag.ghost);
      // ゴーストやピースの描画変更に影響されない要素でホールドを維持する。
      host.setPointerCapture(event.pointerId); move(event);
    } else preview();
  }
  function move(event) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)<7) return;
    drag.moved = true;
    drag.lastX = event.clientX;drag.lastY = event.clientY;
    drag.ghost.hidden = false; drag.preview.hidden = false;
    drag.node.classList.add('poly-held');
    const {rect,unit} = boardGeometry();
    const shape = getPiece(drag.id,turns[drag.id]);
    drag.ghost.style.width = shape.width*unit+'px';drag.ghost.style.height = shape.height*unit+'px';
    const left = event.clientX-drag.gripX*unit, top = event.clientY-drag.gripY*unit;
    drag.ghost.style.left = left+'px'; drag.ghost.style.top = top+'px';
    const rawX = (left-rect.left)/unit, rawY = (top-rect.top)/unit;
    const snapped = nearestPlacement(positions,drag.id,rawX,rawY,turns);
    drag.candidate = snapped || {x:Math.round(rawX),y:Math.round(rawY)};
    drag.snapValid = !!snapped;
    let direction = 0;
    host.querySelectorAll('.poly-rotation-zone').forEach(zone=>{
      const hit = pointInRotationZone(event.clientX,event.clientY,zone.getBoundingClientRect());
      zone.classList.toggle('zone-active',hit);
      if (hit) direction = Number(zone.dataset.turn);
    });
    const onFloor = !snapped && isFloorReturn(event.clientY,top,rect.bottom,unit);
    drag.onFloor = onFloor;
    tray.classList.toggle('poly-return-ready',onFloor && !direction);
    if (direction && drag.insideRotationZone !== direction) {
      drag.insideRotationZone = direction;rotateDrag(direction);return;
    }
    drag.insideRotationZone = direction;
    drag.preview.hidden = !!direction || onFloor;
    preview();
  }
  function end(event) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    move(event);
    const {id,candidate} = drag;
    if (!drag.moved) { cleanup(); selectPiece(id); return; }
    if (drag.insideRotationZone) { commit(id,null); return; }
    if (drag.snapValid) { commit(id,{...candidate}); return; }
    if (drag.onFloor) { commit(id,null); return; }
    cleanup();
  }
  function keyboard(id,node,event) {
    if (complete()) return;
    if (event.key === 'Escape') { event.preventDefault(); cleanup(); clearSelection(); return; }
    if (event.key.toLowerCase() === 'r' && !drag) { event.preventDefault(); selectPiece(id); rotateSelected(event.shiftKey ? -1 : 1); return; }
    if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); commit(id,null); return; }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!drag) begin(id,node);
      else if (drag.id === id && fits(id,drag.candidate.x,drag.candidate.y)) commit(id,{...drag.candidate});
      return;
    }
    if (drag?.id !== id || drag.pointerId !== undefined) return;
    const offsets = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    const delta = offsets[event.key];
    if (delta) { event.preventDefault(); drag.candidate.x = Math.max(-1,Math.min(5,drag.candidate.x+delta[0])); drag.candidate.y = Math.max(-1,Math.min(5,drag.candidate.y+delta[1])); preview(); }
  }
  function render() {
    host.innerHTML = `<div class="poly-board${complete()?' poly-complete':''}" role="group" aria-label="5×5の石板">${Array.from({length:25},()=>'<span class="poly-socket" aria-hidden="true"></span>').join('')}</div>${[1,-1].map(direction=>`<button class="poly-rotation-zone ${direction===1?'poly-rotation-cw':'poly-rotation-ccw'}" data-turn="${direction}" type="button" aria-label="回転エリア。ピースを入れると${direction===1?'右':'左'}に90度回転" ${complete()?'disabled':''}><svg class="poly-zone-frame" viewBox="0 0 100 116" aria-hidden="true"><path d="M50 6L94 31V85L50 110L6 85V31Z"/><path class="poly-zone-notch" d="M50 10V16M50 100V106M10 33L16 36M84 80L90 83M10 83L16 80M84 36L90 33"/></svg><svg class="poly-turn-icon" viewBox="0 0 64 64" aria-hidden="true"><g${direction===-1?' transform="translate(64 0) scale(-1 1)"':''}><path class="poly-icon-arc" d="M19 45A18 18 0 1 1 50 32"/><path class="poly-icon-head" d="M44 29L50 38L56 29Z"/></g></svg></button>`).join('')}`;
    tray.replaceChildren();
    const board = host.querySelector('.poly-board'), {unit} = boardGeometry();
    const floorUnit = parseFloat(getComputedStyle(tray).getPropertyValue('--floor-piece-unit')) || 23;
    host.querySelectorAll('.poly-rotation-zone').forEach(zone=>{
      zone.addEventListener('click',()=>{if(!drag)rotateSelected(Number(zone.dataset.turn));});
      zone.addEventListener('animationend',()=>zone.classList.remove('zone-turning','rotation-blocked'));
    });
    // 入室時に並びを決め、配置・置き直し・リサイズ中は維持する。
    floorOrder.forEach((id,slotIndex) => {
      const node = makePiece(id,positions[id]?unit:floorUnit);
      node.dataset.polyPiece = String(id); node.tabIndex = complete()?-1:0;
      node.setAttribute('role','button');
      node.setAttribute('aria-label',`ピース${id+1}、${positions[id]?'盤面':'床'}。ドラッグで移動、左右の六角形エリアで回転。Rで右回転、Shift+Rで左回転、Enterで選択、矢印で移動、Enterで配置、Deleteで床へ戻す`);
      if (positions[id]) {
        node.classList.add('poly-placed');
        node.style.left = positions[id].x*unit+'px'; node.style.top = positions[id].y*unit+'px';
        board.appendChild(node);
      } else {
        const slot = document.createElement('div');slot.className = 'poly-floor-slot poly-floor-slot-'+slotIndex;
        slot.appendChild(node);
        tray.appendChild(slot);
      }
      node.addEventListener('pointerdown',event=>begin(id,node,event));
      node.addEventListener('dragstart',event=>event.preventDefault());
      node.addEventListener('contextmenu',event=>{if(drag?.id===id){event.preventDefault();rotateDrag();}});
      node.addEventListener('keydown',event=>keyboard(id,node,event));
      node.addEventListener('focus',()=>{if(!drag)selectPiece(id);});
    });
  }
  const resize = () => {
    if (drag) {
      resizePending = true;
      const {unit} = boardGeometry();
      host.querySelectorAll('.poly-placed').forEach(node=>{
        const id = Number(node.dataset.polyPiece), position = positions[id], piece = getPiece(id,turns[id]);
        node.style.left = position.x*unit+'px';node.style.top = position.y*unit+'px';
        node.style.width = piece.width*unit+'px';node.style.height = piece.height*unit+'px';
      });
      return;
    }
    clearSelection(); if (host && !host.closest('[hidden]')) render();
  };
  window.addEventListener('resize',resize);
  // キャプチャが外れても、明示的なpointerup/cancelまで同じpointerIdを追跡する。
  window.addEventListener('pointermove',move,true);
  window.addEventListener('pointerup',end,true);
  window.addEventListener('pointercancel',event=>{if(drag?.pointerId===event.pointerId)cleanup();},true);
  window.addEventListener('blur',()=>cleanup());
  window.addEventListener('keydown',event=>{
    if (!drag || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Escape') { event.preventDefault();cleanup();return; }
    if (event.key.toLowerCase() === 'r' && !event.repeat) { event.preventDefault();rotateDrag(event.shiftKey ? -1 : 1); }
  });
  root.SanctuaryLyraPuzzle = {
    get solved() { return practiceBackup?isSolved(practiceBackup.positions,practiceBackup.turns):complete(); },
    completeForTest() { cleanup();clearSelection();positions=[{x:0,y:0},{x:1,y:0},{x:3,y:1},{x:1,y:2},{x:0,y:3}];turns=pieces.map(()=>0);save();host=null;tray=null; },
    mount(container,floor,callback) { cleanup();clearSelection();shuffleFloor();host = container;tray = floor;onSolved = callback;render(); },
    stop() { cleanup();clearSelection();host = null;tray = null; },
    beginPractice(){cleanup();clearSelection();if(!practiceBackup)practiceBackup={positions:positions.map(p=>p?{...p}:null),turns:turns.slice()};positions=initial();turns=pieces.map(()=>0);},
    endPractice(){if(practiceBackup){cleanup();clearSelection();({positions,turns}=practiceBackup);practiceBackup=null;}},
    reset() { practiceBackup=null;cleanup();clearSelection();positions = initial();turns = pieces.map(()=>Math.floor(Math.random()*4));save();host = null;tray = null; }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
