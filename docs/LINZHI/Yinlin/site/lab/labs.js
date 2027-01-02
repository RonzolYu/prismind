/* 声源加共振峰的合成样本。全部在浏览器里当场算出，不含录音。 */
(()=>{
  'use strict';
  const rate=48000,TAU=2*Math.PI;
  const V={a:[700,1220,2600],i:[300,2300,3000],u:[320,850,2300],e:[500,1750,2500]};
  // 二阶谐振器，中心频率逐点给出，滑动时不会有跳变。
  function resonate(x,at,width){
    const y=new Float32Array(x.length);let y1=0,y2=0;
    const r=Math.exp(-Math.PI*width/rate);
    for(let i=0;i<x.length;i++){
      const b=2*r*Math.cos(TAU*at(i/x.length)/rate),v=(1-b+r*r)*x[i]+b*y1-r*r*y2;
      y[i]=v;y2=y1;y1=v;
    }
    return y;
  }
  function level(x,peak){
    const m=x.reduce((s,v)=>Math.max(s,Math.abs(v)),1e-9);
    return x.map(v=>v*peak/m);
  }
  function edges(x,ms){
    const n=Math.min(Math.round(ms*rate/1000),x.length>>1),y=x.slice();
    for(let i=0;i<n;i++){const g=.5-.5*Math.cos(Math.PI*i/n);y[i]*=g;y[y.length-1-i]*=g}
    return y;
  }
  function vowel(from,to,ms,f0=120){
    const n=Math.round(ms*rate/1000);let x=new Float32Array(n),phase=0;
    for(let i=0;i<n;i++){
      phase+=(f0*(1+.08*Math.sin(Math.PI*i/n)))/rate;
      if(phase>=1){phase-=1;x[i]=1}
    }
    for(let k=0;k<3;k++)x=resonate(x,t=>V[from][k]+(V[to][k]-V[from][k])*Math.min(1,Math.max(0,(t-.25)/.5)),[80,100,140][k]);
    return edges(level(x,.55),18);
  }
  function hiss(ms){
    // 固定种子，同一个样本每次都相同。
    let seed=20270103;const n=Math.round(ms*rate/1000);
    let x=Float32Array.from({length:n},()=>{seed=seed*16807%2147483647;return seed/1073741823.5-1});
    x=resonate(x,()=>6200,1800);
    return edges(level(x,.2),22);
  }
  const quiet=ms=>new Float32Array(Math.round(ms*rate/1000));
  const join=(...parts)=>{
    const y=new Float32Array(parts.reduce((n,p)=>n+p.length,0));let at=0;
    for(const p of parts){y.set(p,at);at+=p.length}
    return y;
  };
  const make={
    a:()=>vowel('a','a',600),i:()=>vowel('i','i',600),u:()=>vowel('u','u',600),
    ai:()=>vowel('a','i',700),sa:()=>join(hiss(190),vowel('a','a',420)),
    longSentence:()=>join(quiet(60),hiss(150),vowel('a','a',260),quiet(70),vowel('i','i',240,132),quiet(50),hiss(120),vowel('u','e',330,112),quiet(80))
  };
  window.FORMANT_SAMPLES=[['a','元音 a'],['i','元音 i'],['u','元音 u'],['ai','从 a 滑到 i'],['sa','擦音接元音 a'],['longSentence','一串音节，中间有停顿']].map(([id,text])=>({id,text}));
  window.formantSample=item=>({pcm:make[item.id](),rate});
})();

;
/* 声谱 · 数字声音实验。所有时间边界使用半开区间 [start,end)，单位为样本。 */
(() => {
'use strict';
const TAU = Math.PI * 2;
const clamp = (n,lo,hi) => Math.max(lo, Math.min(hi,n));
const scale = (x,a) => x.map(y=>y*a);
const db = v => 20*Math.log10(Math.abs(v));
const lengthMs = (n,rate) => 1000*n/rate;
const samples = (ms,rate) => Math.round(ms*rate/1000);
const format = (x,precision=1) => Number.isFinite(x) ? String(Number(x.toFixed(precision))) : '—';
function measure(x) {
  let power=0,peak=0;
  for(const v of x){ power+=v*v; peak=Math.max(Math.abs(v),peak); }
  return {rms:Math.sqrt(power/Math.max(x.length,1)),peak};
}
function tone(f,rate=48000,amplitude=.45,phase=0,n=rate) {
  const wave=new Float32Array(n);
  const step=TAU*f/rate;
  for(let i=0;i<n;i++) wave[i]=amplitude*Math.sin(step*i+phase);
  return wave;
}
function sum(a,b){ return a.map((v,i)=>v+b[i]); }
function normalize(x,target=.25){
  const {rms,peak}=measure(x);
  if(!peak)return x.slice();
  return scale(x,Math.min(target/rms,.95/peak));
}
function match(a,b) {
  const x=measure(a),y=measure(b);
  if(!x.rms || !y.rms)return [a,b];
  const level=Math.min(.21,.95*x.rms/x.peak,.95*y.rms/y.peak);
  return [scale(a,level/x.rms),scale(b,level/y.rms)];
}
/* In-place radix-2 FFT, unscaled forward transform. */
function fft(re,im){
  const n=re.length;
  for(let i=1,j=0;i<n;i++){
    let k=n>>1;
    for(;j&k;k>>=1)j^=k;
    j^=k;
    if(i<j){
      const t=re[i];re[i]=re[j];re[j]=t;
      const u=im[i];im[i]=im[j];im[j]=u;
    }
  }
  for(let m=2;m<=n;m*=2){
    const ar=Math.cos(TAU/m), ai=-Math.sin(TAU/m);
    for(let i=0;i<n;i+=m){
      let wr=1,wi=0;
      for(let j=i;j<i+m/2;j++){
        const k=j+m/2,r=wr*re[k]-wi*im[k],s=wr*im[k]+wi*re[k];
        re[k]=re[j]-r; im[k]=im[j]-s;
        re[j]+=r; im[j]+=s;
        const z=wr*ar-wi*ai;wi=wr*ai+wi*ar;wr=z;
      }
    }
  }
}
/* Periodic Hann window. One-sided sinusoidal amplitudes, not PSD. */
function spectrum(x,rate,start,n,pad=1){
  const N=2**Math.ceil(Math.log2(Math.max(16,n*pad)));
  const re=new Float64Array(N),im=new Float64Array(N);
  for(let i=0;i<n;i++)re[i]=(x[start+i]||0)*(.5-.5*Math.cos(TAU*i/n));
  fft(re,im);
  const mag=new Float32Array(N/2+1);
  for(let k=0;k<mag.length;k++){
    mag[k]=Math.hypot(re[k],im[k])*(k===0 || k===N/2 ? 2 : 4)/n;
  }
  return {mag,df:rate/N};
}
function peaks({mag,df},limit,cutoff=.04){
  const list=[];
  for(let i=1;i<mag.length-1 && i*df<=limit;i++){
    if(mag[i]>mag[i-1] && mag[i]>=mag[i+1] && mag[i]>1e-7){
      const a=mag[i-1],b=mag[i],c=mag[i+1];
      const offset=.5*(a-c)/(a+c-2*b);
      list.push({freq:(i+offset)*df,amp:b});
    }
  }
  list.sort((a,b)=>b.amp-a.amp);
  return list.filter(p=>p.amp>=list[0].amp*cutoff);
}
/* WAV slices preserve the selected sample rate and are never loudness-normalized. */
function wav(x,rate){
  const raw=new ArrayBuffer(44+x.length*2),v=new DataView(raw);
  const str=(p,s)=>{for(let i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i));};
  const u32=(p,s)=>v.setUint32(p,s,true),u16=(p,s)=>v.setUint16(p,s,true);
  str(0,'RIFF');u32(4,raw.byteLength-8);str(8,'WAVEfmt ');u32(16,16);
  u16(20,1);u16(22,1);u32(24,rate);u32(28,2*rate);u16(32,2);u16(34,16);
  str(36,'data');u32(40,x.length*2);
  for(let i=0;i<x.length;i++)v.setInt16(44+2*i,clamp(Math.round(x[i]*32768),-32768,32767),true);
  return raw;
}
/* Canvas plots carry text equivalents in the live measurement strip. */
const inset={l:47,r:14,t:14,b:26};
function graph(canvas,ymax,ymin,xmax,xUnit,decimals=1){
  const {l,r,t,b}=inset;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const dpr=Math.min(devicePixelRatio || 1,2);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  const c=canvas.getContext('2d');
  c.scale(dpr,dpr);
  const W=w-l-r,H=h-t-b;
  const X=x=>l+W*x/xmax,Y=y=>t+H*(ymax-y)/(ymax-ymin);
  const ticks=w<330?3:w<440?4:5;
  c.font='11px system-ui, sans-serif';
  c.strokeStyle='#dae7e0';c.fillStyle='#536c65';
  c.beginPath();
  for(let i=0;i<=4;i++){
    const val=ymin+(ymax-ymin)*i/4,y=Y(val);
    c.textAlign='right';
    c.fillText(format(val,decimals),l-6,y+4);
    c.moveTo(l,y);c.lineTo(w-r,y);
  }
  for(let i=0;i<=ticks;i++){
    const val=xmax*i/ticks,x=X(val);
    c.textAlign=i===ticks?'right':'center';
    c.fillText(format(val,xmax>100?0:1)+(i===ticks?' '+xUnit:''),x,h-6);
    c.moveTo(x,t);c.lineTo(x,h-b);
  }
  c.stroke();
  c.beginPath();c.rect(l,t,W,H);c.clip();
  return {c,X,Y,W,H,l,r,t,b};
}
function drawWave(canvas,pcm,rate,maxAmplitude,from,to,showPoints=false){
  const n=pcm.length;
  const {c,X,Y,W,H,t}=graph(canvas,maxAmplitude,-maxAmplitude,lengthMs(n,rate),'ms',2);
  const at=i=>X(lengthMs(i,rate));
  c.fillStyle='#25866813'; c.fillRect(at(from),t,at(to)-at(from),H);
  c.strokeStyle='#08735d'; c.beginPath();
  if(n<=W*3){
    for(let i=0;i<n;i++) c.lineTo(at(i),Y(pcm[i]));
  }else{
    for(let i=0;i<W;i++){
      const start=Math.floor(i*n/W),end=Math.floor((i+1)*n/W);
      let lo=Infinity,hi=-Infinity;
      for(let k=start;k<end;k++){lo=Math.min(lo,pcm[k]);hi=Math.max(hi,pcm[k]);}
      c.lineTo(at(start),Y(lo));c.lineTo(at(start),Y(hi));
    }
  }
  c.lineWidth=1.35;c.stroke();
  if(showPoints && n<W/5){
    c.fillStyle='#08735d';
    for(let i=0;i<n;i++){c.beginPath();c.arc(at(i),Y(pcm[i]),2.5,0,TAU);c.fill();}
  }
  if(from!==0 || to!==n){
    c.fillStyle='#c1723c';
    for(const k of [from,to])c.fillRect(at(k)-1,t,2,H);
  }
}
function drawSpectrum(canvas,spec,fmax){
  const {mag,df}=spec;
  const {c,X,Y}=graph(canvas,0,-80,fmax,'Hz');
  c.strokeStyle='#08735d';c.lineWidth=1.6;c.beginPath();
  for(let i=0;i<mag.length&&i*df<fmax+df;i++)c.lineTo(X(i*df),Y(Math.max(-80,db(mag[i]))));
  c.stroke();
  c.fillStyle='#c1723c';
  for(const {freq,amp} of peaks(spec,fmax).slice(0,4)){
    c.beginPath();c.arc(X(freq),Y(Math.max(-80,db(amp))),3.5,0,TAU);c.fill();
  }
}
function heatmap(pcm,rate,fmax,windowSize){
  const cap=240,rows=140;
  const cols=Math.max(2,Math.min(cap,Math.ceil(1000*pcm.length/rate)));
  const bitmap=document.createElement('canvas');
  bitmap.width=cols;bitmap.height=rows;
  const ctx=bitmap.getContext('2d');
  const im=ctx.createImageData(cols,rows);
  const palette=[[22,49,52],[33,95,94],[62,162,134],[236,201,112],[255,251,216]];
  for(let x=0;x<cols;x++){
    const center=Math.floor((x+.5)*pcm.length/cols);
    const {df,mag}=spectrum(pcm,rate,center-Math.floor(windowSize/2),windowSize);
    for(let y=0;y<rows;y++){
      let amp=0;
      const bin=(rows-1-y)*fmax/rows/df;
      for(let k=Math.round(bin);k<=Math.round(bin+fmax/rows/df);k++)amp=Math.max(amp,mag[k]||0);
      const v=clamp((db(amp)+80)/20,0,3.999),i=Math.floor(v);
      const ix=4*(cols*y+x);
      for(let j=0;j<3;j++)im.data[ix+j]=palette[i][j]+(v-i)*(palette[i+1][j]-palette[i][j]);
      im.data[ix+3]=255;
    }
  }
  ctx.putImageData(im,0,0);
  return bitmap;
}
function drawHeat(canvas,bitmap,rate,n,fmax){
  const {c,W,H,l,t}=graph(canvas,fmax,0,lengthMs(n,rate),'ms');
  c.drawImage(bitmap,l,t,W,H);
}
function download(blob,name){
  const link=document.createElement('a');
  link.download=name;
  link.href=URL.createObjectURL(blob);
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
function exportBoth(base,out,rate,name,caption,labels){
  const width=1280,height=656;
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const c=canvas.getContext('2d');
  c.fillStyle='#fff';c.fillRect(0,0,width,height);
  const gain=108/Math.max(measure(base).peak,measure(out).peak,.001);
  c.font='18px system-ui';
  c.fillStyle='#203e38';c.fillText('声谱 Phonata    '+caption,28,32,width-60);
  [base,out].forEach((buf,i)=>{
    const y=185+i*294;
    c.fillStyle='#203e38';c.fillText(labels[i]+'     RMS '+format(measure(buf).rms,5),28,y-116);
    c.strokeStyle='#d8e1dd';c.beginPath();
    for(let j=0;j<=5;j++){
      const x=40+j*240;
      c.moveTo(x,y-108);c.lineTo(x,y+108);
      c.fillText(format(lengthMs(buf.length*j/5,rate),2),x-12,y+138);
    }
    c.moveTo(40,y);c.lineTo(1240,y);c.stroke();
    c.strokeStyle=i?'#b85f2f':'#08735d';c.beginPath();
    for(let k=0;k<buf.length;k++)c.lineTo(40+1200*k/buf.length,y-buf[k]*gain);
    c.stroke();
  });
  c.fillText('横轴为选段内时间 (ms)    ·    两图沿用相同振幅标尺    ·    '+rate+' Hz',28,645);
  canvas.toBlob(blob=>{if(blob)download(blob,name+'.png');});
}
function makePlayer(api){
  let ac,node,frame,version=0,closed=false;
  const stop=()=>{
    version++;
    if(node){node.onended=null;node.stop();node.disconnect();node=null;}
    cancelAnimationFrame(frame);
  };
  async function play(pcm,rate,loop,progress,end,monitorGain=1){
    api.stop();
    stop();
    const guard=version;
    ac ||= new AudioContext();
    if(ac.state==='suspended')await ac.resume();
    if(closed||version!==guard)return;
    const buf=ac.createBuffer(1,pcm.length,rate);
    buf.copyToChannel(pcm,0);
    const source=ac.createBufferSource(),gain=ac.createGain();
    const begin=ac.currentTime+.02, span=buf.duration;
    // 试听独立衰减，起止处仅监听通路做极短渐变，分析与导出仍用输入数组。
    const level=.25*monitorGain,ramp=Math.min(.003,span/5);
    gain.gain.setValueAtTime(0,begin);
    gain.gain.linearRampToValueAtTime(level,begin+ramp);
    if(!loop){
      gain.gain.setValueAtTime(level,begin+span-ramp);
      gain.gain.linearRampToValueAtTime(0,begin+span);
    }
    source.buffer=buf;
    source.loop=loop;
    source.connect(gain);gain.connect(ac.destination);
    source.onended=()=>{
      if(guard!==version)return;
      node=null;cancelAnimationFrame(frame);source.disconnect();gain.disconnect();
      end();
    };
    const tick=()=>{
      const p=Math.max(0,(ac.currentTime-begin)/span);
      progress(loop?p%1:Math.min(1,p));
      frame=requestAnimationFrame(tick);
    };
    node=source;
    source.start(begin);
    tick();
  }
  return {play,stop,dispose(){closed=true;stop();if(ac)ac.close().catch(()=>{});}};
}
async function readSignal(fileOrData){
  const rate=48000;
  let raw;
  {
    if(!fileOrData || fileOrData.size>16*1024*1024)throw Error('请选用 16 MB 以内的音频。');
    raw=await fileOrData.arrayBuffer();
  }
  const ac=new OfflineAudioContext(1,rate,rate);
  const buf=await ac.decodeAudioData(raw);
  if(buf.duration>30 || buf.duration<.01)throw Error('请选择 10 ms 至 30 秒之间的短音频。');
  return {pcm:buf.getChannelData(0).slice(),rate};
}
function fade(x,n){
  const N=Math.min(n,Math.floor(x.length/2));
  const y=x.slice();
  for(let i=0;i<N;i++){
    const gain=.5-.5*Math.cos(Math.PI*i/N);
    y[i]*=gain;y[y.length-1-i]*=gain;
  }
  return y;
}
function butterworth(x,rate,cut,high){
  const w=TAU*cut/rate,c=Math.cos(w),a=Math.sin(w)/Math.SQRT2;
  const b0=(1+(high?c:-c))/2,b1=high?-2*b0:2*b0;
  const y=new Float32Array(x.length);
  for(let i=0;i<x.length;i++){
    y[i]=(b0*(x[i]+(x[i-2]||0))+b1*(x[i-1]||0)+2*c*(y[i-1]||0)-(1-a)*(y[i-2]||0))/(1+a);
  }
  return y;
}
function residualNoiseGate(x,rate){
  // Conservative envelope gate. Quiet frames retain 25% level. This is not spectral subtraction.
  const alpha=Math.exp(-1/(.006*rate));
  let power=0;
  return x.map(v=>{
    power=alpha*power+(1-alpha)*v*v;
    return v*clamp(Math.sqrt(power)/.012,.25,1);
  });
}
const button=(cmd,label,extra='')=>`<button class="btn" type="button" data-ac="${cmd}" ${extra}>${label}</button>`;
function select(param,label,items,value){
  return `<label>${label}<select data-setting="${param}">${items.map(([key,name])=>
    `<option value="${key}" ${String(key)===String(value)?'selected':''}>${name}</option>`).join('')}</select></label>`;
}
function stats(items){
  return items.map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('');
}
/* A single sample array feeds playback, measurements, both transforms and exports.
   x is the reference. y is optional. A transform can work on the selected slice. */
function bench(host,api,player,mem,save,config){
  const {x,y,rate,labels,caption}=config;
  const e=api.esc;
  const step=x.length>rate*.2?1:.1;
  let start=clamp(Math.round(Number(mem.start)||0),0,x.length-8);
  let end=clamp(Math.round(Number(mem.end)||x.length),start+8,x.length);
  const paired=!!(config.transform || y);
  let view=paired?1:0;
  let active,spec,bitmap,fmax,frSize,pair,bright,audition=false;
  let heat=mem.heat===true || (mem.heat===undefined && config.heat);
  const $=s=>host.querySelector(s);
  const cmd=name=>$('[data-ac="'+name+'"]');
  host.innerHTML=`
    <div class="ac-stats"></div>
    <div class="ac-row">
      ${paired?button('base','听'+e(labels[0])):''}
      ${button('play','听'+e(labels[view]))}
      ${button('stop','停止')}
      <label><input type="checkbox" data-loop>循环选段</label>
      ${config.full?button('full','听完整 1 秒'):''}
      ${config.blind?button('blind','盲听对比'):''}
      ${config.diff?button('diff','听差值'):''}
    </div>
    <div class="ac-status" role="status"></div>
    <div class="ac-blind" hidden></div>
    <div class="ac-trace">
      <div class="ac-plots">
        <div data-meta></div>
        <div class="ac-plot"><canvas data-drag aria-label="振幅随时间变化的波形图" role="img"></canvas><i hidden></i></div>
        <div class="ac-row">
          <label>起点 <input data-a type="number" min="0" step="${step}" aria-label="起点，毫秒"></label>
          <label>终点 <input data-b type="number" min="0" step="${step}" aria-label="终点，毫秒"></label>
          <span class="ac-sub">ms</span>${button('reset','全选')}
        </div>
        <div class="ac-sub" data-region></div>
      </div>
      <div data-description></div>
      <div class="ac-row">
        ${button('spec','频谱')+button('heat','声谱图')}
        <span data-window>${select('window','窗长',[8,16,25,40,64].map(v=>[v,v+' ms']),mem.window||25)}</span>
      </div>
      <div class="ac-plot"><canvas data-spectrum role="img" aria-label="选段的频谱"></canvas><i hidden></i></div>
      <div class="ac-sub" data-scale></div>
      <div data-peak></div>
      <details class="ac-export">
        <summary>保存图表</summary>
        <div class="ac-row">
          ${paired?button('png','双轨波形 PNG'):''}
          ${button('chart','当前频域图 PNG')}
        </div>
      </details>
    </div>`;
  const wave=$('[data-drag]'),chart=$('[data-spectrum]'),head=wave.nextElementSibling;
  const ab=$('.ac-blind'),status=$('.ac-status');
  const time=i=>format(lengthMs(i,rate),3);
  const bounds=()=>`${time(start)}–${time(end)} ms`;
  const selected=()=>[x.subarray(start,end),config.transform?config.transform(x.subarray(start,end)):(y||x).subarray(start,end)];
  function heads(percent){
    if(percent===null){head.hidden=true;chart.nextElementSibling.hidden=true;return;}
    head.hidden=false;
    head.style.setProperty('--head',(100*(start+(end-start)*percent)/x.length)+'%');
    if(heat){
      chart.nextElementSibling.hidden=false;
      chart.nextElementSibling.style.setProperty('--head',(percent*100)+'%');
    }
  }
  function stop(){
    player.stop();
    heads(null);
    status.textContent='';
  }
  function listen(buf,label,blind=false,volume=1,whole=false){
    stop();
    const loop=!whole&&!blind&&$('[data-loop]').checked;
    status.textContent='正在播放 '+label+(loop?' · 循环中':'');
    const done=()=>{heads(null);status.textContent='已播放 '+label;};
    const show=p=>{
      if(!blind)heads(whole && config.full?(p*buf.length/x.length)%1:p);
    };
    player.play(buf,rate,loop,show,done,volume).then(()=>{
      if(!head.hidden||blind)status.textContent='正在播放 '+label+(loop?' · 循环中':'');
    }).catch(()=>{stop();status.textContent='浏览器未能播放。请关闭占用声音的程序后重试。';});
  }
  function draw(){
    if(!active || !wave.clientWidth)return;
    const full=view?(y || x):x;
    const line=view&&config.transform?x.slice():full;
    if(view&&config.transform)line.set(active,start);
    drawWave(wave,line,rate,bright,start,end,!!config.points);
    if(heat){
      bitmap ||= heatmap(active,rate,fmax,frSize);
      drawHeat(chart,bitmap,rate,active.length,fmax);
    }else drawSpectrum(chart,spec,fmax);
  }
  function update(){
    pair=selected();
    active=pair[view];
    const amp=Math.max(measure(x).peak,measure(y||x).peak,measure(active).peak);
    bright=amp>.5?Math.max(1,amp):Math.max(.05,Math.ceil(amp*10)/10);
    const bins=Math.min(active.length,Math.round(.25*rate));
    const frameOffset=Math.floor((active.length-bins)/2);
    spec=spectrum(active,rate,frameOffset,bins,bins<=.08*rate?4:1);
    fmax=Math.min(rate/2,config.maxHz||5000);
    frSize=samples(Number($('[data-setting=window]').value),rate);
    bitmap=null;
    const top=peaks(spec,fmax).slice(0,4);
    const line=top.map(p=>format(p.freq,1)).join('、');
    const metrics=config.metrics?.(pair,start,end,view)||[];
    const level=measure(active);
    $('.ac-stats').innerHTML=stats([...metrics,['采样率',format(rate/1000,2)+' kHz'],['选段时长',format(lengthMs(end-start,rate),2)+' ms']]);
    $('[data-meta]').textContent=`${labels[view]} · 振幅 / 时间`;
    $('[data-region]').textContent=`拖动波形或输入起止时间。所选 ${end-start} 点，RMS ${format(level.rms,5)}，峰值 ${format(level.peak,5)}。`;
    $('[data-a]').value=time(start);
    $('[data-b]').value=time(end);
    $('[data-a]').max=time(end-8);
    $('[data-b]').min=time(start+8);
    $('[data-b]').max=time(x.length);
    $('[data-window]').hidden=!heat;
    cmd('heat').setAttribute('aria-pressed',String(!!heat));
    cmd('spec').setAttribute('aria-pressed',String(!heat));
    if(paired){
      cmd('base').setAttribute('aria-pressed',String(view===0));
      cmd('play').setAttribute('aria-pressed',String(view===1));
    }else cmd('play').setAttribute('aria-pressed','true');
    const detail=config.description?.(pair,start,end,view);
    $('[data-description]').innerHTML=detail||'';
    const range=heat?
      `纵轴为频率 (Hz)，横轴为选段内时间 (ms)。由深至浅表示 −80 至 0 dBFS，Hann 窗 ${frSize} 点，边界补零。`:
      `纵轴为幅度 (dBFS)，横轴为频率 (Hz)。选段${bins<active.length?'中央':''} ${time(bins)} ms，Hann 窗。频格间隔 ${format(spec.df,2)} Hz。`;
    $('[data-scale]').textContent=range;
    $('[data-peak]').textContent=heat?'':line?'显著谱峰约 '+line+' Hz':'当前频带无显著谱峰';
    chart.setAttribute('aria-label',heat?'选段内的声谱图，纵轴为频率，横轴为时间':line?'频谱峰约 '+line+' Hz':'无显著谱峰');
    wave.setAttribute('aria-label',labels[view]+' 波形，选择 '+bounds()+'。可用下方起点和终点调整');
    draw();
  }
  function choose(a,b){
    stop();
    start=clamp(a,0,x.length-8);
    end=clamp(b,start+8,x.length);
    save({start,end});
    update();
  }
  let anchor=null;
  const pos=ev=>clamp(Math.round((ev.clientX-wave.getBoundingClientRect().left-inset.l)*x.length/(wave.clientWidth-inset.l-inset.r)),0,x.length);
  wave.addEventListener('pointerdown',ev=>{
    if(!ev.isPrimary)return;
    stop();anchor=pos(ev);
    wave.setPointerCapture(ev.pointerId);
  });
  wave.addEventListener('pointermove',ev=>{
    if(anchor===null||!ev.isPrimary)return;
    const p=pos(ev);
    drawWave(wave,view&&y?y:x,rate,bright,Math.min(anchor,p),Math.max(anchor,p),config.points);
  });
  wave.addEventListener('pointercancel',()=>{anchor=null;draw();});
  wave.addEventListener('pointerup',ev=>{
    if(anchor===null||!ev.isPrimary)return;
    const p=pos(ev),a=anchor;
    anchor=null;
    if(Math.abs(p-a)>=8)choose(Math.min(a,p),Math.max(a,p));else draw();
  });
  $('[data-a]').onchange=ev=>choose(Math.min(end-8,samples(+ev.target.value,rate)),end);
  $('[data-b]').onchange=ev=>choose(start,samples(+ev.target.value,rate));
  cmd('reset').onclick=()=>choose(0,x.length);
  $('[data-setting=window]').onchange=ev=>{stop();save({window:+ev.target.value});update();};
  for(const item of ['spec','heat'])cmd(item).onclick=()=>{stop();heat=item==='heat';save({heat});update();};
  for(const item of ['play','base']){
    if(!cmd(item))continue;
    cmd(item).onclick=()=>{
      view=paired&&item==='play'?1:0;
      update();listen(pair[view],labels[view],false,config.gain?.(view)||1);
    };
  }
  if(cmd('full'))cmd('full').onclick=()=>{
    choose(0,x.length);
    listen(config.full[view],labels[view],false,config.gain?.(view)||1,true);
  };
  if(cmd('diff'))cmd('diff').onclick=()=>listen(pair[0].map((v,i)=>v-pair[1][i]),'差值');
  cmd('stop').onclick=stop;
  $('[data-loop]').onchange=stop;
  if(config.blind)cmd('blind').onclick=()=>{
    stop();
    if(audition){closeBlind('已退出盲听');return;}
    audition=true;
    ab.hidden=false;
    $('.ac-trace').hidden=true;
    for(const node of [cmd('base'),cmd('play'),cmd('full'),cmd('diff'),$('[data-loop]')])if(node)node.disabled=true;
    cmd('blind').textContent='退出盲听';
    const order=Math.random()>.5?[0,1]:[1,0],answer=Math.random()>.5?0:1;
    const buffers=config.full&&start===0&&end===x.length?match(...config.full):match(...pair);
    ab.innerHTML=`<strong>哪一个与 X 相同？</strong>
      <div class="ac-sub">随机排序，先按选段均方根匹配。可反复播放 A、B、X，点选判断。</div>
      <div class="ac-row">${['A','B','X'].map(k=>button('ab'+k,'听 '+k)).join('')}</div>
      <div class="ac-row">${button('guessA','X 是 A')+button('guessB','X 是 B')}</div>`;
    ['A','B','X'].forEach((k,i)=>{
      const j=order[i===2?answer:i];
      cmd('ab'+k).onclick=()=>{
        listen(buffers[j],k,true,config.gain?.(j)||1);
      };
      if(i<2)cmd('guess'+k).onclick=()=>{
        const out=`${i===answer?'判断一致':'再比较一次'}。X 与 ${answer?'B':'A'} 相同。A 为${labels[order[0]]}，B 为${labels[order[1]]}。${config.hint||''}`;
        save({lastTest:caption+' · '+bounds()+' · 选择 '+k+' · '+out});
        closeBlind(out);
      };
    });
  };
  function closeBlind(msg){
    stop();audition=false;
    ab.hidden=true;ab.textContent='';
    $('.ac-trace').hidden=false;
    cmd('blind').textContent='盲听对比';
    for(const node of [cmd('base'),cmd('play'),cmd('full'),cmd('diff'),$('[data-loop]')])if(node)node.disabled=false;
    status.textContent=msg;
    draw();
  }
  const basename=()=>config.id+'_'+start+'-'+end;
  if(paired){
    cmd('png').onclick=()=>exportBoth(pair[0],pair[1],rate,basename(),caption+'    '+bounds(),labels);
  }
  cmd('chart').onclick=()=>chart.toBlob(blob=>{if(blob)download(blob,basename()+(heat?'_spectrogram.png':'_spectrum.png'));});
  update();
  const observer=new ResizeObserver(()=>draw());
  observer.observe(wave);
  return {stop,dispose(){observer.disconnect();stop();}};
}
// Local maxima of the smoothed short-time spectrum, not measured vocal-tract poles.
function estimateBands(x,rate,center,ms){
  const n=samples(ms,rate);
  if(center<n/2 || center+n/2>x.length)return '时窗超出区间';
  const frame=x.slice(center-Math.floor(n/2),center+Math.ceil(n/2));
  if(measure(frame).rms<.002)return '能量较低，缺测';
  for(let i=frame.length-1;i>0;i--)frame[i]-=.97*frame[i-1];
  const {mag,df}=spectrum(frame,rate,0,n,2);
  const env=new Float32Array(Math.ceil(3900/df));
  const spread=Math.ceil(270/df);
  for(let i=0;i<env.length;i++){
    for(let j=Math.max(0,i-spread);j<=i+spread;j++){
      env[i]+=mag[j]*Math.exp(-.5*((j-i)*df/105)**2);
    }
  }
  const best=peaks({mag:env,df},3500,.12).filter(p=>p.freq>=180).sort((a,b)=>a.freq-b.freq);
  return ['F1','F2'].map((name,k)=>name+' 候选 '+(best[k]?Math.round(best[k].freq)+' Hz':'缺测')).join('，');
}
function padded(x,n){
  const wave=new Float32Array(n);wave.set(x.subarray(0,n));return wave;
}
function roomPair(x,rate){
  let seed=7919;
  const n=x.length+samples(260,rate);
  const direct=padded(x,n),echo=new Float32Array(n);
  for(const [dt,g] of [[16,.19],[37,.1],[58,-.085],[85,.055],[114,.043],[149,.032],[186,.024],[226,.015]]){
    const k=samples(dt,rate);
    for(let i=0;i<x.length;i++)echo[i+k]+=x[i]*g;
  }
  for(let i=0;i<n;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    echo[i]+=.004*(seed/2147483648-1);
  }
  return [sum(direct,echo),sum(scale(direct,.5),echo)];
}
function shapeSource(f,center,rate){
  const x=new Float32Array(rate);
  for(let k=1;k*f<4500;k++){
    const freq=f*k;
    const bump=(position,width)=>Math.exp(-.5*((freq-position)/width)**2);
    const gain=(.2+1.15*bump(600,110)+1.6*bump(center,155))/Math.sqrt(k);
    const omega=TAU*freq/rate;
    for(let i=0;i<x.length;i++)x[i]+=gain*Math.sin(omega*i);
  }
  return normalize(x,.19);
}
const chooseNum=(list,unit='')=>list.map(x=>[x,x+unit]);
const modes={
  E01:[['freq','纯音频率',chooseNum([440,880],' Hz')]],
  E02:[['factor','相对振幅',chooseNum([.5,.25,1],' 倍')]],
  E03:[['phase','相位差',chooseNum([0,90,180],'°')]],
  E04:[['second','第二谐波',true],['third','第三谐波',false],['fourth','第四谐波',false],['trim','对照版监听修正',chooseNum([0,-1,-2,-3,-4,1,2,3,4],' dB')]],
  E05:[['length','管长',chooseNum([34,17,51,68],' cm')],['pipe','管端',[[0,'两端开放'],[1,'一端封闭']]]],
  E06:[['back','背景',[[0,'关闭'],[1,'邻近频带'],[2,'远离频带']]],['target','加入目标',true]],
  E07:[['f0','激励频率',chooseNum([150,100,200,300],' Hz')],['center','第二峰中心',chooseNum([1800,1200,1500,2400,2800],' Hz')]],
  E10:[['method','处理方式',[[0,'量化 · 3 位'],[1,'量化 · 6 位'],[2,'量化 · 12 位'],[3,'削波 · 3 倍增益'],[4,'削波 · 4 倍增益']]],['error','只看误差',false]],
  E11:[['length','观测时长',chooseNum([64,16,128],' ms')]],
  E13:[['high','滤波方向',[[0,'低通'],[1,'高通']]],['cut','截止频率',chooseNum([1200,300,600,2400,3600,5000],' Hz')]],
  E14:[['equal','匹配试听电平',true]],
  E15:[['fade','淡入与淡出',chooseNum([5,0,3,10],' ms')],['gate','弱段噪声门',false]]
};
modes.G03=modes.E13;
const rmsLevel=x=>format(measure(x).rms,5);
const peakLevel=x=>format(measure(x).peak,4);
const short=msg=>`<p class="ac-sub">${msg}</p>`;
function synthesizer(id,p){
  const r=id==='E09'?8000:48000;
  let a,b,ms=25,meta={rate:r,id,maxHz:2400,caption:id+' · 数字合成'};
  switch(id){
  case 'E01':{
    a=tone(p.freq);
    meta.labels=[p.freq+' Hz 选段'];
    meta.metrics=([v])=>[['频率',p.freq+' Hz'],['选段周期数',format(v.length*p.freq/r,3)]];
    meta.description=([v])=>{
      let count=0;
      for(let i=1;i<v.length-1;i++)if(v[i]>0&&v[i]>v[i-1]&&v[i]>v[i+1])count++;
      return `选段中可数到 ${count} 个正峰。`+short('整段从零点上行开始，25 ms 正好覆盖整数个周期。任意截短后，正峰数可能与完整周期数不同。');
    };
    break;
  }
  case 'E02':{
    a=tone(440);b=scale(a,p.factor);
    meta.labels=['原音','缩放版'];
    meta.metrics=([x,y])=>[['均方比',format((measure(y).rms/measure(x).rms)**2,4)],['相对电平',format(db(measure(y).rms/measure(x).rms),2)+' dB']];
    meta.description=([x,y])=>`原音 RMS ${rmsLevel(x)}　缩放版 RMS ${rmsLevel(y)}`;
    break;
  }
  case 'E03':{
    a=tone(440,r,.4);b=sum(a,tone(440,r,.4,p.phase*Math.PI/180));
    meta.labels=['单路','两路之和'];
    meta.metrics=([x,y])=>[['单路峰值',peakLevel(x)],['合成峰值',peakLevel(y)]];
    meta.description=()=>short(p.phase===180?'反相相消时请保持原音量。两路相加只剩浮点计算残差。':'两路的频率与幅度相同，仅第二路的初相可以改变。');
    break;
  }
  case 'E04':{
    a=tone(220);b=a.slice();ms=100;
    const harmonics=[p.second,p.third,p.fourth];
    harmonics.forEach((on,k)=>{if(on)b=sum(b,tone(220*(k+2),r,.45/(k+2)));});
    [a,b]=match(a,b);
    meta.labels=['基波','对照音'];meta.blind=harmonics.some(Boolean);
    meta.gain=view=>view?10**(p.trim/20):1;
    meta.metrics=([x,y])=>[['基波 RMS',rmsLevel(x)],['对照 RMS',rmsLevel(y)]];
    meta.hint='先看高次谱线，检查音量是否给出了提示。';
    meta.description=()=>short(meta.blind?'先把监听响度调到接近再盲听。监听修正只影响播放。未划选时盲听用一秒完整音。':'目前两条信号相同。开启一条高次谐波即可盲听。');
    break;
  }
  case 'E05':{
    const f=343/((p.pipe?4:2)*p.length/100);
    const list=(p.pipe?[1,3,5]:[1,2,3]).map(k=>k*f);
    a=sum(sum(tone(list[0],r,.38),tone(list[1],r,.25)),tone(list[2],r,.17));
    ms=100;meta.maxHz=Math.ceil(list[2]/500)*500+300;
    meta.labels=['模态合成音'];meta.metrics=()=>[['最低阶',format(f)+' Hz'],['管长',p.length+' cm']];
    meta.description=()=>`模型前三峰　${list.map(k=>format(k)).join('、')} Hz`+short('下方频谱由合成波形计算，可与上面的理论值逐一比对。');
    break;
  }
  case 'E06':{
    a=new Float32Array(r);
    if(p.back)for(const d of [-90,-60,-40,40,60,90])a=sum(a,tone((p.back===1?1000:2300)+d,r,.052));
    b=p.target?sum(a,tone(1000,r,.014)):a.slice();
    ms=100;meta.maxHz=3000;
    meta.labels=['背景','当前组合'];meta.diff=true;
    meta.metrics=([x,y])=>[['目标',p.target?'已加入':'已关闭'],['差值 RMS',rmsLevel(y.map((v,i)=>v-x[i]))]];
    meta.description=()=>short('建议先听一秒完整音。即使目标不易听清也请保持低音量。近频背景为 910–1 090 Hz，远频背景为 2 210–2 390 Hz。');
    break;
  }
  case 'E07':{
    a=shapeSource(150,1800,r);b=shapeSource(p.f0,p.center,r);
    ms=80;meta.maxHz=4000;
    meta.labels=['初始模型','当前模型'];
    meta.metrics=()=>[['谱线间距',p.f0+' Hz'],['第二峰设定',p.center+' Hz']];
    meta.description=()=>short('参考模型为 150 Hz 激励和 1 800 Hz 第二峰。两组均在 600 Hz 设第一峰。谱峰强弱还受谐波衰减影响。');
    break;
  }
  case 'E09':{
    a=tone(1000,r,.5,Math.PI/2);b=tone(7000,r,.5,Math.PI/2);
    ms=2;meta.maxHz=4000;meta.points=true;
    meta.labels=['1 kHz 采样后','7 kHz 采样后'];
    const delta=measure(b.map((v,i)=>v-a[i])).peak;
    meta.metrics=()=>[['1 秒最大样值差',delta.toExponential(1)],['奈奎斯特频率','4 kHz']];
    meta.description=()=>`<div class="ac-table"><table><thead><tr><th>样本 n</th>${Array.from({length:8},(_,i)=>'<th>'+i+'</th>').join('')}</tr></thead><tbody>${[a,b].map((v,k)=>'<tr><th>'+(k?7:1)+' kHz</th>'+Array.from(v.slice(0,8),u=>'<td>'+format(u,4)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`+short('上表取固定的前 8 点。两条按钮回放的是采样后的序列。');
    break;
  }
  case 'E10':{
    a=tone(440,r,.5);
    const bits=[3,6,12][p.method],gain=p.method===3?3:4;
    const input=bits?a:scale(a,gain),delta=bits?2**(1-bits):0;
    const output=input.map(v=>bits?clamp(Math.round(v/delta)*delta,-1,1-delta):clamp(v,-1,1));
    const error=output.map((v,i)=>v-input[i]);
    b=p.error?error:output;
    ms=10;meta.maxHz=8000;
    meta.labels=['原音',p.error?'误差':'处理版'];
    meta.metrics=()=>[[bits?'步长':'输入增益',bits?format(delta,7):gain+' 倍'],['误差 RMS',rmsLevel(error)]];
    meta.description=()=>short(bits?'量化取最邻近码阶，误差为量化结果减原音。':'输出先放大再限幅。误差为输出减去放大后、限幅前的信号。');
    break;
  }
  case 'E11':{
    a=sum(tone(500,r,.3),tone(560,r,.3));ms=p.length;
    meta.maxHz=1100;meta.labels=['双音选段'];
    meta.metrics=([v])=>[['两频间距','60 Hz'],['选段 1/T',format(r/v.length,2)+' Hz']];
    meta.description=()=>short('输入为等幅的 500 Hz 和 560 Hz。先全选当前窗，观察两条谱线是否分开，再试更长的观测时间。');
    break;
  }
  default:throw Error('实验编号无效。');
  }
  const n=samples(ms,r);
  return {...meta,x:a.slice(0,n),y:b?.slice(0,n),full:[a,b||a]};
}
function spoken(id,p,pcm,rate,source,far){
  const item={id,x:pcm,rate,labels:['原音'],caption:id+' · '+source,maxHz:6000};
  if(id==='E08'){
    item.heat=true;
    item.description=([seg],start,end)=>{
      const c=Math.floor(seg.length/2);
      return `<strong>选段中心 ${format(lengthMs(start+c,rate))} ms</strong>
        <div>20 ms 窗　${estimateBands(seg,rate,c,20)}</div>
        <div>40 ms 窗　${estimateBands(seg,rate,c,40)}</div>`+
        short('请在至少 40 ms 的选段里比较两窗。算法预加重后对幅度谱作高斯平滑，依频率选前两个显著宽峰。过渡、无声或高基频处可能误检，听不清时保留缺项。');
    };
  }else if(id==='E12'){
    item.heat=true;
    item.description=()=>short('先锁定一段语音，再把下方窗长从 8 ms 切到 64 ms，观察相同区域的边界与谐波。');
  }else if(id==='E13'||id==='G03'){
    item.heat=true;
    item.caption+=' · 二阶 '+(p.high?'高通':'低通')+' '+p.cut+' Hz';
    item.y=butterworth(pcm,rate,p.cut,p.high);
    item.labels=['原音',(p.high?'高通':'低通')+'版'];
    item.blind=true;
    item.hint=p.high?'复听失去低频后的元音。':'复听高频衰减后的擦音。';
    item.metrics=([x,y])=>[['原音 RMS',rmsLevel(x)],['处理版 RMS',rmsLevel(y)]];
    item.description=()=>short('二阶 Butterworth '+(p.high?'高通':'低通')+'，截止频率 '+p.cut+' Hz。分析保留处理电平，盲听使用选段的 RMS 匹配副本。');
  }else if(id==='E14'){
    const n=Math.max(pcm.length,far?.length||0);
    const [a,b]=far?[padded(pcm,n),padded(far,n)]:roomPair(pcm,rate);
    [item.x,item.y]=p.equal?match(a,b):[a,b];
    item.labels=far?['近讲文件','远讲文件']:['近讲模拟','远讲模拟'];
    item.caption+=' · '+(p.equal?'已匹配':'未匹配');
    item.metrics=()=>[['匹配前 RMS · 近',rmsLevel(a)],['匹配前 RMS · 远',rmsLevel(b)]];
    item.description=()=>`当前全段 RMS　近 ${rmsLevel(item.x)}　远 ${rmsLevel(item.y)}`+
      short(far?'两份自备文件都从文件起点起算，短的一份在末尾补零。请自行复核同句、对齐与实际距离。':
        '现场近讲实录　缺　／　现场远讲实录　缺。当前为同句合成音的两个模型。加相同的八条延时反射和背景噪声，远讲版直达声减半。')+
      short('匹配后的版本用于试听和分析，取消勾选可恢复匹配前的分析样本。');
  }else if(id==='E15'){
    item.transform=x=>fade(p.gate?residualNoiseGate(x,rate):x,samples(p.fade,rate));
    item.labels=['原选段','剪辑版'];
    item.caption+=' · 淡变 '+p.fade+' ms · 噪声门'+(p.gate?'开':'关');
    item.diff=true;
    item.metrics=([x,y])=>[['原选段 RMS',rmsLevel(x)],['剪辑版 RMS',rmsLevel(y)]];
    item.description=([x])=>short('仅处理选段，两端各淡变 '+format(lengthMs(Math.min(Math.floor(x.length/2),samples(p.fade,rate)),rate),2)+' ms。'+
      (p.gate?'弱段按 6 ms 平滑电平降至最低四分之一振幅，强音段保留。':'当前噪声门关闭。')+
      '“听差值”只播放原音减去处理版的差。');
  }
  return item;
}
const clipCache=new Map();
async function builtin(item){
  if(!clipCache.has(item.id))clipCache.set(item.id,Promise.resolve(window.formantSample(item)));
  return clipCache.get(item.id);
}
function mountExperiment(host,id,api,player){
  const key='ac.'+id,esc=api.esc;
  const saved=api.get(key,{});
  const p=saved && typeof saved==='object' && !Array.isArray(saved)?{...saved}:{};
  const files=[null,null];
  const isSpeech=['E08','E12','E13','E14','E15','G03'].includes(id);
  const choices=api.audio.filter((a,k)=>k<12||['koSentence','jaSentence'].includes(a.id));
  const defaults={E08:'a',E12:'ai',E13:'sa',E14:'longSentence',E15:'longSentence'};
  if(!choices.some(a=>a.id===p.clip))p.clip=defaults[id];
  let session,guard=0,localMemory={};
  const $=s=>host.querySelector(s);
  const save=v=>{
    if(files[0]||files[1]){
      Object.assign(localMemory,v);
      // Imported files never enter storage. Remember only non-identifying settings.
      v=Object.fromEntries(Object.entries(v).filter(([k])=>!['start','end','lastTest'].includes(k)));
    }
    Object.assign(p,v);
    api.set(key,p);
    if(v.lastTest&&$('[data-test]'))$('[data-test]').textContent='上次盲听 · '+v.lastTest;
  };
  const settings=(modes[id]||[]).map(([k,label,list])=>{
    if(typeof list==='boolean'){
      if(typeof p[k]!=='boolean')p[k]=list;
      return `<label><input type="checkbox" data-setting="${k}" ${p[k]?'checked':''}>${label}</label>`;
    }
    p[k]=list.find(([n])=>p[k]===n)?.[0]??list[0][0];
    if(id==='E01')return list.map(([v,name])=>button('hz'+v,name,`aria-pressed="${p.freq===v}"`)).join('');
    return select(k,label,list,p[k]);
  }).join('');
  const label=a=>a.text;
  const pick=choices.filter(a=>id!=='E14'||a.id.endsWith('Sentence'));
  if(isSpeech&&!pick.some(a=>a.id===p.clip))p.clip=defaults[id];
  const upload=(n,name)=>`<label>${name}<input type="file" data-input="${n}" accept="audio/*"></label>`;
  host.innerHTML=`
    ${isSpeech?`<div class="ac-row">${select('clip','合成样本',pick.map(a=>[a.id,esc(label(a))]),p.clip)}</div>
      <details><summary>在本机载入${id==='E14'?'近讲与远讲两份文件':'自己的音频'}</summary>
        <div class="ac-sub">选用 10 ms 到 30 秒、16 MB 以内的短音频。取第一声道，在本机转为 48 kHz 分析。音频本身不会保存或上传，离开后需重新选择。</div>
        <div class="ac-row">${id==='E14'?upload(0,'近讲')+upload(1,'远讲'):upload(0,'本地文件')}${button('preset','恢复合成样本')}</div>
      </details>`:''}
    <div data-knobs class="ac-row">${settings}</div>
    <div class="ac-sub" data-citation></div>
    <div data-host></div>
    <div class="ac-sub" data-test>${p.lastTest?'上次盲听 · '+esc(p.lastTest):''}</div>`;
  const zone=$('[data-host]'),source=$('[data-citation]');
  const stop=()=>{session?.stop();api.stop();player.stop();};
  const clear=()=>{guard++;session?.dispose();session=null;api.stop();player.stop();};
  async function draw(){
    clear();
    const ticket=guard;
    let config;
    try{
      if(!isSpeech){
        config=synthesizer(id,p);
        source.textContent='数字合成 · 图示前 '+format(lengthMs(config.x.length,config.rate))+' ms。选段可循环，也可听一秒完整信号。';
      }else{
        const clip=pick.find(a=>a.id===p.clip)||pick[0];
        source.textContent='';
        zone.textContent='正在本机解码…';
        if(id==='E14'&&(!!files[0]!==!!files[1])){
          zone.textContent='请选择同一句的近讲和远讲两份音频，再开始对照。';return;
        }
        const current=files[0]||await builtin(clip);
        if(ticket!==guard)return;
        source.textContent=files[0]?'自备音频 · 录音条件与来源由你核实。':'数字合成 · '+label(clip)+' · 由声源和共振峰算出，不是录音。';
        config=spoken(id,p,current.pcm,current.rate,files[0]?'自备音频':label(clip),files[1]?.pcm);
      }
      session=bench(zone,api,player,files[0]?localMemory:p,save,config);
    }catch(err){
      if(ticket===guard)zone.textContent='实验加载失败。'+(err.message||'请检查音频格式。');
    }
  }
  function restore(v={}){
    files.fill(null);localMemory={};
    for(const el of host.querySelectorAll('[data-input]'))el.value='';
    save({...v,start:0,end:0});
    draw();
  }
  for(const input of host.querySelectorAll('[data-input]')){
    input.onchange=async()=>{
      const file=input.files[0];if(!file)return;
      const index=+input.dataset.input;
      clear();
      const ticket=guard;
      zone.textContent='正在本机解码…';
      source.textContent='';
      files[index]=null;
      try{
        const audio=await readSignal(file);
        if(ticket!==guard)return;
        files[index]=audio;localMemory={};draw();
      }catch(err){
        if(ticket===guard){
          input.value='';
          zone.textContent='未能读入该音频，请重新选择或恢复合成样本。'+(err.message||'');
        }
      }
    };
  }
  if(isSpeech)$('[data-ac=preset]').onclick=()=>restore();
  if(id==='E01'){
    for(const freq of [440,880])$('[data-ac=hz'+freq+']').onclick=()=>{
      save({freq,start:0,end:0});
      for(const k of [440,880])$('[data-ac=hz'+k+']').setAttribute('aria-pressed',String(k===freq));
      draw();
    };
  }
  for(const knob of host.querySelectorAll('[data-setting]'))knob.onchange=()=>{
    const name=knob.dataset.setting;
    if(name==='clip'){restore({clip:knob.value});return;}
    const value=knob.type==='checkbox'?knob.checked:Number(knob.value);
    save({[name]:value,...(id==='E11'?{start:0,end:0}:{})});
    draw();
  };
  draw();
  return {stop,dispose:clear};
}
window.mountAcoustic=function mountAcoustic(el,id,api){
  const player=makePlayer(api);
  const lessons=(api.lessons||[]).filter(l=>/^E\d\d$/.test(l.id));
  let current=id==='lab'?'E01':id;
  const menu=lessons.length?lessons.map(l=>[l.id,l.id+'　'+api.esc(l.title)]):
    Array.from({length:16},(_,i)=>{const v='E'+String(i+1).padStart(2,'0');return [v,v];});
  el.innerHTML=`<section class="panel ac-lab">
      <div class="ac-tools">
        ${id==='lab'?select('lab','选择实验',menu,current)+button('go','进入本课'):`<h2>${id==='G03'?'声音实验与导出':'声音实验'}</h2>`}
        <span class="ac-sub">先调低设备音量。所有分析在本机完成。</span>
      </div>
      <div data-lab-host></div>
    </section>`;
  const host=el.querySelector('[data-lab-host]');
  let mounted=mountExperiment(host,current,api,player);
  const stop=()=>{mounted.stop();};
  const key=ev=>{if(ev.key==='Escape')stop();};
  document.addEventListener('keydown',key);
  window.yinAcousticStop=stop;
  if(id==='lab'){
    el.querySelector('[data-setting=lab]').onchange=ev=>{
      mounted.dispose();current=ev.target.value;
      mounted=mountExperiment(host,current,api,player);
    };
    el.querySelector('[data-ac=go]').onclick=()=>api.go(current);
  }
  return ()=>{
    mounted.dispose();
    player.dispose();
    document.removeEventListener('keydown',key);
    if(window.yinAcousticStop===stop)delete window.yinAcousticStop;
  };
};
})();

;
(()=>{
  'use strict';
  const main=document.getElementById('main'),notice=document.getElementById('notice');
  const esc=v=>String(v??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
  const audio=window.FORMANT_SAMPLES;
  const rows=window.PUBLIC_COURSE.rows.filter(r=>/^E(?:0[1-9]|1[0-5])$/.test(r.id));
  const KEY='prismind.yin.labs.v1';
  let store={},cleanup;
  try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&typeof v==='object'&&!Array.isArray(v))store=v}catch{}
  const get=(k,d)=>Object.hasOwn(store,k)?store[k]:d;
  function set(k,v){
    store[k]=v;
    try{localStorage.setItem(KEY,JSON.stringify(store));notice.textContent=''}
    catch{notice.textContent='浏览器没有写入存储，设置只留在当前页面。'}
  }
  const api={esc,audio,get,set,stop(){},lessons:rows.map(r=>({id:r.id,title:r.title})),go:id=>{location.hash='#'+id+'/lab'}};
  function show(){
    cleanup?.();cleanup=null;
    const id=location.hash.slice(1).split('/')[0],r=rows.find(x=>x.id===id);
    if(!r){
      const read=window.PUBLIC_COURSE.rows.find(x=>x.id===id);
      if(read)return location.replace('../index.html#'+read.hash);
      document.title='声谱实验室 · 知谱';
      main.innerHTML='<div class="pageTitle"><h1>声谱实验室</h1><p class="muted">合成信号，或载入本地录音。声音只在浏览器里处理，不上传。</p></div><div class="panel labList">'+
        rows.map(x=>'<a href="#'+x.id+'/lab"><b>'+x.id+'</b><span>'+esc(x.title)+'</span></a>').join('')+'</div>';
    }else{
      document.title=r.title+' · 声谱实验室';
      main.innerHTML='<div class="pageTitle"><h1>'+r.id+'　'+esc(r.title)+'</h1><p class="muted">'+esc(r.lead||'')+'</p><p><a class="inlineLink" href="../index.html#'+r.hash+'">读这一课</a></p></div><div id="activity"></div>';
      cleanup=window.mountAcoustic(document.getElementById('activity'),id,api);
    }
    scrollTo(0,0);main.focus({preventScroll:true});
  }
  addEventListener('hashchange',show);
  show();
})();
