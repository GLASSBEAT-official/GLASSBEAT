(function(root){
  const key='glassbeatSanctuaryMidbossReturnV1';
  try{
    const saved=JSON.parse(sessionStorage.getItem(key)||'null');sessionStorage.removeItem(key);
    if(!saved||saved.song!=='song52'||!Number.isFinite(saved.at)||Date.now()-saved.at>21600000)return;
    root.SanctuaryMidboss.open({resumeCompleted:saved.completed===true});
  }catch(error){console.warn('Noesis return could not load:',error);}
})(globalThis);
