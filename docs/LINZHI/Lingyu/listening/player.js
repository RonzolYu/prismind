'use strict';
// A playlist item is a whole passage or conversation. Clip order within it is immutable.
(function(root){
  function indexCatalog(languages){
    return languages.flatMap(lang=>lang.units.flatMap(unit=>unit.lessons.flatMap(lesson=>
      ['dialogue','passage'].filter(k=>lesson[k]?.length).map(kind=>{
        let duration=0;
        const lines=lesson[kind].map(line=>{
          const start=duration;
          duration+=line.duration;
          return {...line,start};
        });
        return {
          id:[lang.code,lesson.id,kind].join('-'),code:lang.code,language:lang.name,
          unit:unit.id,unitTitle:unit.title,lesson:lesson.id,title:lesson.title,
          kind,label:kind==='dialogue'?'对话':'课文',duration,lines
        };
      })
    )));
  }
  function randomSeed(){
    return Math.floor(Math.random()*4294967296)>>>0;
  }
  function makeQueue(all,config){
    const groups=Object.keys(config.units).map(lang=>all.filter(t=>
      t.code===lang && (!config.lesson||t.lesson===config.lesson) && config.units[lang].includes(t.unit) &&
      (config.kind==='both'||t.kind===config.kind))).filter(group=>group.length);
    if(config.order==='mix'){
      const out=[];
      for(let i=0;groups.some(g=>i<g.length);i++)for(const g of groups)if(g[i])out.push(g[i]);
      return out;
    }
    const out=groups.flat();
    if(config.order==='shuffle'){
      let seed=config.seed>>>0;
      // A reproducible Fisher-Yates permutation keeps a saved queue in the same order.
      for(let i=out.length-1;i>0;i--){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const j=Math.floor((seed/4294967296)*(i+1));
        [out[i],out[j]]=[out[j],out[i]];
      }
      // Switching to shuffle mid-track keeps that track first, so "play once" still
      // reaches every selection without interrupting the current sentence.
      if(config.first){
        const i=out.findIndex(t=>t.id===config.first);
        if(i>0)[out[0],out[i]]=[out[i],out[0]];
      }
    }
    return out;
  }
  class Player{
    constructor(audio,notify,notice){
      Object.assign(this,{audio,notify,notice,queue:[],index:0,line:0,offset:0,active:false,
        loaded:false,ended:false,failed:0,token:0,rate:1,loop:'all',stopAfter:false,deadline:0,alarm:null});
      audio.preload='auto';
      audio.addEventListener('ended',()=>{
        if(!this.active || !audio.ended)return;
        this.failed=0;
        this.advance();
      });
      audio.addEventListener('timeupdate',()=>{
        if(!this.loaded||!this.entry||audio.readyState<1)return;
        if(this.expired())return;
        this.offset=Math.min(this.clip.duration,audio.currentTime||0);
        this.notify('progress');
      });
      audio.addEventListener('error',()=>{
        if(this.loaded && audio.error && this.active)this.broken(this.token);
      });
      audio.addEventListener('pause',()=>{
        // OS pause, unplugged headphones or a second media player taking over.
        if(this.active && this.loaded && audio.paused && !audio.ended && !audio.error && !audio.seeking){
          this.pause();
        }
      });
      audio.addEventListener('playing',()=>{
        if(!this.active)audio.pause();
        else this.notify('state');
      });
      if('mediaSession' in navigator){
        const handlers={
          play:()=>this.play(),pause:()=>this.pause(),stop:()=>this.pause(),
          previoustrack:()=>this.step(-1),nexttrack:()=>this.step(1),
          seekto:e=>this.seek(e.seekTime),seekbackward:e=>this.seek(this.position-(e.seekOffset||5)),
          seekforward:e=>this.seek(this.position+(e.seekOffset||5))
        };
        for(const [action,handler] of Object.entries(handlers)){
          try{navigator.mediaSession.setActionHandler(action,handler);}catch{}
        }
      }
    }
    get entry(){return this.queue[this.index];}
    get clip(){return this.entry?.lines[this.line];}
    get position(){return (this.clip?.start||0)+this.offset;}
    setRate(rate){
      this.rate=rate;
      this.audio.defaultPlaybackRate=rate;this.audio.playbackRate=rate;
      this.notify('state');
    }
    setTimer(value){
      clearTimeout(this.alarm);
      this.stopAfter=value==='end';
      this.deadline=Number(value)>0?Date.now()+Number(value)*60000:0;
      if(this.deadline)this.alarm=setTimeout(()=>this.expired(),Math.max(0,this.deadline-Date.now())+25);
      this.notify('timer');
    }
    expired(){
      if(!this.deadline || Date.now()<this.deadline)return false;
      this.setTimer(0);this.pause();this.notice('定时已到，播放已暂停。');
      return true;
    }
    setQueue(queue,{id,line=0,offset=0,play=false}={}){
      if(!queue.length)return;
      this.queue=queue;
      this.failed=0;
      const i=queue.findIndex(t=>t.id===id);
      this.jump(Math.max(0,i),i<0?0:line,i<0?0:offset,play);
      this.notify('queue');
    }
    step(delta){this.jump((this.index+delta+this.queue.length)%this.queue.length,0,0,this.active);}
    jump(i,line=0,offset=0,play=this.active){
      if(!this.queue[i])return;
      this.token++;
      this.loaded=false;
      this.active=false;
      this.audio.pause();
      this.index=i;
      this.line=Number.isInteger(line)&&this.entry.lines[line]?line:0;
      this.offset=Number.isFinite(offset)?Math.min(Math.max(0,offset),Math.max(0,this.clip.duration-.01)):0;
      this.ended=false;
      this.notify('track');
      if(play)this.play();
    }
    seek(seconds){
      const t=Math.min(Math.max(seconds,0),Math.max(this.entry.duration-.02,0));
      let i=0;
      while(i+1<this.entry.lines.length&&this.entry.lines[i+1].start<=t)i++;
      this.jump(this.index,i,t-this.entry.lines[i].start);
    }
    play(){
      if(!this.entry||this.expired())return;
      if(this.ended){this.jump(0,0,0,true);return;}
      const token=++this.token,a=this.audio;
      this.active=true;
      if(!this.loaded){
        const src=this.clip.src;
        this.loaded=true;
        a.src=src.startsWith('/')?src:'../'+src;
        a.defaultPlaybackRate=this.rate;
        if(this.offset>0)a.currentTime=this.offset;
      }
      a.playbackRate=this.rate;
      this.notify('state');
      a.play().catch(error=>{
        if(token!==this.token || !this.active)return;
        if(error.name==='NotSupportedError'||a.error){this.broken(token);return;}
        this.pause();
        this.notice('浏览器中断了播放，点击播放键继续。');
      });
    }
    pause(){
      this.active=false;this.token++;this.audio.pause();
      if(this.loaded&&!this.ended&&this.audio.readyState>=1&&!this.audio.seeking){
        this.offset=Math.min(this.clip.duration,this.audio.currentTime||0);
      }
      this.notify('state');
    }
    advance(){
      if(this.expired())return;
      if(this.line+1<this.entry.lines.length){
        this.jump(this.index,this.line+1,0,true);return;
      }
      if(this.stopAfter){
        this.setTimer(0);
        this.jump((this.index+1)%this.queue.length,0,0,false);
        this.notice('本段已听完，已按定时设置停止。');return;
      }
      if(this.loop==='one'){this.jump(this.index,0,0,true);return;}
      if(this.index+1<this.queue.length){this.jump(this.index+1,0,0,true);return;}
      if(this.loop==='all'){this.jump(0,0,0,true);return;}
      this.ended=true;this.offset=this.clip.duration;
      this.pause();this.setTimer(0);this.notice('列表已听完，点击播放可从头开始。');
    }
    broken(token){
      if(this.token!==token || !this.active)return;
      this.token++;this.loaded=false;
      if(++this.failed>=3){
        this.pause();this.failed=0;
        this.notice('连续三句无法播放。请检查网络连接，再点播放重试。');
      }else{
        this.notice('一句录音无法播放，已自动跳过。');
        this.advance();
      }
    }
  }
  root.LingyuPlayer={Player,indexCatalog,randomSeed,makeQueue};
})(typeof window==='undefined'?globalThis:window);
