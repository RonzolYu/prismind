// C09：三条大圆弧上绕各自法轴旋转位置和切向量，得到精确平行移动。
MM.widget("sphere-transport", (host) => {
  host.innerHTML=`
    <div class="presets" role="group" aria-label="选择绕行方向">
      <button type="button" aria-pressed="true">N → A → B → N</button>
      <button type="button" aria-pressed="false">N → B → A → N</button>
    </div>
    <div class="cm-controls"><label>经度差 α <input type="range" min="20" max="150" step="5" value="90"><output></output></label></div>
    <div class="cm-pair cm-transport">
      <svg viewBox="-147 -147 294 294" role="img" aria-label="球面三角形，两边沿经线，底边沿赤道，实箭头是正在搬运的切向量">
        <circle r="104" stroke="var(--axis)" fill="var(--mint)"/>
        <g class="cm-mesh" fill="none" stroke="var(--axis)" stroke-width=".8"></g>
        <path class="cm-triangle" fill="var(--surface)" fill-opacity=".66" stroke="var(--g)" stroke-width="1.5"/>
        <path class="cm-travel" stroke="var(--g)" stroke-width="4" stroke-linecap="round" fill="none"/>
        <g class="cm-labels"></g><g class="cm-initial"></g><g class="cm-moved"></g>
        <circle class="cm-here" r="4" stroke="var(--surface)" stroke-width="1.2" fill="var(--c2)"/>
      </svg>
      <div class="cm-info">
        <div class="cm-key"><i></i>初始向量</div><div class="cm-key"><i></i>移动中的向量</div>
        <b class="cm-leg"></b><span>环境分量 V</span><b class="cm-coord"></b>
        <div class="cm-dial">
          <svg viewBox="-82 -71 164 142" role="img" aria-label="回到北极后在同一切平面中比较首尾方向">
            <circle r="51" stroke="var(--axis)" fill="none"/>
            <path d="M-58 0H58 M0 -56V56" stroke="var(--axis)"/>
            <text x="67" y="4">x</text><text x="0" y="-60">y</text>
            <path class="cm-turn" fill="none" stroke="var(--g)" stroke-width="2"/>
            <g class="cm-zero"></g><g class="cm-end"></g>
          </svg>
        </div>
      </div>
    </div>
    <div class="cm-note" role="status"></div>`;
  const input=host.querySelector("input"), buttons=host.querySelectorAll("button");
  const pi=Math.PI, degree=pi/180, cos=Math.cos, sin=Math.sin, e=32*degree, R=104;
  const N=[0,0,1], X=[1,0,0];
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const plus=(a,b,k)=>a.map((x,i)=>x+k*b[i]);
  function rotate(x,n,t){
    const u=cross(n,x), k=dot(n,x)*(1-cos(t));
    return x.map((v,i)=>v*cos(t)+u[i]*sin(t)+n[i]*k);
  }
  const sample=(fn,steps=40)=>Array.from({length:steps+1},(_,i)=>fn(i/steps));
  const path=pts=>"M"+pts.map(([x,y])=>x+","+y).join("L");
  const vector=(sel,color)=>MM.arrow(host.querySelector(sel),color,3);
  const initial=vector(".cm-initial","var(--c1)"), move=vector(".cm-moved","var(--c2)");
  const finish=vector(".cm-end","var(--c2)");
  vector(".cm-zero","var(--c1)")([51/MM.UNIT,0]);
  host.querySelector(".cm-initial line").setAttribute("stroke-dasharray","4 3");
  const planar=([x,y])=>[x/MM.UNIT,-y/MM.UNIT];
  let reverse=false, alpha, project, legs;
  function setup(){
    alpha=Number(input.value)*degree;
    host.querySelector("output").textContent=input.value+"°";
    const middle=alpha/2, c=cos(middle),s=sin(middle);
    project=([x,y,z])=>[R*(-s*x+c*y),R*(sin(e)*(c*x+s*y)-cos(e)*z)];
    const mesh=host.querySelector(".cm-mesh"); mesh.textContent="";
    // 画可见的纬线和经线，视线指向两条经线之间，三个顶点都在前半球。
    for(let k=0;k<2;k++) for(let j=0;j<(k?12:5);j++){
      let d="",visible=false;
      for(let m=0;m<=160;m++){
        const lat=k?-pi/2+pi*m/160:(j-2)*pi/6;
        const lon=k?j*pi/6:2*pi*m/160;
        const p=[cos(lat)*cos(lon),cos(lat)*sin(lon),sin(lat)];
        if(cos(e)*(c*p[0]+s*p[1])+sin(e)*p[2]<0){visible=false;continue;}
        d+=(visible?"L":"M")+project(p).join(","); visible=true;
      }
      MM.svg("path",{d},mesh);
    }
    const B=[cos(alpha),sin(alpha),0],names=reverse?["N","B","A","N"]:["N","A","B","N"];
    const points=reverse?[N,B,X,N]:[N,X,B,N];
    legs=points.slice(0,3).map((p,i)=>{
      const u=cross(p,points[i+1]), len=Math.hypot(...u);
      return {axis:u.map(x=>x/len),angle:i===1?alpha:pi/2, start:p,name:names[i]+" → "+names[i+1]};
    });
    host.querySelector(".cm-triangle").setAttribute("d",path(legs.flatMap(({start,axis,angle})=>sample(t=>project(rotate(start,axis,angle*t)))))+"Z");
    const labels=host.querySelector(".cm-labels");labels.textContent="";
    for(const [p,name,dx,dy] of [[N,"N",0,-15],[X,"A",-11,16],[B,"B",11,16]]){
      const [x,y]=project(p);
      MM.svg("circle",{cx:x,cy:y,r:3.4,fill:"var(--g)"},labels);
      MM.svg("text",{x:x+dx,y:y+dy},labels).textContent=name;
    }
    initial(planar(project(plus(N,X,.34))),planar(project(N)));
    buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(reverse===(i===1))));
  }
  function transport(step) {
    let p=N,v=X;
    const line=[];
    for(let j=0;j<3;j++){
      const leg=legs[j], t=leg.angle*Math.min(1,Math.max(0,step/4-j));
      if(t===0)break;
      line.push(...sample(u=>project(rotate(p,leg.axis,t*u))));
      p=rotate(p,leg.axis,t);
      v=rotate(v,leg.axis,t);
    }
    return {p,v,line};
  }
  function draw(step){
    const {p,v,line}=transport(step),[x,y]=project(p);
    move(planar(project(plus(p,v,.34))),planar([x,y]));
    const here=host.querySelector(".cm-here");
    here.setAttribute("cx",x); here.setAttribute("cy",y);
    host.querySelector(".cm-travel").setAttribute("d",line.length?path(line):"");
  }
  setup();
  let last=0, id;
  const player=MM.steps(host,{count:13,label:"平行移动",render:i=>{
    const {v}=transport(i), done=i===12;
    cancelAnimationFrame(id);
    if(Math.abs(last-i)===1 && matchMedia("(prefers-reduced-motion: no-preference)").matches){
      const from=last,start=performance.now();
      const frame=now=>{
        const u=Math.min(1,Math.max(0,(now-start)/540));
        draw(from+(i-from)*u);
        if(u<1)id=requestAnimationFrame(frame);
      };
      id=requestAnimationFrame(frame);
    } else draw(i);
    last=i;
    host.querySelector(".cm-leg").textContent=done?"回到北极":legs[Math.floor(i/4)].name;
    host.querySelector(".cm-coord").textContent=MM.vector(v);
    host.querySelector(".cm-end").setAttribute("visibility",done?"visible":"hidden");
    const angle=Math.atan2(v[1],v[0]);
    finish([51*v[0]/MM.UNIT,51*v[1]/MM.UNIT]);
    host.querySelector(".cm-turn").setAttribute("d",done?path(sample(t=>[26*cos(t*angle),-26*sin(t*angle)])):"");
    host.querySelector(".cm-note").textContent=done?
      "首尾都在北极的切平面。以从 x 转向 y 为正，转角为 "+Math.round(angle/degree)+"°。":
      "每条边分成四步。小圆只标出北极的起始方向，回到北极后再比较首尾夹角。";
  }});
  const reset=()=>{setup();last=0;player.reset();};
  input.addEventListener("input",reset);
  buttons.forEach((b,i)=>b.addEventListener("click",()=>{reverse=i===1;reset();}));
});
