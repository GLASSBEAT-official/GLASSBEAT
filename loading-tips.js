(() => {
  const loadingTips = [
    "選曲画面右上の設定から、キー配置と速度を変更できます。",
    "曲ごとの判定タイミングは、選曲画面のオフセットで調整できます。",
    "fastが多いなら、オフセットを-に調整しましょう。",
    "lateが多いなら、オフセットを+に調整しましょう。",
    "楽曲レベルとスコアの高い上位25譜面がレートに反映されます。",
    "ストーリーを進めると、新しい楽曲やパートナーが解禁されます。",
    "難しい譜面では、まずノーツ速度を調整して見やすくしてみましょう。",
    "ポーズ画面から楽曲のリトライや選曲画面への移動ができます。",
    "パートナーレベルが何のためにあるのか？……いい加減活かします。",
    "選曲画面右側の章選択ボタンで、楽曲フォルダを切り替えます。",
    "音ゲーがうまくなるコツ？たくさんプレイすることに決まってる！",
    "目が疲れてきたら、パソコンを閉じて休憩しましょう。",
    "ちなみにケイティ先生は開発者の恩師らしいです。",
    "レートが200を超えると、プレイヤー名の左にバッジが付与されます。",
    "レートをタップすると、スコアボードと称号一覧を閲覧できます。",
    "マップをプレイして、楽曲開放に必要なシャードを手に入れましょう。",
    "紫色の隠し称号を探してみましょう。",
    "ハイスコアの決め手は、とにかくミスを出さないことだ！",
    "ハードウェアの仕様上、一部端末では無反応が発生することがあります。",
    "黄色いPERFECTは、通常のPERFECTより1点高く加算されます。",
    "現実のガラスは、くれぐれも割らないようにしてくださいね。",
    "このTIPSを見たあなたは、今日は楽しく過ごせるでしょう！",
    "ごく一部の楽曲は、難易度選択ボタンを長押しすると何かが起こるらしい。",
    "各楽曲のiボタンから、譜面定数とノーツ数を閲覧できます。",
    "オフセットは、個別と共通の保存値を切り替えられます。",
    "これは低確率で見られるTIPSのひとつです！（本当に？）",
    "オフセットは、イヤホンを装着してプレイすることを想定して設定されています。",
    "ごきげんよう！楽しんでくれているかな？",
    "ロード長くてごめんね～",
    "上達してきたら、ノーツの速度を上げてみましょう。",
    "弾幕を全部避け切るなんて、そんな超人的なことができるのか？",
    "全てのノーツを完璧に叩いてULTIMATE PERFECTを獲得！",
  ];

  const tipText = document.getElementById("assetLoadingTipText");
  if (!tipText || loadingTips.length === 0) return;

  let currentIndex=Math.floor(Math.random()*loadingTips.length);
  tipText.textContent=loadingTips[currentIndex];
  tipText.style.transition='opacity 300ms ease';tipText.style.opacity='1';
  const screen=document.getElementById('assetLoadingScreen');
  let swapTimer=null;
  const finished=()=>tipText.isConnected===false||screen?.isConnected===false||screen?.classList.contains('loaded');
  function stop(){clearInterval(cycleTimer);if(swapTimer!==null)clearTimeout(swapTimer);}
  const cycleTimer=setInterval(()=>{
    if(finished()){stop();return;}
    tipText.style.opacity='0';
    swapTimer=setTimeout(()=>{
      swapTimer=null;if(finished()){stop();return;}
      if(loadingTips.length>1)currentIndex=(currentIndex+1+Math.floor(Math.random()*(loadingTips.length-1)))%loadingTips.length;
      tipText.textContent=loadingTips[currentIndex];tipText.style.opacity='1';
    },300);
  },5000);
  window.addEventListener('pagehide',stop,{once:true});
})();
