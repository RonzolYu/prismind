// E10 真实三维网格。逐像素深度比较，鼓面翻折或球谐凹陷时也能遮挡背面。
MM.widget("disc-harmonics", host => {
  host.innerHTML = `
    <div class="presets e10-shape" role="group" aria-label="选择区域">
      <button type="button">固定圆盘</button><button type="button">单位球面</button>
    </div>
    <div class="e06-adjust e10-mode">
      <label><span>径向序号 k</span><input type="range" min="1" max="3" value="2"><output></output></label>
      <label>角阶 m<input type="range" min="0" max="4" value="2"><output></output></label>
    </div>
    <div class="presets e10-phase" role="group" aria-label="实角向因子">
      <button type="button">余弦方向</button><button type="button">正弦方向</button>
    </div>
    <figure class="e06-plot e10-view">
      <canvas width="800" height="560" role="img" aria-label="可旋转的三维模态，角度也可用下方滑块控制"></canvas>
      <figcaption class="e06-key"><span>初始正值</span><span>初始负值</span><span>浅深随光照变化</span></figcaption>
    </figure>
    <div class="e06-adjust e10-camera">
      <label>方位角<input type="range" min="-180" max="180" value="-62"><output></output></label>
      <label>仰角<input type="range" min="-90" max="90" value="31"><output></output></label>
    </div>
    <div class="presets e10-presets" role="group" aria-label="视角快捷选择">
      <button type="button">斜看</button><button type="button">俯视</button><button type="button">侧视</button>
    </div>
    <div class="e06-stats">
      <div>特征值 λ<b></b></div><div>角频率 ω<b></b></div>
      <div>周期进度<b></b></div><div>振幅因子<b></b></div>
    </div>
    <div class="e06-hint" role="status"></div>`;
  const canvas=host.querySelector("canvas"),ctx=canvas.getContext("2d");
  const shape=host.querySelectorAll(".e10-shape button"),phases=host.querySelectorAll(".e10-phase button");
  const views=host.querySelectorAll(".e10-presets button"),vals=host.querySelectorAll(".e06-stats b");
  const [first,m,az,el]=host.querySelectorAll("input"),out=host.querySelectorAll("output");
  const hint=host.querySelector(".e06-hint"),label=host.querySelector(".e10-mode span");
  const pi=Math.PI, frames=96, dirs=144, rings=72, stride=dirs+1;
  // J_m 的前三个正零点，按 m=0,…,4 排列。
  const roots=[
    [2.404825557695773,5.520078110286311,8.653727912911013],
    [3.8317059702075125,7.015586669815619,10.173468135062722],
    [5.135622301840683,8.417244140399864,11.619841172149059],
    [6.380161895923983,9.76102312998167,13.015200721698434],
    [7.588342434503804,11.064709488501185,14.37253667161759]
  ];
  function bessel(order,x){
    let t=1;
    for(let j=1;j<=order;j++)t*=x/(2*j);
    let y=t;
    for(let j=1;j<70;j++){
      t*=-x*x/(4*j*(order+j));y+=t;
      if(Math.abs(t)<1e-17)break;
    }
    return y;
  }
  // 含 (−1)^m 相位的连带勒让德函数。只需相对振幅，最后统一缩放。
  function legendre(l,m,x){
    let p=1;
    for(let j=1;j<=m;j++)p*=-(2*j-1)*Math.sqrt(Math.max(0,1-x*x));
    let prev=0;
    for(let j=m+1;j<=l;j++){
      const next=((2*j-1)*x*p-(j+m-1)*prev)/(j-m);
      prev=p;p=next;
    }
    return p;
  }
  const W=canvas.width,H=canvas.height,img=ctx.createImageData(W,H),pixels=img.data;
  const depth=new Float32Array(W*H),size=(rings+1)*stride;
  const array=()=>new Float64Array(size);
  const X=array(),Y=array(),Z=array(),F=array(),sx=array(),sy=array(),sz=array();
  let globe=false,sine=false,frame=0,omega=0;
  function mesh(){
    const l=+first.value,order=+m.value;
    omega=globe?Math.sqrt(l*(l+1)):roots[order][l-1];
    let max=0;
    for(let i=0;i<=rings;i++){
      const t=i/rings;
      const radial=globe?legendre(l,order,Math.cos(pi*t)):i===rings?0:bessel(order,omega*t);
      const r=globe?Math.sin(pi*t):t;
      for(let j=0;j<=dirs;j++){
        const a=2*pi*j/dirs,v=i*stride+j;
        X[v]=r*Math.cos(a);Y[v]=r*Math.sin(a);Z[v]=globe?Math.cos(pi*t):0;
        F[v]=radial*(sine?Math.sin(order*a):Math.cos(order*a));max=Math.max(max,Math.abs(F[v]));
      }
    }
    for(let v=0;v<size;v++)F[v]/=max;
  }
  // 将主题中的颜色一次性取出，像素着色时无需读 DOM。
  function palette(){
    const style=getComputedStyle(canvas);
    const rgb=key=>{
      let hex=style.getPropertyValue(key).trim().slice(1);
      if(hex.length===3)hex=hex.replace(/./g,c=>c+c);
      const k=parseInt(hex,16);return [k>>16,(k>>8)&255,k&255];
    };
    const zero=rgb("--surface"),pos=rgb("--g"),neg=rgb("--orange");
    const ramp=[];
    for(let i=-255;i<=255;i++){
      const t=.16+.84*Math.sqrt(Math.abs(i)/255),end=i>=0?pos:neg;
      ramp.push(zero.map((u,c)=>u+(end[c]-u)*t));
    }
    return ramp;
  }
  let ramp=palette();
  function face(a,b,c){
    const ax=sx[a],ay=sy[a],bx=sx[b],by=sy[b],cx=sx[c],cy=sy[c];
    const ux=bx-ax,uy=by-ay,uz=sz[b]-sz[a],vx=cx-ax,vy=cy-ay,vz=sz[c]-sz[a];
    const det=ux*vy-uy*vx;
    if(Math.abs(det)<1e-6)return;
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz;
    const shade=.68+.35*Math.abs(.34*nx+.48*ny-.81*det)/Math.hypot(nx,ny,det);
    const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),right=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)));
    const top=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bottom=Math.min(H-1,Math.floor(Math.max(ay,by,cy)));
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      const u=((x-ax)*vy-(y-ay)*vx)/det,v=((y-ay)*ux-(x-ax)*uy)/det;
      if(u< -1e-7||v< -1e-7||u+v>1.0000001)continue;
      const z=sz[a]+uz*u+vz*v,id=y*W+x;
      if(z<=depth[id])continue;
      depth[id]=z;
      const f=F[a]+u*(F[b]-F[a])+v*(F[c]-F[a]);
      const color=ramp[255+Math.round(255*f)],p=4*id;
      pixels[p]=shade*color[0];pixels[p+1]=shade*color[1];pixels[p+2]=shade*color[2];pixels[p+3]=255;
    }
  }
  // 只在可见曲面上描经纬网。靠近剪影时仍按深度裁掉背面线段。
  function edge(a,b,bold){
    const dx=sx[b]-sx[a],dy=sy[b]-sy[a],dz=sz[b]-sz[a],steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy)));
    for(let j=0;j<=steps;j++){
      const t=steps?j/steps:0,x=Math.round(sx[a]+t*dx),y=Math.round(sy[a]+t*dy);
      if(x<0||x>=W||y<0||y>=H)continue;
      const i=y*W+x;
      if(sz[a]+t*dz<depth[i]-2)continue;
      for(let c=0;c<3;c++)pixels[4*i+c]*=bold ? .42 : .74;
      pixels[4*i+3]=255;
    }
  }
  const angles=[[-62,31],[-90,90],[-90,0]];
  function show(){
    const a=+az.value*pi/180,b=+el.value*pi/180,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
    const amp=omega===0?1:Math.cos(2*pi*frame/frames);
    const scale=globe?H*.36:Math.min(W*.45,H*.455/Math.max(.25,Math.abs(sb)+.43*cb));
    for(let v=0;v<size;v++){
      const r=globe?1+.28*F[v]*amp:1;
      const u=(ca*X[v]+sa*Y[v])*r,z=globe?r*Z[v]:.43*amp*F[v];
      sx[v]=W/2+scale*r*(-sa*X[v]+ca*Y[v]);
      sy[v]=H/2+scale*(u*sb-z*cb);
      sz[v]=scale*(u*cb+z*sb);
    }
    depth.fill(-Infinity);pixels.fill(0);
    for(let i=0;i<rings;i++)for(let j=0;j<dirs;j++){
      const v=i*stride+j;
      face(v,v+1,v+stride);face(v+1,v+stride+1,v+stride);
    }
    for(let i=0;i<=rings;i+=globe?6:9)for(let j=0;j<dirs;j++)edge(i*stride+j,i*stride+j+1,!globe&&i===rings);
    for(let j=0;j<dirs;j+=9)for(let i=0;i<rings;i++)edge(i*stride+j,(i+1)*stride+j,false);
    ctx.putImageData(img,0,0);
    out[2].textContent=az.value+"°";out[3].textContent=el.value+"°";
    vals[2].textContent=omega?MM.number(frame*100/frames,1)+"%":"静止";
    vals[3].textContent=MM.number(amp,3);
    views.forEach((v,i)=>v.setAttribute("aria-pressed",String(+az.value===angles[i][0]&&+el.value===angles[i][1])));
  }
  function configure(){
    const n=+first.value;
    m.max=globe?n:4;
    if(+m.value>+m.max)m.value=m.max;
    const order=+m.value;m.disabled=globe&&!n;
    phases[1].disabled=!order;
    if(!order)sine=false;
    phases.forEach((v,i)=>v.setAttribute("aria-pressed",String(Boolean(i)===sine)));
    shape.forEach((v,i)=>v.setAttribute("aria-pressed",String(Boolean(i)===globe)));
    label.textContent=globe?"球谐次数 ℓ":"径向序号 k";
    out[0].textContent=n;out[1].textContent=order;
    mesh();
    vals[0].textContent=MM.number(omega*omega,4);vals[1].textContent=MM.number(omega,4);
    hint.textContent=globe?
      "ℓ = "+n+"，同一特征值有 "+(2*n+1)+" 个独立方向。"+(n?
        "当前有 "+(n-order)+" 条内部节点纬圈、"+order+" 个经过极轴的节点平面。球面沿径向夸张显示。":
        "常数方向不随空间变化。初速度为零时保持静止，没有振动周期。"):
      "第 "+n+" 个正零点约为 "+MM.number(omega,5)+"。除固定边缘外有 "+(n-1)+" 个节点圆、"+order+" 条节点直径。";
    canvas.setAttribute("aria-label",hint.textContent+" 在下方调节视角。");
  }
  configure();
  const player=MM.steps(host,{count:frames+1,label:"一个振动周期",interval:64,render:i=>{frame=i;show();}});
  const controls=host.querySelector(".mm-steps");
  function rebuild(){configure();player.reset();controls.hidden=omega===0;}
  shape.forEach((v,i)=>v.addEventListener("click",()=>{
    if(globe===Boolean(i))return;
    globe=Boolean(i);first.min=globe?0:1;first.max=globe?5:3;first.value=globe?3:2;
    m.max=globe?3:4;m.value=2;sine=false;rebuild();
  }));
  phases.forEach((v,i)=>v.addEventListener("click",()=>{sine=Boolean(i);rebuild();}));
  for(const v of [first,m])v.addEventListener("input",rebuild);
  for(const v of [az,el])v.addEventListener("input",show);
  views.forEach((v,i)=>v.addEventListener("click",()=>{[az.value,el.value]=angles[i];show();}));
  let drag;
  canvas.addEventListener("pointerdown",e=>{
    if(e.button!==0||!e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,+az.value,+el.value];
  });
  canvas.addEventListener("pointermove",e=>{
    if(!canvas.hasPointerCapture(e.pointerId)||!drag)return;
    const unit=290/canvas.getBoundingClientRect().width;
    az.value=Math.round(((drag[2]-(e.clientX-drag[0])*unit+540)%360+360)%360-180);
    el.value=Math.round(Math.max(-90,Math.min(90,drag[3]+(e.clientY-drag[1])*unit)));
    show();
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{ramp=palette();show();});
});
