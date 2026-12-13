(function(root){
  const hallLines=[
    {speaker:0,text:'ここまでは、昨日と変わってないみたいだね。'},
    {speaker:1,text:'そうね。まずは昨日、装置を見つけた場所まで行ってみようか。'},
    {speaker:2,text:'きっとまだ調べていない場所もあるはずよ。'},
    {speaker:1,text:'ただ、教団の人がいるかもしれないし、昨日は動いていなかった装置が作動しているかもしれない。'},
    {speaker:1,text:'一度通った道だからって、油断しないようにね。'},
    {speaker:0,text:'うん！　今度こそ、何か手がかりを見つけよう！'}
  ];
  const pedestalBefore=[
    {speaker:0,text:'あっ、ここだ。最初に歌が聞こえてきたところだよね。'},
    {speaker:1,text:'そうね。台座も昨日のままみたい。'},
    {speaker:0,text:'今日は音が聞こえないね。'},
    {speaker:2,text:'昨日とは何か条件が違うのかしら。'},
    {speaker:0,text:'ちょっと台座の方に行って――'}
  ];
  const pedestalAfter=[
    {speaker:0,text:'うわっ！？'},
    {speaker:2,text:'二人とも、動かないで！'},
    {speaker:0,text:'い、今、矢が飛んできたよね！？'},
    {speaker:1,text:'壁を見て。あそこに小さな穴がある。'},
    {speaker:2,text:'どうやら、警備用の仕掛けが作動しているようね。'},
    {speaker:0,text:'昨日は何も飛んでこなかったのに……。'},
    {speaker:1,text:'やっぱり、昨日と同じようには進めなさそうね。'},
    {speaker:2,text:'他にも仕掛けがあるかもしれないわ。よく確認して進みましょう。'},
    {speaker:0,text:'う、うん。今度はちゃんと気をつけるよ。'}
  ];
  const rightRoomLines=[
    {speaker:0,text:'ここであの楽譜を手に入れたんだよね。'},
    {speaker:0,text:'あれ？　ねえ、この光、なんか変じゃない？'},
    {speaker:1,text:'本当だ。昨日は綺麗に流れてたのに。'},
    {speaker:2,text:'音もよく聞いてみて。'},
    {speaker:0,text:'あっ、同じ音がずっと鳴り続けてる……。'},
    {speaker:2,text:'途中で壊れたオルゴールのようね。'},
    {speaker:1,text:'砕く歌で無理やり仕掛けを突破したせいかもね。'},
    {speaker:0,text:'そっか……。こっちでも、はじまりの歌を歌うべきだったのかな？'},
    {speaker:1,text:'そうかもしれないね。仕掛けを壊さずに突破する方法があったのかも。'},
    {speaker:2,text:'……壊さなくても、先へ進めたということね。でも、仕方ないところもあったと思うわ。'},
    {speaker:1,text:'不思議な現象ね。覚えておいた方がよさそう。'}
  ];
  let token=0,ownsDialogue=false,pedestalSeen=false,rightRoomSeen=false;
  function stop(){token++;root.SanctuaryBeyond?.setTrapBusy(false);if(ownsDialogue){ownsDialogue=false;root.SanctuaryRoomDialogue.close();}}
  root.SanctuaryRevisit={
    stop,
    async pedestal(){
      if(root.SanctuaryBetrayalEnding?.complete)return;
      if(pedestalSeen)return;
      stop();const current=token;root.SanctuaryBeyond.setTrapBusy(true);
      const speak=async line=>{
        if(current!==token)return false;
        ownsDialogue=true;const done=await root.SanctuaryRoomDialogue.say(line.speaker,['「'+line.text+'」']);
        if(current!==token)return false;ownsDialogue=false;return done;
      };
      for(const line of pedestalBefore.slice(0,-1))if(!await speak(line))return;
      const aiming=root.SanctuaryBeyond.aimArrowHole();
      if(!await speak(pedestalBefore.at(-1)))return;
      if(!await aiming||current!==token)return;
      if(current!==token)return;
      const flight=root.SanctuaryBeyond.fireArrow();
      if(!await flight||current!==token)return;
      for(const line of pedestalAfter)if(!await speak(line))return;
      if(!await root.SanctuaryBeyond.advanceAfterTrap()||current!==token)return;
      pedestalSeen=true;root.SanctuaryBeyond.setTrapBusy(false);
    },
    async rightRoom(){
      if(root.SanctuaryBetrayalEnding?.complete)return;
      try{root.localStorage?.setItem('glassbeatSanctuaryNoesisRevisitedV1','visited');}catch(error){console.warn(error);}
      if(rightRoomSeen)return;
      stop();const current=token;
      for(const line of rightRoomLines){
        if(current!==token)return;
        ownsDialogue=true;
        const done=await root.SanctuaryRoomDialogue.say(line.speaker,['「'+line.text+'」']);
        if(current!==token)return;ownsDialogue=false;if(!done)return;
      }
      rightRoomSeen=true;
    },
    async hall(){
      if(root.SanctuaryBetrayalEnding?.complete)return;
      stop();const current=token;
      for(const line of hallLines){
        if(current!==token)return;
        ownsDialogue=true;
        const done=await root.SanctuaryRoomDialogue.say(line.speaker,['「'+line.text+'」']);
        if(current!==token)return;
        ownsDialogue=false;if(!done)return;
      }
    }
  };
})(globalThis);
