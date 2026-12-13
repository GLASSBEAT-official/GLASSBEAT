(function(root){
  function enabled(save){
    if(save===undefined){try{save=JSON.parse(root.localStorage.getItem('rhythmGame')||'null');}catch{return false;}}
    return save?.profile?.username==='かいはつしゃ';
  }
  root.DeveloperUnlock={enabled};
})(globalThis);
