/* 理林 A–C 进一步验证。固定算例，与网页上的自由输入互不影响。 */
function checkABC(id) {
  'use strict';
  const {abs, max, min, cos, sin, PI, atan, exp, log, sqrt, hypot}=Math;
  const g=9.81, deg=PI/180;
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const table=(heading,data,ok,summary)=>({rows:[heading,...data],pass:Boolean(ok),summary});
  const peak=(data,j)=>max(...data.map(a=>abs(a[j])));
  const ratio=(data,j,target,tol)=>data.slice(1).every((row,i)=>abs(data[i][j]/row[j]-target)<tol);
  const fmt=x=>Number(x.toPrecision(5));
  // 直线最小二乘，用中心化后的量求斜率和截距。
  function line(points) {
    const mean=j=>points.reduce((s,row)=>s+row[j],0)/points.length;
    const x0=mean(0),y0=mean(1);
    let xx=0,xy=0;
    for(const [x,y] of points) { xx+=(x-x0)**2; xy+=(x-x0)*(y-y0); }
    const slope=xy/xx;
    return [slope,y0-slope*x0];
  }

  switch(id) {
    case 'A01': {
      const data=[.2,.1,.05].map(h=>{
        const dy=sin(2*h)-sin(-2*h), x=cos(2*h)+cos(-2*h);
        const a=(x-2)/h**2, noisy=(x-2*1.0001)/h**2;
        return [h,abs(dy/(2*h)-2),abs(a+4),abs(noisy-a)];
      });
      return table(['帧距 / s','速度误差 / (m/s)','加速度误差 / (m/s²)','中帧偏差影响 / (m/s²)'],data,
        ratio(data,1,4,.04)&&ratio(data,2,4,.04)&&ratio(data,3,.25,1e-10),
        '缩短帧距后，两项无噪声误差都约缩至四分之一。中间帧偏大 0.1 mm 造成的加速度偏差却从 '+fmt(data[0][3])+' 增至 '+fmt(data[2][3])+' m/s²。');
    }
    case 'A02': {
      const ranges=seq(89,i=>400*sin(2*(i+1)*deg)/g);
      const best=ranges.indexOf(max(...ranges))+1;
      const symmetry=max(...ranges.map((x,i)=>abs(x-ranges[88-i])));
      // 若第一步已经落地，交点区间会包含发射根。此时报告为此采样率无法分辨飞行。
      function landing(angle,h) {
        const vx=20*cos(angle*deg),vy=20*sin(angle*deg);
        let last=0;
        for(let j=1;j<=100;j++) {
          const t=j*h,y=t*(vy-g*t/2);
          if(y<=0) return j===1?null:vx*(t-h+h*last/(last-y));
          last=y;
        }
        throw new Error('未捕获落地事件');
      }
      const data=[15,30,45,60,75].map(a=>{
        const R=ranges[a-1];
        return [a,R,abs(R-ranges[89-a]),abs(landing(a,.1)-R),abs(landing(a,.05)-R)];
      });
      return table(['仰角 / °','射程 / m','互余差 / m','0.1 s 插值误差 / m','0.05 s 插值误差 / m'],data,
        best===45&&symmetry<1e-10&&data.every(row=>row[4]<=row[3]+1e-12),
        '扫描 89 个角度，最大射程在 '+best+'°，互余射程最大差 '+fmt(symmetry)+' m。表中只对五个代表角做过零插值。减半间隔可减小落点误差，实际改进还取决于落点在采样格内的位置。');
    }
    case 'A03': {
      function state(a,m) {
        const N=m*g*cos(a*deg),F=m*g*sin(a*deg),hold=F<=.4*N;
        return [N,hold?0:(F-.3*N)/m];
      }
      const all=seq(41,j=>{
        const a=20+j/10;
        return [a,...state(a,2),...state(a,4)];
      });
      const i=all.findIndex(r=>r[2]>0), threshold=atan(.4)/deg;
      return table(['倾角 / °','2 kg 支持力 / N','2 kg 加速度 / (m/s²)','4 kg 支持力 / N','4 kg 加速度 / (m/s²)'],all.slice(i-2,i+3),
        i>0&&all[i][0]-threshold>=0&&all[i][0]-threshold<=.1&&all.every(r=>abs(r[3]-2*r[1])<1e-12&&abs(r[4]-r[2])<1e-12),
        '从 20° 到 24° 共试 41 次，首次滑动在 '+all[i][0]+'°，理论临界角为 '+fmt(threshold)+'°。加倍质量使支持力加倍，加速度不变。');
    }
    case 'A04': {
      const data=[100,3].map(n=>{
        const track=seq(n+1,j=>{
          const t=PI*j/n,x=cos(2*t),v=-2*sin(2*t);
          return [abs(v),abs(v*v/2+2*x*x-2)];
        });
        return [n,peak(track,0),2-peak(track,0),peak(track,1)];
      });
      return table(['每周期等分数','采到的峰值 / (m/s)','漏掉的峰值 / (m/s)','最大能量误差 / J'],data,
        peak(data,3)<1e-12&&abs(data[0][1]-2)<1e-12&&abs(data[1][1]-sqrt(3))<1e-12,
        '首末点表示同一相位。101 个采样点覆盖两个速率峰值，三等分时只读到 '+fmt(data[1][1])+' m/s。能量两次都守恒，稀疏采样仍会漏掉峰值。');
    }
    case 'A05': {
      function collision(e,b) {
        const u=3+b,v=b,P=2*u+v,V=P/3,w=e*(u-v);
        const x=V-w/3,y=V+2*w/3;
        const start=u*u+v*v/2,finish=x*x+y*y/2,loss=(1-e*e)*(u-v)**2/3;
        return [finish,start-finish,abs(finish-(start-loss)),abs(2*x+y-P)];
      }
      const data=seq(11,i=>{
        const e=i/10,a=collision(e,0),b=collision(e,5);
        return [e,a[0],a[1],b[1],max(a[2],b[2]),max(a[3],b[3])];
      });
      return table(['恢复系数','原系末动能 / J','原系损失 / J','平移后损失 / J','能量核算差 / J','动量残差 / (N·s)'],data,
        peak(data,4)<1e-10&&peak(data,5)<1e-10&&data.every(r=>abs(r[2]-r[3])<1e-10),
        '两车初速度各加 5 m/s 后，11 组动能损失都保持不变。恢复系数为 0.5 时损失 '+fmt(data[5][2])+' J。绝对动能依赖参考系，损失只与相对运动有关。');
    }
    case 'A06': {
      function run(n,v0) {
        const dt=2*PI/n,E0=v0*v0/2-1;
        let x=1,y=0,u=0,v=v0,r=1,dE=0,dL=0;
        for(let i=0;i<n;i++) {
          u-=dt*x/(2*r**3);v-=dt*y/(2*r**3);
          x+=dt*u;y+=dt*v;r=hypot(x,y);
          u-=dt*x/(2*r**3);v-=dt*y/(2*r**3);
          dE=max(dE,abs((u*u+v*v)/2-1/r-E0));
          dL=max(dL,abs(x*v-y*u-v0));
        }
        return [n,v0,E0,dE,dL,hypot(x-1,y)];
      }
      const circle=[200,400,800].map(n=>run(n,1)),flight=run(800,1.5);
      return table(['步数','初速','初始比能','最大比能差','最大比角动量差','末点距起点'],[...circle,flight],
        ratio(circle,5,4,.05)&&peak(circle,4)<1e-10&&flight[2]>flight[3]&&peak(circle,3)<1e-6,
        '全表无量纲。圆轨道步数翻倍，闭合误差约缩小四倍。初速 1.5 时比能为 '+flight[2]+'，允许逃逸，此时末点距起点不再是闭合误差。');
    }
    case 'B01': {
      const scan=seq(60,i=>{
        const theta=(i+1)*deg,exact=-g*sin(theta),linear=-g*theta;
        return [i+1,exact,linear,100*abs((linear-exact)/exact)];
      });
      const last=scan.filter(a=>a[3]<=1).slice(-1)[0][0],r=scan[9][3]/scan[4][3];
      return table(['角度 / °','精确值 / (rad/s²)','线性值 / (rad/s²)','相对误差 / %'],
        [1,5,10,13,14,30,60].map(a=>scan[a-1]),last===13&&scan[13][3]>1&&abs(r-4)<.025,
        '按整度扫描至 60°，满足初始角加速度误差不超过 1% 的最大角是 '+last+'°。从 5° 加到 10°，误差变为 '+fmt(r)+' 倍，符合二次近似。');
    }
    case 'B02': {
      const m=.5,l=1;
      const data=seq(5,v=>{
        const F=m*(g+v*v/l),lambda=(-m*v*v-m*g*l)/(2*l*l),scaled=-2*lambda*l;
        return [v,v*v,F,scaled,abs(F-scaled)];
      });
      const [s,b]=line(data.map(row=>row.slice(1,3)));
      return table(['速率 / (m/s)','速率平方 / (m²/s²)','径向力法 / N','约束加倍法 / N','绝对差 / N'],data,
        abs(s-.5)<1e-10&&abs(b-4.905)<1e-10&&peak(data,4)<1e-10,
        '对速率平方拟合得到斜率 '+fmt(s)+' kg/m、截距 '+fmt(b)+' N。约束函数乘二使乘子减半，但两者对应同一实际拉力。');
    }
    case 'B03': {
      const data=[100,200,400].map(n=>{
        let work=0;
        for(let j=0;j<=n;j++) {
          const s=j/n,r=2-3*s*s+2*s**3,dr=(-6*s+6*s*s)/2,ddr=(-6+12*s)/4;
          const w=4/(r*r),tension=r*w*w-ddr;
          work+=(j===0 || j===n ? .5 : 1)*(-tension*dr)*2/n;
        }
        return [n+1,2/n,work,abs(work-6)];
      });
      return table(['节点数','步长 / s','张力做功 / J','与动能增量之差 / J'],data,
        ratio(data,3,4,.01)&&data[2][3]<1e-4,
        '401 个节点算得张力做功约 '+fmt(data[2][2])+' J。步长减半时与 6 J 的偏差约缩至四分之一，验证了角动量守恒时机械能仍可增加。');
    }
    case 'B04': {
      const scan=seq(64,j=>{
        const phi=2*PI*j/64,q=cos(phi),p=-2*sin(phi),dq=p,dp=-4*q;
        return [j,q,p,4*q*dq+p*dp,4*q*dq-p*dp];
      });
      const exposed=scan.filter(r=>abs(r[4])>1e-12).length;
      return table(['相位编号','位置 / m','动量 / (kg·m/s)','正确能量变化率 / W','反号后变化率 / W'],
        [0,4,8,16,24,32,40,48,56].map(j=>scan[j]),
        peak(scan,3)<1e-12&&exposed===60&&scan.every(r=>(r[0]%16===0)===(abs(r[4])<1e-12)),
        '64 个相位点中，反转动量变化率后有 '+exposed+' 点立即出现非零功率。恰在两轴上的四点因位置或动量为零，单次检查无法识别错误。');
    }
    case 'B05': {
      const data=[.1,.05,.025].map(h=>{
        const n=Math.round(20/h);
        let x=1,p=0,y=1,v=0,dm=0,dE=0;
        for(let i=0;i<n;i++) {
          p-=2*h*x; x+=h*p; p-=2*h*x;
          dE=max(dE,abs(2*x*x+p*p/2-2));
          dm=max(dm,abs(2*(1-h*h)*x*x+p*p/2-2*(1-h*h)));
          [y,v]=[y+h*v,v-4*h*y];
        }
        const euler=2*y*y+v*v/2;
        return [h,dE,dm,abs(x-cos(40)),euler,abs(euler/(2*(1+4*h*h)**n)-1)];
      });
      return table(['步长 / s','最大能差 / J','修正能量差 / J','末位置差 / m','欧拉末能量 / J','欧拉预测相对差'],data,
        ratio(data,1,4,.05)&&peak(data,2)<1e-9&&peak(data,5)<1e-10&&data[2][3]<data[0][3],
        '同算 20 s，速度 Verlet 的物理能量误差约按四倍缩小，最大修正能量差为 '+fmt(peak(data,2))+' J。欧拉末能量与逐步放大公式吻合。');
    }
    case 'B06': {
      const data=seq(11,k=>{
        // 由刚度矩阵的迹、行列式解特征多项式，质量为一千克。
        const a=4+k,b=-k,tr=2*a,det=a*a-b*b,d=sqrt(tr*tr-4*det);
        const low=(tr-d)/2,high=(tr+d)/2;
        const right=max(...seq(201,j=>{
          const t=PI*j/200;
          return abs(.05*(cos(sqrt(low)*t)-cos(sqrt(high)*t)));
        }));
        return [k,low,high,max(abs(low-4),abs(high-(4+2*k))),right];
      });
      return table(['中央刚度 / (N/m)','同相 ω² / s⁻²','反相 ω² / s⁻²','最大偏差 / s⁻²','右车采样峰值 / m'],data,
        peak(data,3)<1e-10&&data[0][4]<1e-12&&abs(data[6][4]-.1)<1e-12,
        '在 0 到 π 秒等分采样 201 点。中央刚度为零时两个频率重合，模态相减使右车位移为零。刚度为 6 N/m 时，右车最大位移绝对值为 '+fmt(data[6][4])+' m。');
    }
    case 'C01': {
      const data=seq(7,j=>{
        const x=(8+j)/10,J=x*(x**(-.5))**2,Jlin=x*(1-(x-1)/2)**2;
        return [x,J,abs(J-1),Jlin,abs(Jlin-1)];
      });
      const r=data[4][4]/data[3][4];
      return table(['轴向倍率','精确体积比','精确法误差','近似体积比','近似法误差'],data,
        peak(data,2)<1e-12&&data[4][4]>data[3][4]&&abs(data[4][4]-.028)<1e-12,
        '轴向伸长比从 1.1 到 1.2，近似体积误差由 '+fmt(data[3][4]*100)+'% 增至 '+fmt(data[4][4]*100)+'%，约为 '+fmt(r)+' 倍。精确横向倍率则使体积保持不变。');
    }
    case 'C02': {
      function stress(a) {
        const nx=cos(a*deg),ny=sin(a*deg),x=8*nx+3*ny,y=3*nx+2*ny;
        return [x,y,nx*x+ny*y,nx*y-ny*x];
      }
      const data=seq(361,i=>{
        const a=i/2,[x,y,n,t]=stress(a),[X,Y,N,T]=stress(a+180);
        return [a,n,t,hypot(x+X,y+Y),max(abs(n-N),abs(t-T))];
      });
      const roots=data.filter(r=>abs(r[2])<1e-10).map(r=>r[0]);
      return table(['法向角 / °','法向 / MPa','切向 / MPa','反向牵引和的模 / MPa','分量最大差 / MPa'],
        [0,22.5,45,90,112.5,135,180].map(a=>data[2*a]),
        roots.length===2&&roots[0]===22.5&&roots[1]===112.5&&max(peak(data,3),peak(data,4))<1e-10,
        '361 个方向中，切应力为零的法向角是 '+roots.join('°、')+'°。法向和切向基向量一起反号，牵引向量也反号，因此投影分量不变。');
    }
    case 'C03': {
      const exact=t=>.1*exp(-t/2);
      const [slope]=line(seq(21,j=>[j/2,log(exact(j/2)/.1)]));
      function forward(h) {
        const vals=[.1];
        for(let t=h;t<=10;t+=h) {
          const prev=vals[vals.length-1];
          vals.push(prev-h*prev/2);
        }
        return vals;
      }
      const u=forward(1),v=forward(3);
      const data=seq(4,j=>[3*j,exact(3*j),u[3*j],v[j]]);
      return table(['时刻 / s','精确应力 / MPa','1 s 步长 / MPa','3 s 步长 / MPa'],data,
        abs(slope+.5)<1e-12&&u.every(x=>x>0)&&v.slice(1).every((x,j)=>x*v[j]<0&&abs(x)<abs(v[j])),
        '对 21 个半秒间隔的采样点拟合，对数应力斜率为 '+fmt(slope)+' s⁻¹。表中对齐两种步长的共有时刻。3 s 步长的幅值衰减，却每步反号。');
    }
    case 'C04': {
      // 空间长一米，显示位移单位为微米，时间单位为微秒。
      function wave(n) {
        const dt=160/n, r=.8, steps=Math.round(400/dt);
        const initial=seq(n+1,j=>(j===n?0:100*sin(2*PI*j/n)));
        const diff=(u,j)=>r*r*(u[j-1]-2*u[j]+u[j+1]);
        let a=initial.slice(),b=a.slice(),early=0;
        for(let j=1;j<n;j++) b[j]+=diff(a,j)/2;
        for(let k=2;k<=steps;k++) {
          for(let j=1;j<n;j++) a[j]=2*b[j]-a[j]+diff(b,j);
          [a,b]=[b,a];
          if((k-1)*dt<50&&k*dt>=50) {
            const w=50/dt-(k-1);
            early=max(...initial.map((u,j)=>abs((1-w)*a[j]+w*b[j]-u*cos(2*PI*50/200))));
          }
        }
        const end=max(...initial.map((u,j)=>abs(b[j]-u*cos(2*PI*400/200))));
        return [n,dt,early,end];
      }
      const data=[40,80,160].map(wave);
      return table(['空间区间数','时间步 / μs','50 μs 误差 / μm','400 μs 误差 / μm'],data,
        ratio(data,2,4,.1)&&ratio(data,3,16,.15)&&abs(data[1][3]-6.76e-5)<1e-7,
        '40 格时取 48、52 μs 的线性插值估计 50 μs 状态。网格加密后，50 μs 误差约缩小 '+fmt(data[0][2]/data[1][2])+' 倍，400 μs 则约缩小 16 倍。整周期位移处在极值附近，单看末态易高估精度。');
    }
    case 'C05': {
      const p=120000,u=2,d=1000,Q=4e-4*u;
      const data=[4,3,2,1].map(a=>{
        const area=a*1e-4,v=Q/area,q=area*v,P=p-d*(v*v-u*u)/2;
        const start=p+d*u*u/2,end=P+d*v*v/2;
        return [a,1000*Q,1000*q,P/1000,start/1000,end/1000,abs(start-end)];
      });
      return table(['喉部 / cm²','入口 / (L/s)','喉部 / (L/s)','喉部静压 / kPa','入口总压 / kPa','喉部总压 / kPa','总压差 / Pa'],data,
        peak(data,6)<1e-6&&data.every(row=>abs(row[1]-row[2])<1e-12)&&data[2][3]===114,
        '流量保持 0.8 L/s，总压均为 122 kPa。喉部面积减至 1 cm² 时静压为 '+fmt(data[3][3])+' kPa。更小截面须结合温度另查饱和蒸气压，不能无限外推。');
    }
    case 'C06': {
      const G=100,mu=.001;
      function channel(H,n) {
        const dy=H/n,exact=G*H**3/(12*mu);
        let flux=0,loss=0;
        for(let j=0;j<=n;j++) {
          const y=j*dy,weight=(j===0||j===n ? .5 : 1)*dy;
          const u=G*y*(H-y)/(2*mu),du=G*(H-2*y)/(2*mu);
          flux+=weight*u; loss+=weight*mu*du*du;
        }
        return [n,flux,abs(flux-exact),G*flux,loss,abs(G*flux-loss)];
      }
      const data=[10,20,40].map(n=>channel(.001,n));
      const r=channel(.0005,40)[1]/data[2][1];
      return table(['区间数','流量 / (m²/s)','流量误差 / (m²/s)','输入 / (W/m²)','耗散 / (W/m²)','功率偏差 / (W/m²)'],data,
        ratio(data,2,4,1e-7)&&ratio(data,5,4,1e-7)&&abs(r-.125)<1e-12,
        '两种积分误差都在步长减半时约缩小四倍。用同样 40 个区间将全间距从 1 mm 改为 0.5 mm，数值流量比为 '+fmt(r)+'，符合立方律。');
    }
    default: throw new RangeError('未知力学课号 '+id);
  }
}
if(typeof module!=='undefined') module.exports=checkABC;

