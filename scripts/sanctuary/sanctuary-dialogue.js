(function (root) {
  const scenes = [
    { id:'breaka',name:'ブレイカ',icon:'images/partners/breaka_icon.png',color:'#a5eeff',lines:[
      '「すごい、部屋の中こんなふうになってるんだ！」',
      '「これを解けば、音が鳴るのかな？」'
    ] },
    { id:'lyra',name:'リラ',icon:'images/partners/lyra_icon.png',color:'#ffb5be',lines:[
      '「床の石と、壁のくぼみ……。どうやら、はめ込めってことね。」',
      '「向きを変えれば収まるはず。やってみよう。」'
    ] },
    { id:'isabel',name:'イザベル',icon:'images/partners/isabel_icon.png',color:'#b8edc5',lines:[
      '「へえ、面白いわね。不思議な仕掛け……。」',
      '「真ん中の石は動かないみたい。まずは、ほかの石を揃えてみましょう。」'
    ] }
  ];
  const key = 'glassbeatSanctuaryRoomIntrosV1';
  const dialog = document.getElementById('roomDialogue');
  const next = document.getElementById('roomDialogueNext');
  let seen = {}, scene = null, line = 0, transient=false,resolveDialogue=null,advanceAfter=0;
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) seen = saved;
  } catch (error) { console.warn('Sanctuary dialogue could not load:',error); }
  const dialogueNow=()=>root.performance?.now?.()??Date.now();
  function render() {
    document.getElementById('roomDialogueIcon').src = scene.icon || 'assets/black.png';
    dialog.classList?.toggle('system-dialogue',scene.system === true);
    dialog.classList?.toggle('voice-dialogue',scene.voice === true);
    dialog.classList?.toggle('narration-dialogue',scene.narration === true);
    dialog.classList?.toggle('character-dialogue',Boolean(scene.icon)&&!scene.system&&!scene.voice);
    document.getElementById('roomDialogueIcon').alt = scene.name;
    document.getElementById('roomDialogueName').textContent = scene.name;
    document.getElementById('roomDialogueText').textContent = scene.lines[line];
    dialog.style.setProperty('--dialogue-color',scene.color);
    const last = line === scene.lines.length-1;
    next.textContent = last ? '✓' : '›';
    next.setAttribute('aria-label',last ? '会話を閉じる' : '次のセリフ');
  }
  function close(markSeen = false) {
    if (scene && markSeen && !transient) {
      seen[scene.id] = true;
      try { localStorage.setItem(key,JSON.stringify(seen)); }
      catch (error) { console.warn('Sanctuary dialogue could not save:',error); }
    }
    const resolve=resolveDialogue;resolveDialogue=null;
    scene = null;line = 0;transient=false;advanceAfter=0;dialog.classList?.remove('system-dialogue','voice-dialogue','character-dialogue','narration-dialogue');
    if (dialog.open) dialog.close();
    resolve?.(markSeen);
  }
  dialog.addEventListener('click',()=>{
    if (!scene||dialogueNow()<advanceAfter) return;
    if (line < scene.lines.length-1) { line++;render(); }
    else close(true);
  });
  dialog.addEventListener('cancel',event=>{event.preventDefault();if(dialogueNow()>=advanceAfter)close(true);});
  root.SanctuaryRoomDialogue = {
    say(index,lines,{minDisplayMs=0,icon=null}={}) {
      if(root.SanctuaryBetrayalEnding?.complete)return Promise.resolve(false);
      close();
      return new Promise(resolve=>{
        scene={...scenes[index],...(icon?{icon}:{}),lines:[...lines]};line=0;transient=true;resolveDialogue=resolve;advanceAfter=dialogueNow()+Math.max(0,Number(minDisplayMs)||0);
        render();dialog.showModal();next.focus({preventScroll:true});
      });
    },
    saySystem(name,lines,{voice=false,narration=false}={}) {
      if(root.SanctuaryBetrayalEnding?.complete&&!narration)return Promise.resolve(false);
      close();
      return new Promise(resolve=>{
        scene={name,icon:'assets/black.png',color:voice||narration?'#c2ccd0':'#ff6570',system:!voice&&!narration,voice,narration,lines:[...lines]};line=0;transient=true;resolveDialogue=resolve;
        render();dialog.showModal();next.focus({preventScroll:true});
      });
    },
    showFirst(index) {
      if(root.SanctuaryBetrayalEnding?.complete)return;
      const entry = scenes[index];
      if (!entry || seen[entry.id] === true) return;
      close();scene = entry;line = 0;render();dialog.showModal();next.focus({preventScroll:true});
    },
    close,
    reset() {
      close();seen = {};
      try { localStorage.removeItem(key); }
      catch (error) { console.warn('Sanctuary dialogue could not reset:',error); }
    }
  };
})(globalThis);
