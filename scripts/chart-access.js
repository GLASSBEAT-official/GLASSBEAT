(function(root){
  const ticketKey='glassbeatChartAccessTicket',reloadKey='glassbeatChartReloadPermit';
  function signature(params){const copy=new URLSearchParams(params);copy.delete('userOffset');copy.delete('boss6PreviewResume');copy.delete('debug');if(!copy.has('song'))copy.set('song','song1');copy.set('difficulty',String(Number(copy.get('difficulty'))||0));copy.sort();return copy.toString();}
  function issue(url){if(!url.includes('game.html?'))return url;const params=new URLSearchParams(url.slice(url.indexOf('?')+1));try{root.sessionStorage.setItem(ticketKey,JSON.stringify({signature:signature(params),expiresAt:Date.now()+15000}));}catch(error){console.warn('chart access ticket:',error);}return url;}
  function consume(params){
    try{const raw=root.sessionStorage.getItem(ticketKey);root.sessionStorage.removeItem(ticketKey);const ticket=JSON.parse(raw||'null'),key=signature(params),reload=root.performance.getEntriesByType('navigation')[0]?.type==='reload';
      if((ticket&&ticket.signature===key&&ticket.expiresAt>=Date.now())||(reload&&root.sessionStorage.getItem(reloadKey)===key)){root.sessionStorage.setItem(reloadKey,key);return true;}
    }catch(error){console.warn('chart access validation:',error);}return false;
  }
  function songLocked(song,info,save,index){
    if(root.SanctuarySongUnlocks?.includes(song)&&root.SanctuarySongUnlocks.locked(song))return true;
    if(['song13','song24','song37'].includes(song)&&save.mapRewardUnlockedSongs?.[song]!==true)return true;
    if(['song28','song43'].includes(song)&&save.mapClearUnlockedSongs?.[song]!==true&&!save.mapProgress?.map04?.clearedPieces?.includes(song==='song28'?'piece05':'piece09'))return true;
    const read=id=>save.storyRead?.[id]===true;
    const checks={song3:()=>read('chapter1_episode5'),boss:()=>save.secretBossUnlocked===true,song9:()=>save.song9Unlocked===true,song11:()=>read('chapter2_episode6'),boss2:()=>save.boss2Unlocked===true,boss3:()=>save.boss3Unlocked===true,boss5:()=>save.boss5InitialScoreSaved===true||Object.values(save.boss5||{}).some(r=>r&&Object.hasOwn(r,'bestScore')),song18:()=>save.song18Unlocked===true||read('chapter3_episode12'),song26:()=>save.song26Unlocked===true||save.storyFlags?.chapter3CreditsSeen===true,song33:()=>save.song33Unlocked===true,song34:()=>read('chapter4_episode8'),song35:()=>save.song35Unlocked===true||save.storyFlags?.boss4PuzzleStarted===true||Object.values(save.song35||{}).some(r=>r?.played===true),song54:()=>save.song54Unlocked===true,boss6:()=>index<=(root.Boss6Trial?.maxUnlocked(save)??-1)};
    if(checks[song]&&!checks[song]())return true;
    if(Number(info.shardUnlockCost)>0&&save.shardUnlockedSongs?.[song]!==true&&!(song==='song26'&&checks.song26()))return true;
    return false;
  }
  function locked(song,index,info,params,save){
    if(root.DeveloperUnlock?.enabled(save))return false;
    if(root.Chapter6Access?.isSong(song)&&!root.Chapter6Access.allowed(save))return true;
    if(songLocked(song,info,save,index))return true;
    let max=Number(save.song19MaxClearedDifficulty);if(!Number.isInteger(max))max=save.boss3UnlockChallengeCleared===true?Math.max(0,Math.min(2,Number(save.boss3UnlockChallengeDifficulty)||0)):-1;
    if(['song19','boss3'].includes(song)&&index>max)return true;
    if(song==='boss4'&&index>(Number.isInteger(Number(save.boss4MaxUnlockedDifficulty))?Math.max(-1,Math.min(2,Number(save.boss4MaxUnlockedDifficulty))):-1))return true;
    if(params.get('bulletChallenge')==='1'&&!info.challengeChart)return true;
    const chart=info.charts?.[index];
    if(!chart)return true;
    if(params.get('scrapped')==='1'&&!info.scrappedChart)return true;
    if(params.get('challenge')==='1'&&!info.challengeChart)return true;
    return root.Boss6Trial?.chartLocked(song,chart,index,save,info)===true;
  }
  const api={issue,authorize:issue,consume,locked,songLocked};root.ChartAccess=api;
})(globalThis);
