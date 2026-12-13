(function(root){
  'use strict';
  const key='glassbeatSanctuaryGuardianV1',returnKey='glassbeatSanctuaryGuardianReturnV1';
  function read(){try{const value=JSON.parse(root.localStorage?.getItem(key)||'null')||{};return{defeated:value.defeated===true,intro:value.intro===true,victorySeen:value.victorySeen===true,archiveRead:value.archiveRead===true};}catch{return{defeated:false,intro:false,victorySeen:false,archiveRead:false};}}
  function save(state){root.localStorage?.setItem(key,JSON.stringify(state));}
  function pending(){root.sessionStorage?.setItem(returnKey,JSON.stringify({song:'song57',completed:false,at:Date.now()}));}
  function complete({song,room,sanctuary,life}){if(!sanctuary||song!=='song57'||room!=='guardian'||!(life>0))return false;const state=read();state.defeated=true;save(state);root.sessionStorage?.setItem(returnKey,JSON.stringify({song:'song57',completed:true,at:Date.now()}));return true;}
  function consumeReturn(){try{const marker=JSON.parse(root.sessionStorage?.getItem(returnKey)||'null');root.sessionStorage?.removeItem(returnKey);return !!marker&&marker.song==='song57'&&Number.isFinite(marker.at)&&Date.now()-marker.at>=0&&Date.now()-marker.at<21600000;}catch{return false;}}
  async function chartURL(){
    const response=await root.fetch('songs/song57/info.json');if(!response.ok)throw new Error('song57 metadata could not load');const info=await response.json(),charts=info.charts||[];
    const requested=(root.localStorage?.getItem('glassbeatSanctuaryDifficultyV1')||'basic').toLowerCase(),difficulty=requested==='fracture'?'expert':requested;
    let index=charts.findIndex(chart=>String(chart.difficulty).toLowerCase()===difficulty);if(index<0)index=charts.findIndex(chart=>String(chart.difficulty).toLowerCase()==='basic');if(index<0)throw new Error('song57 chart is unavailable');
    let offset=0;try{offset=globalThis.UserOffset?globalThis.UserOffset.read('song57'):Number(JSON.parse(localStorage.getItem('rhythmGame')||'{}').userOffsets?.song57)||0;}catch{}
    const url='game.html?song=song57&difficulty='+index+'&mode=sanctuary&room=guardian&userOffset='+offset;root.ChartAccess?.issue(url);return url;
  }
  root.SanctuaryGuardianFlow={key,read,save,pending,complete,consumeReturn,chartURL};
})(globalThis);
