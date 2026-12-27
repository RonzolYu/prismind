'use strict';

// 各课固定参数的独立复算。复数按 [实部, 虚部] 存放，表中保留原始数值。
function checkFGH(id) {
  const { PI: pi, abs, sqrt, cos, sin, tan, log, log2, exp, max, min } = Math;
  const sum = xs => xs.reduce((a,b) => a+b,0);
  const peak = xs => max(...xs.map(abs));
  const seq = (n,fn) => Array.from({length:n},(_,i)=>fn(i));
  const fmt = x => Number(x.toPrecision(5)).toString();
  const rad = angle => pi*angle/180;
  const cis = t => [cos(t),sin(t)];
  const mul = ([a,b],[c,d]) => [a*c-b*d,a*d+b*c];
  const dot = (u,v) => u.map((a,j)=>mul(a,v[j])).reduce(([a,b],[c,d])=>[a+c,b+d],[0,0]);
  const norm2 = ([x,y]) => x*x+y*y;
  const s = Math.SQRT1_2;
  const plus = [[s,0],[s,0]], minus = [[s,0],[-s,0]];
  const answer = (pass,summary,headers,values) => ({pass,summary,rows:[headers,...values]});
  switch (id) {
    case 'F01': {
      const h=6.626e-34, m=9.11e-31, E0=1.602e-17, d=1e-6, D=1;
      const spacing = E => D*h/(d*sqrt(2*m*E));
      const values = [1,2,4,8].map(r=>{
        const dy=spacing(E0*r), step=dy/D;
        const rel=abs(dy*sqrt(r)/spacing(E0)-1);
        let n=1;
        const err = j => {
          const u=j*step, exact=D*u/sqrt(1-u*u);
          return abs((D*u-exact)/exact);
        };
        while(n*step<.2 && err(n)<=.01)n++;
        return [r,dy*1e6,rel,n,err(n-1)*100,err(n)*100];
      });
      return answer(values.every(r=>r[2]<1e-6 && r[4]<=1 && r[5]>1),
        '间距乘以动能平方根的最大相对漂移为 '+fmt(peak(values.map(r=>r[2])))+'。基准动能下，从第 '+values[0][3]+' 级起，小角投影相对精确投影的误差超过 1%。',
        ['动能倍数','间距 · μm','标度漂移','首次超限级次','前一级误差 %','该级误差 %'],values);
    }
    case 'F02': {
      const values=[8,16,32].map(n=>{
        const u=seq(n,i=>(i+.5)/n);
        const p=sum(u.map(x=>3*x*x/n)), xbar=sum(u.map(x=>3*x**3/n));
        return [n,p,abs(p-1),xbar,abs(xbar-.75)];
      });
      const ratios=[2,4].flatMap(j=>[1,2].map(i=>values[i][j]/values[i-1][j]));
      return answer(ratios.every(x=>abs(x-.25)<.001),
        '两种误差的细网格与粗网格之比都约为 '+fmt(ratios[0])+'。中点求积对总概率和归一化坐标的一阶矩都呈二阶收敛。',
        ['格数','概率积分','概率误差','一阶矩','一阶矩误差'],values);
    }
    case 'F03': {
      const split = v => [dot(plus,v),dot(minus,v)];
      const paths=split([[1,0],[0,0]]);
      const measure = phi => split([paths[0],mul(cis(phi),paths[1])]).map(norm2);
      const values=seq(64,j=>{
        const t=2*pi*j/64,[p,q]=measure(t), ref=(1+cos(t))/2;
        return [j,p,ref,abs(p+q-1),.75*p+.25*measure(t+pi)[0]];
      });
      const err=peak(values.map(v=>v[1]-v[2])), total=peak(values.map(v=>v[3]));
      const mixed=values.map(v=>v[4]), contrast=max(...mixed)-min(...mixed);
      return answer(max(err,total,abs(contrast-.5))<1e-12,
        '64 点的概率最大差为 '+fmt(err)+'，概率和最大误差为 '+fmt(total)+'。按 3 比 1 混合反相样本后，峰谷差降到 '+fmt(contrast)+'。',
        ['相位序号','矩阵法 P₀','余弦法 P₀','总概率误差','混合后 P₀'],values.filter(v=>v[0]%8===0));
    }
    case 'F04': {
      // 线性同余发生器只用于可重复的课堂抽样。除以 2^32 得到 [0,1)。
      let state=41027;
      const uniform=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
      const values=[25,100,400].map(n=>{
        const batches=seq(2000,()=>{
          let total=0;
          for(let i=0;i<n;i++)total+=uniform()<.75?1:-1;
          return total/n;
        });
        const avg=sum(batches)/batches.length;
        const sd=sqrt(sum(batches.map(x=>(x-avg)**2))/(batches.length-1));
        const exact=sqrt(3/(4*n));
        return [n,avg,sd,exact,100*abs(sd/exact-1)];
      });
      return answer(values.every(v=>v[4]<10),
        '随机种子 41027，每组 2000 批，以 ℏ/2 为单位。样本标准差最大相对偏差 '+fmt(peak(values.map(v=>v[4])))+'%。每批样本数增至四倍，平均读数的标准差约减半。',
        ['每批样本数','总体均值估计','批均值的标准差','理论标准差','偏差 %'],values);
    }
    case 'F05': {
      let prev=null;
      const values=[64,128,256].map(n=>{
        const h=2*pi/n;
        const wave=seq(n,i=>{
          const [a,b]=cis(2*i*h),[c,d]=mul([0,.5],cis(-2*i*h));
          return [a+c,b+d];
        });
        const flux=wave.map(([re,im],i)=>{
          const [x0,y0]=wave[(i+n-1)%n],[x1,y1]=wave[(i+1)%n];
          return (re*(y1-y0)-im*(x1-x0))/(2*h);
        });
        const err=peak(flux.map(j=>j-1.5)), ratio=prev===null?'—':err/prev;
        prev=err;
        return [n,min(...flux),max(...flux),err,ratio];
      });
      return answer(values.slice(1).every(v=>abs(v[4]-.25)<.002),
        '左行系数取纯虚数 0.5i。末次加密的误差比为 '+fmt(values[2][4])+'，周期中心差分得到的净流趋近 1.5。',
        ['周期点数','最小流','最大流','最大绝对误差','细粗误差比'],values);
    }
    case 'F06': {
      const period=2*pi/3;
      function read(t){
        const v=dot(plus,[mul([s,0],cis(-t)),mul([s,0],cis(-4*t))]);
        return norm2(v);
      }
      const scan=seq(121,i=>{
        const t=i*period/120;
        return [i,t,read(t),(1+cos(3*t))/2];
      });
      const err=peak(scan.map(r=>r[2]-r[3]));
      const alias=seq(7,j=>read(j*period));
      return answer(err<1e-12 && peak(alias.map(p=>p-1))<1e-12 && scan[60][2]<1e-12,
        '120 个等长步的最大差为 '+fmt(err)+'。含起点在内，连续七次整周期采样的回返率都约为 '+fmt(min(...alias))+'，漏掉了半周期的零值。',
        ['步号','时间','投影回返率','余弦回返率'],scan.filter(v=>v[0]%15===0));
    }
    case 'G01': {
      const N=200, states=[1,2,3], values=[];
      const energy=(n,L)=>(pi*n/L)**2/2;
      for (const L of [1,2]) {
        const h=L/N;
        const u=states.map(n=>seq(N+1,i=>sqrt(2/L)*sin(n*pi*(i*h)/L)));
        for(const [i,v] of u.entries()){
          const gram=u.map(w=>sum(v.map((x,j)=>x*w[j]*h*(j===0||j===N ? .5 : 1))));
          const signs=v.slice(1,-1).filter(x=>abs(x)>1e-12).map(Math.sign);
          const nodes=signs.slice(1).filter((q,j)=>q!==signs[j]).length;
          values.push([L,i+1,...gram,nodes,energy(i+1,L)*L*L]);
        }
      }
      const gramErr=peak(values.flatMap(r=>states.map(n=>r[n+1]-(r[1]===n?1:0))));
      const pass=values.every(r=>r[5]===r[1]-1 && abs(r[6]-energy(r[1],1))<1e-12);
      return answer(pass && gramErr<1e-12,
        '每个阱宽均计算九个内积，最大偏差为 '+fmt(gramErr)+'。由内部符号变化计得 0、1、2 个节点，阱宽加倍前后 EₙL² 保持不变。',
        ['阱宽','态序号','与第一态内积','与第二态内积','与第三态内积','内节点数','EₙL²'],values);
    }
    case 'G02': {
      const values=[];
      const counts=[1,2,4].map(z0=>{
        let count=0;
        for(let n=0;n*pi/2<z0;n++){
          const f=z=>(n%2?-z/tan(z):z*tan(z))-sqrt(z0*z0-z*z);
          let a=n*pi/2+1e-9,b=min((n+1)*pi/2,z0)-1e-9;
          if(a>=b||f(a)*f(b)>=0)continue;
          for(let i=0;i<60;i++){
            const mid=(a+b)/2;
            if(f(mid)>0)b=mid;
            else a=mid;
          }
          const z=(a+b)/2;
          values.push([z0,n,n%2?'奇':'偶',z,(z/z0)**2-1,abs(f(z))]);
          count++;
        }
        return count;
      });
      const err=peak(values.map(r=>r[5]));
      return answer(counts.join(',')==='1,2,3' && err<1e-8 && values.every(r=>r[4]>-1 && r[4]<0),
        '按极点分段后二分，三种阱的束缚态数依次为 '+counts.join('、')+'。用未平方的匹配方程验算，最大残差为 '+fmt(err)+'。',
        ['阱参数 z₀','分支','宇称','根 z','E / V₀','原式残差'],values);
    }
    case 'G03': {
      let prev=null;
      const values=[1,2,3,4,5].map(u=>{
        // E = 1，V₀ = 2，κ = √2。精确式双曲正弦前系数为一。
        const t=1/(1+Math.sinh(u)**2), simple=exp(-2*u), thick=4*simple;
        const slope=prev===null?'—':log(t)-prev;
        prev=log(t);
        return [u,t,slope,simple,100*abs(simple/t-1),100*abs(thick/t-1)];
      });
      const last=values[4];
      return answer(abs(last[2]+2)<.01 && last[5]<last[4],
        '最后一段对数斜率为 '+fmt(last[2])+'。仅保留指数的相对误差为 '+fmt(last[4])+'%，补上系数 4 后降至 '+fmt(last[5])+'%。',
        ['κa','精确 T','对数斜率','仅指数','仅指数误差 %','含前因子误差 %'],values);
    }
    case 'G04': {
      const integrate=(t,right)=>{
        const h=.02,n=Math.round((right+24)/h), center=2*t, variance=1+t*t/4;
        let p=0, first=0, second=0;
        for(let i=0;i<=n;i++){
          const x=-24+i*h, dx=x-center;
          const rho=exp(-dx*dx/(2*variance))/sqrt(2*pi*variance);
          const w=h*rho*(i===0||i===n ? .5 : 1);
          p+=w; first+=x*w; second+=dx*dx*w;
        }
        return [p,first,second];
      };
      const values=[0,1,2,4].map(t=>{
        const [p,x,v]=integrate(t,32), short=integrate(t,8)[0];
        const err=max(abs(p-1),abs(x-2*t),abs(v-1-t*t/4));
        return [t,p,x,v,err,short];
      });
      const loss=values.find(r=>1-r[5]>.01), err=peak(values.map(r=>r[4]));
      return answer(err<1e-6 && loss?.[0]===4 && abs(loss[5]-.5)<1e-6,
        '完整区间三项最大绝对误差为 '+fmt(err)+'。以损失超过 1% 为明显，右端截到 8 后首次越界在 t = '+(loss?.[0]??'未出现')+'，此时保留约 '+fmt(100*values[3][5])+'% 概率。',
        ['时刻','概率','位置一阶矩','中心二阶矩','最大误差','截短后概率'],values);
    }
    case 'G05': {
      const values=[];
      for(const m of [1,2,4,8])for(const k of [1,2,4,8]){
        const w=sqrt(k/m), energy=seq(6,i=>w*(i+.5));
        const gaps=energy.slice(1).map((x,i)=>x-energy[i]);
        values.push([m,k,energy[0],energy[5],sqrt(1/(2*m*w)),peak(gaps.map(g=>g*sqrt(m/k)-1))]);
      }
      const err=peak(values.map(v=>v[5]));
      const widths=values.filter(v=>v[0]===v[1]).map(v=>v[4]);
      return answer(err<1e-12 && widths.slice(1).every((x,i)=>abs(x*sqrt(2)-widths[i])<1e-12),
        '16 组共 80 个能隙的最大标度误差为 '+fmt(err)+'。质量和刚度从 1 同比增至 8，能谱不变，基态宽度从 '+fmt(widths[0])+' 降至 '+fmt(widths[3])+'。',
        ['质量','刚度','基态能','第 5 激发态能','基态标准差','标度误差'],values);
    }
    case 'G06': {
      const values=[], orders=[];
      for (const n of [1,2,3]) {
        let prev=null;
        for (const N of [16,32,64]) {
          const c=N*N/2, E=4*c*sin(n*pi/(2*N))**2;
          const u=seq(N-1,i=>sin(n*pi*(i+1)/N));
          // 只存三条对角线，边界点用硬墙值零。
          const diagonal=seq(N-1,()=>2*c), off=seq(N-2,()=>-c);
          const residual=u.map((x,i)=>{
            const left=i>0?off[i-1]*u[i-1]:0;
            const right=i<N-2?off[i]*u[i+1]:0;
            return left+diagonal[i]*x+right-E*x;
          });
          const rel=Math.hypot(...residual)/(E*Math.hypot(...u));
          const err=abs(E-(n*pi)**2/2), order=prev===null?'—':log2(prev/err);
          values.push([n,N,E,rel,err,order]);
          if(N===64)orders.push(order);
          prev=err;
        }
      }
      const maxRel=peak(values.map(r=>r[3]));
      return answer(maxRel<1e-10 && orders.every(x=>x>=1.98&&x<=2.02),
        '最大相对残差为 '+fmt(maxRel)+'。末次加密的三个观测阶为 '+orders.map(fmt).join('、')+'，显示接近二阶的离散误差。',
        ['能级','区间数','差分能量','相对残差','能量绝对误差','对上级观测阶'],values);
    }
    case 'H01': {
      const p=(n,t)=>2*pi*n+t, labels=seq(7,i=>i-3);
      const values=seq(81,i=>{
        const t=2*pi*i/80;
        const err=peak(labels.map(n=>p(n,t+2*pi)-p(n+1,t)));
        const energies=labels.map(n=>p(n,t)**2/2);
        const e=min(...energies);
        const ground=labels.filter((_,j)=>abs(energies[j]-e)<1e-12);
        return [i,t/pi,ground.join('、'),e,err];
      });
      const err=peak(values.map(r=>r[4]));
      const switchAt=values.find(r=>r[2].includes('、'));
      return answer(err<1e-12 && switchAt?.[0]===40 && values.every(r=>r[2]===(r[0]<40?'0':r[0]>40?'-1':'-1、0')),
        '扫描 81 个相位，重编号最大误差为 '+fmt(err)+'。在 θ/π = '+(switchAt?.[1]??'未检出')+' 处最低能量出现二重简并，随后基态编号由 0 切换为 −1。',
        ['步号','θ / π','最低态编号','最低动能','重编号误差'],values.filter(r=>r[0]%10===0||abs(r[0]-40)===1));
    }
    case 'H02': {
      const values=[];
      for(const F of [-2,0,2])for(const a of [.5,-.5]){
        const V=x=>F*x, delta=V(1+a)-V(1);
        const moments=seq(21,j=>3-F*(j/10));
        const slopes=moments.slice(1).map((x,j)=>(x-moments[j])/.1);
        values.push([F,a,delta,moments[20],sum(slopes)/slopes.length,peak(slopes.map(x=>x+F))]);
      }
      const err=peak(values.map(v=>v[5]));
      const paired=values.filter((r,i)=>i%2===0).every((r,i)=>{
        const q=values[2*i+1];
        return abs(r[2]+q[2])<1e-12 && abs(r[4]-q[4])<1e-12;
      });
      return answer(paired && err<1e-10,
        '各组 20 个时间差商的最大偏差为 '+fmt(err)+'。反转位移使势差反号，动量的时间斜率仍分别为 2、0、−2，由势的负梯度决定。',
        ['势能斜率','位移','平移势差','末平均动量','平均差商','最大差商误差'],values);
    }
    case 'H03': {
      const values=seq(49,j=>{
        const angle=15*j, half=rad(angle)/2;
        const v=[mul(cis(-half),plus[0]),mul(cis(half),plus[1])];
        const a=dot(plus,v),b=dot(minus,v);
        return [angle,a[0],a[1],norm2(a),norm2(b)];
      });
      const pairs=values.slice(0,25);
      const errA=peak(pairs.map((r,i)=>Math.hypot(r[1]+values[i+24][1],r[2]+values[i+24][2])));
      const errP=peak(pairs.flatMap((r,i)=>[3,4].map(j=>r[j]-values[i+24][j])));
      return answer(max(errA,errP,peak(values.map(v=>v[3]+v[4]-1)))<1e-12,
        '25 对相隔整圈的角度中，回返振幅之和最大模为 '+fmt(errA)+'，两端口概率最大差为 '+fmt(errP)+'。单个自旋的概率先于振幅复原。',
        ['角度 · °','回返振幅实部','回返振幅虚部','正向概率','负向概率'],values.filter(r=>r[0]%90===0));
    }
    case 'H04': {
      const delta=2;
      const values=[.01,.02,.1,.5,1].map(r=>{
        const g=delta*r;
        const low=-2*g*g/(delta+Math.hypot(delta,2*g));
        const approx=-g*g/delta;
        return [r,g,low,approx,100*abs((approx-low)/low)];
      });
      const ratio=values[1][4]/values[0][4], first=values.find(v=>v[4]>5);
      return answer(abs(ratio-4)<.01 && first?.[0]===.5,
        '相对耦合从 0.01 增至 0.02，二阶预测的相对误差增至 '+fmt(ratio)+' 倍。采样中首次超过 5% 的耦合比为 '+(first?.[0]??'未出现')+'，它只定位到本组采样点。',
        ['耦合比','耦合 g','精确低能根','二阶预测','相对误差 %'],values);
    }
    case 'H05': {
      const values=[], spreads=[];
      const energy=(C,n)=>C+(n*pi)**2/2;
      for(const eta of [-.04,0,.04]){
        const widths=[-3,0,2].map(C=>{
          const gap=(energy(C,2)-energy(C,1))*(1+eta);
          const L=pi*sqrt(3/(2*gap));
          values.push([100*eta,C,gap,L,100*(L-1)]);
          return L;
        });
        spreads.push(max(...widths)-min(...widths));
      }
      const err=max(...spreads);
      const signs=values.every(r=>r[0]===0?abs(r[4])<1e-10:r[0]*r[4]<0);
      return answer(err<1e-12 && signs,
        '同一扰动下三种能量零点的反演宽度最大极差为 '+fmt(err)+'。能隙读数偏低 4% 时宽度偏高 '+fmt(values[0][4])+'%，偏高 4% 时宽度偏低 '+fmt(-values[8][4])+'%。',
        ['能隙扰动 %','阱底常数','观测能隙','估计阱宽','有符号误差 %'],values);
    }
    case 'H06': {
      const J=1;
      let matches=true;
      const values=[.05,.15,.30].map(eps=>{
        const threshold=2*J*eps/sqrt(1-4*eps*eps);
        const grid=seq(401,i=>(i-200)/100);
        const clear=grid.filter(d=>{
          const p=(1-d/Math.hypot(d,J))/2, mirror=(1+d/Math.hypot(d,J))/2;
          const margin=abs(p-mirror)-2*eps;
          // 接触不能算分离。留出浮点舍入容差，避免把 0.8−0.2 误判为大于 0.6。
          const separated=margin>1e-12;
          if(separated!==(abs(d)-threshold>1e-12)) matches=false;
          return separated;
        });
        const start=min(...clear.filter(x=>x>0)), end=max(...clear.filter(x=>x<0));
        return [eps,threshold,'[−2, '+end+']','['+start+', 2]',abs(start-threshold),clear.length];
      });
      const err=peak(values.map(v=>v[4]));
      return answer(matches && err<=.01+1e-12,
        '每组扫描 401 点，表中区间只含可分离的网格点。首次分离点与解析临界值的最大距离为 '+fmt(err)+'。误差上界为 0.30 时，偏置 0.75 恰好接触，需到 0.76 才分开。',
        ['误差上界','解析临界值','负偏置可分范围','正偏置可分范围','阈值偏差','可分点数'],values);
    }
    default: throw new RangeError('未识别的量子物理课号 '+id);
  }
}
if(typeof module!=='undefined') module.exports=checkFGH;
