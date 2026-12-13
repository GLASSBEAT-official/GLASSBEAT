(function(root){
  const say=(speaker,text)=>({type:'say',speaker,text});
  const before=[
    say(0,'ここが、さっき音の聞こえた場所かな？'),
    say(1,'そうみたいね。あの台座、何か置いてある。'),
    say(2,'楽譜……かしら。'),
    say(0,'本当だ！　ちょっと見てみようよ。'),
    {type:'effect',name:'approach'},
    say(0,'あれ？　この楽譜、なんだか変わってる。'),
    say(1,'どういうこと？'),
    say(0,'いつも見てる楽譜と、書かれ方が違うんだ。まるで暗号みたい。'),
    say(2,'確かに、ずいぶん古い書体ね。今では使われていないものかもしれないわ。'),
    say(1,'でも、音符の並びは読めそうね。'),
    say(0,'うん。それに、この辺りのメロディー……どこかで聞いたことがあるような。'),
    {type:'effect',name:'awaken'},
    say(0,'わっ！　何！？'),
    say(1,'ブレイカ、離れて！'),
    {type:'inscription',lines:['この譜を求める者よ。','歌をもって、汝の力を示せ。']},
    say(0,'歌で、力を示す……？'),
    say(2,'この楽譜を手に入れるには、試練を越えなければならないみたいね。'),
    say(1,'さっき聞こえた音も、この仕組みが鳴らしていたのかも。'),
    {type:'effect',name:'puzzle-sound'},
    {type:'effect',name:'trial'},
    say(0,'すごい音……！　これが試練なんだね。'),
    say(1,'そうね。どうする、ブレイカ？'),
    say(0,'もちろん、挑戦するよ！　あの楽譜、カノンの歌と関係があるかもしれないし。'),
    say(2,'ええ。ここまで来たんだもの。やってみましょう。'),
    say(0,'ガラスを砕く歌……さあ、いくよ！'),
  ];
  const data={song:'Noesis',before,afterStory:'chapter6_episode7'};
  if(typeof module!=='undefined'&&module.exports)module.exports=data;else root.SanctuaryMidbossData=data;
})(globalThis);
