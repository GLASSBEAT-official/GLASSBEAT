(function(root){
  const $=id=>document.getElementById(id),dialog=$('chartDetailsDialog'),rows=$('chartDetailsRows');
  const counts=new Map();let requestId=0;
  function countNotes(text){
    let count=0;
    for(const raw of text.split(/\r?\n/)){
      const line=raw.trim();if(!line||line.startsWith('#')||line.startsWith('@'))continue;
      const parts=line.split(',').map(value=>value.trim());
      if(parts[0]==='♪'||parts[0]==='♬'){count++;continue;}
      if(!/^\d+$/.test(parts[0])||parts.length<3)continue;
      if(parts.includes('dual')){
        const lanes=line.match(/\[([^\]]+)\]/)?.[1].split('|').map(Number)||[];
        if(lanes.some(lane=>Number.isInteger(lane)&&lane>=0&&lane<5))count++;
      }else if(parts.includes('long'))count++;
      else count+=parts[2].split('+').filter(lane=>/^\d$/.test(lane)&&Number(lane)<5).length;
    }
    return count;
  }
  function loadCount(songId,file){
    const path=`songs/${songId}/charts/${file}`;
    if(!counts.has(path))counts.set(path,fetch(path).then(async response=>{
      if(!response.ok||response.headers.get('content-type')?.includes('text/html'))throw Error('Chart unavailable');
      return countNotes(await response.text());
    }).catch(()=>{counts.delete(path);return '？';}));
    return counts.get(path);
  }
  async function open(){
    const song=getVisibleSongs()[selectedSongIndex];if(!song)return;
    const current=++requestId;
    const songLocked=isRandomMapSelection()||isSongLocked(song.id);
    $('chartDetailsSong').textContent=songLocked?'？':song.info.title;
    rows.replaceChildren();
    const pending=[];
    song.info.charts.forEach((chart,index)=>{
      if(typeof isEclipseDifficultyHidden==='function'&&isEclipseDifficultyHidden(song.id,index))return;
      if(['challenge','scrapped'].includes(String(chart.difficulty).toLowerCase()))return;
      const sharedLocked=root.Boss6Trial?.chartLocked(song.id,chart,index,getSaveData(),song.info)===true;
      const locked=sharedLocked||songLocked||isBoss3SequenceDifficultyLocked(song.id,index)||isBoss4DifficultyLocked(song.id,index)||!isMapDifficultyAllowed(song.id,chart.difficulty);
      const row=document.createElement('tr');
      const cells=Array.from({length:3},()=>document.createElement('td'));
      cells[0].textContent=locked?'？':root.Boss6Trial.difficultyName(chart,getSaveData());
      if(cells[0].textContent==='???')cells[0].style.fontFamily='Orbitron, sans-serif';
      cells[1].textContent=locked||!Number.isFinite(Number(chart.level))?'？':Number(chart.level).toFixed(1);
      cells[2].textContent=locked?'？':'…';
      row.append(...cells);rows.appendChild(row);
      if(!locked&&chart.file)pending.push(loadCount(song.id,chart.file).then(count=>{
        if(current===requestId&&dialog.open)cells[2].textContent=String(count);
      }));
    });
    dialog.showModal();
    await Promise.all(pending);
  }
  $('chartDetailsButton').addEventListener('click',open);
  $('chartDetailsClose').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{requestId++;});
  dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
  root.SelectChartDetails={countNotes,open};
})(globalThis);
