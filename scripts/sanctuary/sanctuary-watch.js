(function(root){
  const hit=new Audio('sounds/crack3.mp3'),crack=new Audio('sounds/crack2.mp3'),gameover=new Audio('sounds/gameover.mp3'),heart=new Audio('sounds/heart.mp3');
  hit.preload=crack.preload=gameover.preload=heart.preload='auto';heart.loop=true;heart.volume=.65;hit.volume=.35;crack.volume=.65;
  let running=false,frame=null,last=null,elapsed=0,phase='idle',count=0,interval=450,advanceDuration=2800,config=null,ownsBgm=false;
  function randomAdvanceDuration(){return 2200+Math.random()*1200;}
  function play(sound){sound.currentTime=0;sound.play().catch(error=>console.warn('Corridor watch sound:',error));}
  function heartbeat(on){
    if(on){if(!heartbeat.active){heartbeat.active=true;play(heart);}}
    else{heartbeat.active=false;heart.pause();heart.currentTime=0;}
  }
  function light(red){
    heartbeat(red);
    config?.view.classList.toggle('mural-watch-red',red);
    if(red&&!ownsBgm){ownsBgm=true;root.SanctuaryAudio?.suspend();}
    if(!red&&ownsBgm){ownsBgm=false;root.SanctuaryAudio?.resume();}
  }
  function stop(){
    running=false;if(frame!==null)cancelAnimationFrame(frame);frame=null;
    light(false);for(const sound of [hit,crack,gameover]){sound.pause();sound.currentTime=0;}
    last=null;elapsed=0;phase='idle';count=0;config=null;
  }
  function tick(now){
    if(!running)return;
    const delta=last===null?0:Math.min(100,Math.max(0,now-last));last=now;
    if(config.position()<=(config.safeZ??-3000)){stop();return;}
    if(!document.hidden&&!config.blocked()){
      elapsed+=delta;
      if(phase==='advance'&&elapsed>=advanceDuration){
        elapsed-=advanceDuration;
        const progress=Math.max(0,Math.min(1,(80-config.position())/3080));
        interval=450-250*progress;phase='count';count=1;play(hit);
      }else if(phase==='count'&&elapsed>=interval){
        elapsed-=interval;count++;
        if(count===3){
          hit.pause();hit.currentTime=0;play(crack);phase='watch';light(true);
        }else play(hit);
      }else if(phase==='watch'&&elapsed>=1800){
        elapsed-=1800;phase='advance';count=0;advanceDuration=randomAdvanceDuration();light(false);
      }
    }
    frame=requestAnimationFrame(tick);
  }
  root.SanctuaryWatch={
    start(options){stop();config=options;running=true;phase='advance';advanceDuration=randomAdvanceDuration();frame=requestAnimationFrame(tick);},
    reportMovement(from,to){
      if(config&&to<=(config.safeZ??-3000)){stop();return false;}
      if(!running||phase!=='watch'||elapsed<200||Math.abs(to-from)<.001)return false;
      phase='caught';if(frame!==null)cancelAnimationFrame(frame);frame=null;running=false;
      hit.pause();crack.pause();play(gameover);
      config.onCaught?.();return true;
    },
    heartbeat,stop,get phase(){return phase;},get count(){return count;},get interval(){return interval;},get monitoring(){return phase==='watch';}
  };
})(globalThis);
