(function(root){
  const songs=new Set(['song51','song12','song49','song50','song53','song47','song52','song48','song57','song54','boss6']);
  function allowed(){return false;}
  const isChapter=chapter=>chapter?.episodes?.some(episode=>episode.id?.startsWith('chapter6_'))===true;
  const debug=new URLSearchParams(root.location?.search||'').get('debug')==='1';
  root.Chapter6Access={allowed,isChapter,isSong:song=>songs.has(song),debug};
})(globalThis);
