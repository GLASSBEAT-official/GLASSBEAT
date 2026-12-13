(function(root){
  const extraSongs=['song20']; // Shipped chart not included in songlist selection folders.
  function charts(info){const result=[...(info.charts||[])];for(const [key,name,file]of [['scrappedChart','SCRAPPED','scrapped.txt'],['challengeChart','CHALLENGE','challenge.txt']])if(info[key])result.push({...info[key],difficulty:name,file:info[key].file||file,optional:true});return result.filter(c=>typeof c.file==='string'&&c.file);}
  const chartPath=chart=>String(chart.difficulty).toUpperCase()==='CHALLENGE'?chart.file:'charts/'+chart.file;
  async function response(fetcher,path,signal){const r=await fetcher(path,{cache:'no-store',...(signal?{signal}:{})});if(!r.ok)throw Error(path+' ('+r.status+')');return r;}
  async function catalog(fetcher=root.fetch.bind(root)){
    const data=await (await response(fetcher,'../songs/songlist.json')).json();
    const ids=[...new Set([...(data.folders||[]).flatMap(f=>f.songs||[]),...extraSongs])];
    const loaded=await Promise.allSettled(ids.map(async id=>{const info=await(await response(fetcher,'../songs/'+id+'/info.json')).json();const available=await Promise.all(charts(info).map(async c=>{try{let r=await fetcher('../songs/'+id+'/'+chartPath(c),{method:'HEAD',cache:'no-store'});if(r.status===405)r=await fetcher('../songs/'+id+'/'+chartPath(c),{cache:'no-store'});return r.ok?c:null;}catch{return null;}}));return {id,title:info.title||id,artist:info.artist||'',charts:available.filter(Boolean)};}));
    return {songs:loaded.filter(r=>r.status==='fulfilled').map(r=>r.value).filter(s=>s.charts.length),failed:loaded.filter(r=>r.status==='rejected').length};
  }
  async function load(song,chart,context,{fetcher=root.fetch.bind(root),signal}={}){
    const base='../songs/'+song.id+'/';
    const [text,bytes]=await Promise.all([response(fetcher,base+chartPath(chart),signal).then(r=>r.text()),response(fetcher,base+'music.wav',signal).then(r=>r.arrayBuffer())]);
    const buffer=await context.decodeAudioData(bytes);return {text,buffer};
  }
  const api={catalog,charts,chartPath,load};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartLibrary=api;
})(globalThis);
