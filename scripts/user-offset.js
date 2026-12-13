(function(root){
  const clamp=value=>Number.isFinite(Number(value))?Math.max(-99,Math.min(99,Math.round(Number(value)))):0;
  const mode=settings=>settings?.userOffsetMode==='common'?'common':'individual';
  const get=(settings,song)=>clamp(mode(settings)==='common'?settings.commonUserOffset:settings?.userOffsets?.[song]);
  function settings(){try{return JSON.parse(root.localStorage.getItem('rhythmGame')||'{}');}catch{return {};}}
  function write(song,value){const save=settings(),normalized=clamp(value);if(mode(save)==='common')save.commonUserOffset=normalized;else{save.userOffsets={...save.userOffsets,[song]:normalized};}root.localStorage.setItem('rhythmGame',JSON.stringify(save));return normalized;}
  function setMode(value){const save=settings();save.userOffsetMode=value==='common'?'common':'individual';root.localStorage.setItem('rhythmGame',JSON.stringify(save));}
  function fromQuery(song,params){const save=settings();return mode(save)==='common'?get(save,song):params.has('userOffset')?clamp(params.get('userOffset')):get(save,song);}
  const api={clamp,mode,get,read:song=>get(settings(),song),write,setMode,fromQuery};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.UserOffset=api;
})(globalThis);
