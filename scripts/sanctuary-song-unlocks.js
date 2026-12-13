(function(root){
  const rooms={song50:'lyra',song53:'breaka',song47:'isabel'};
  const ids=new Set([...Object.keys(rooms),'song52','song48','song57']);
  function json(key){try{return JSON.parse(root.localStorage.getItem(key)||'{}')||{};}catch{return {};}}
  function locked(song){
    if(root.DeveloperUnlock?.enabled())return false;
    if(!ids.has(song))return false;
    if(rooms[song])return json('glassbeatSanctuaryClearedRoomsV1')[rooms[song]]!==true;
    if(song==='song52')return root.localStorage.getItem('glassbeatSanctuaryMidbossV1')!=='complete';
    if(song==='song57'){const state=json('glassbeatSanctuaryGuardianV1');return !(state.defeated&&state.victorySeen);}
    const save=json('rhythmGame');return !(save.sanctuarySong48Cleared===true||save.song48?.challenge?.cleared===true);
  }
  root.SanctuarySongUnlocks={includes:song=>ids.has(song),locked,message:'Beneath the Blessingにて解禁可能'};
})(globalThis);
