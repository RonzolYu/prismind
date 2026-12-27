/* 理林 D、E 的课后实验。每个分支独立设置参数，验收使用未舍入的双精度数值。 */
function checkDE(id) {
  'use strict';
  const {PI:pi, abs, cos, sin, exp, sqrt, hypot, max} = Math;
  const show = (x, digits=5) => String(Number(x.toPrecision(digits)));
  const boost = (t,x,b) => {
    const g = 1/sqrt(1-b*b);
    return [g*(t-b*x),g*(x-b*t)];
  };
  const c = 299792458;
  switch (id) {
    case 'D01': {
      const rows = [['β','(ct, x) · m','ct′ · m','x′ · m','逆变换最大误差 · m','误设 t′ = t 时 x′ + ct · m']];
      let err=0, incorrect=0;
      for (const b of [-.8,0,.6,.99]) {
        for (const [t,x] of [[1500,900],[12,-12]]) {
          const [T,X] = boost(t,x,b);
          const [t2,x2] = boost(T,X,-b);
          const e = max(abs(t2-t),abs(x2-x));
          err=max(err,e);
          if (x<0 && abs(X+t)>1e-9) incorrect++;
          rows.push([b,'('+t+', '+x+')',T,X,e,x<0?X+t:'非光线样本']);
        }
      }
      return {rows,pass:err<1e-9 && incorrect===3,
        summary:'八次复原的最大分量误差为 '+show(err)+' m。只换空间坐标时，负向光线在 '+incorrect+' 个非零速度下偏离 x′ + ct′ = 0。时间与位置必须一起变换。'};
    }
    case 'D02': {
      const rows = [['速率比','地面寿命法 P','收缩距离法 P','忽略膨胀的 P','每万粒预期计数差']];
      const H=1200, tau=2.2, speed=300; // 米、微秒
      let err=0, diff=0, prev=0, rising=true;
      for(let i=50;i<=99;i++){
        const b=i/100, g=1/sqrt(1-b*b), u=speed*b;
        const p=exp(-(H/u)/(g*tau)), q=exp(-((H/g)/u)/tau), naive=exp(-(H/u)/tau);
        err=max(err,abs(p-q));
        rising=rising && p>prev;
        prev=p;
        if(i===80) diff=(p-naive)*10000;
        if(i%10===0 || i===99) rows.push([b,p,q,naive,(p-naive)*10000]);
      }
      return {rows,pass:err<1e-12 && rising && diff>1500 && diff<1600,
        summary:'扫描 50 个速率，表中选列 6 个。两系的存活率最大差为 '+show(err)+'。在 0.8 倍光速处，省略时间膨胀将使每万粒的预计到达数少约 '+Math.round(diff)+' 粒。'};
    }
    case 'D03': {
      const rows = [['(T, X) · m','β','T′ · m','X′ · m','原间隔² · m²','新间隔² · m²','绝对差 · m²']];
      const crossings=[];
      let err=0, flips=0;
      for (const [t,x] of [[5,3],[3,5],[5,-5]]) {
        const ds=x*x-t*t;
        let lo=Infinity, hi=-Infinity;
        for(let i=-18;i<=18;i++){
          const b=i/20, [T,X]=boost(t,x,b), ds2=X*X-T*T, delta=abs(ds2-ds);
          lo=Math.min(lo,T);
          hi=max(hi,T);
          err=max(err,delta);
          if(abs(T)<1e-10) crossings.push([t,x,b]);
          if([-18,0,12,18].includes(i) || (ds>0 && abs(i-12)===1))
            rows.push(['('+t+', '+x+')',b,T,X,ds,ds2,delta]);
        }
        if(lo<0 && hi>0) flips++;
      }
      const pass=err<1e-10 && flips===1 && crossings.length===1 &&
        crossings[0][0]===3 && crossings[0][1]===5 && crossings[0][2]===.6;
      return {rows,pass,summary:'共检验 111 组坐标变换，最大间隔残差 '+show(err)+' m²。选列的结果中，类空组 (3, 5) 在 β = '+show(crossings[0][2])+' 时同时发生，越过该值后次序反转。类时和类光组保持次序。'};
    }
    case 'D04': {
      const rows = [['β','接收波长 · nm','精确波长比 R','近似值 1 + β','相对误差 · %','互逆残差']];
      const ratio = b => sqrt((1+b)/(1-b));
      const large=[];
      let err=0;
      for(const b of [-.8,-.4,0,.4,.8]){
        const r=ratio(b), delta=abs((1+b)/r-1), test=abs(r*ratio(-b)-1);
        err=max(err,test);
        if(delta>.05) large.push(b);
        rows.push([b,500*r,r,1+b,100*delta,test]);
      }
      return {rows,pass:err<1e-12 && large.length===4 && !large.includes(0),
        summary:'正反速度下波长比乘积偏离 1 最多 '+show(err)+'。β 取 '+large.join('、')+' 时，线性估计相对误差超过 5%，这几组需要使用完整的多普勒公式。'};
    }
    case 'D05': {
      const rows = [['夹角','余弦式 Mc² · MeV','半角式 Mc² · MeV','绝对差 · MeV']];
      const E1=4, E2=9;
      const evaluate = theta => [sqrt(2*E1*E2*(1-cos(theta))),2*sqrt(E1*E2)*sin(theta/2)];
      let err=0;
      for(let i=0;i<=180;i++){
        const [a,b]=evaluate(pi*i/180);
        err=max(err,abs(a-b));
        if(i%30===0 || i===1) rows.push([i+'°',a,b,abs(a-b)]);
      }
      const [a,b]=evaluate(1e-9);
      rows.push(['10⁻⁹ rad',a,b,abs(a-b)]);
      return {rows,pass:err<1e-10 && a===0 && abs(b-6e-9)<1e-21,
        summary:'181 个整度采样点的最大差为 '+show(err)+' MeV。另测 10⁻⁹ 弧度，余弦在双精度中舍入为 1，直接相减后得到零。半角式仍给出 '+show(b)+' MeV。'};
    }
    case 'D06': {
      const rows = [['Eᵧ / (cBz)','β','变换后电场 · V/m','变换后磁场 · mT','不变量相对残差','纯磁输入的力残差']];
      const B=.002;
      let err=0, force=0;
      for(const ratio of [0,.5,1,2]){
        for(const b of [-.9,0,.5,.9]){
          const v=b*c, g=1/sqrt(1-b*b), E=ratio*c*B;
          const e=g*(E-v*B), z=g*(B-v*E/(c*c));
          const residual=abs((z*z-(e/c)**2)-(B*B-(E/c)**2))/(B*B);
          const test=abs(e+v*z)/(c*B);
          err=max(err,residual);
          if(ratio===0) force=max(force,test);
          rows.push([ratio,b,e,z*1000,residual,ratio===0?test:'不适用']);
        }
      }
      return {rows,pass:err<1e-12 && force<1e-12,
        summary:'16 组变换中，以原磁场平方归一的最大残差为 '+show(err)+'。纯磁输入的归一化合力残差最大为 '+show(force)+'。后项能发现仅比较平方时可能漏掉的符号错误。'};
    }
    case 'E01': {
      const rows = [['高度差 · m','直接钟差 · ns','先加后减 · ns','相对误差 · %','高度加倍时钟差比']];
      const g=9.81, duration=86400;
      const direct = h => duration*(g*h/(c*c));
      let doubling=0, loss=0;
      for(const h of [.01,1,100,1000]){
        const d=direct(h), rounded=duration*((1+g*h/(c*c))-1), error=abs(rounded-d)/d;
        const factor=direct(2*h)/d;
        doubling=max(doubling,abs(factor-2));
        if(h===.01) loss=error;
        rows.push([h,d*1e9,rounded*1e9,100*error,factor]);
      }
      return {rows,pass:doubling<1e-12 && loss===1 && direct(.01)>0,
        summary:'一厘米高差一天积累 '+show(direct(.01)*1e9)+' ns 的钟差。将微小量先加到 1 再减掉 1，舍入造成 '+show(100*loss)+'% 的相对误差。直接计算势差项能保留高度加倍、钟差加倍的关系。'};
    }
    case 'E02': {
      const rows = [['边数 N','三维弦长和 · m','闭式弦长和 · m','周长误差 · m','上次误差 / 本次误差']];
      const R=2, theta=pi/3, a=R*sin(theta), C=2*pi*a;
      const point = p => [a*cos(p),a*sin(p),R*cos(theta)];
      let previous=0, ratio=0, good=true;
      for(const n of [12,24,48,96]){
        const pts=Array.from({length:n},(_,j)=>point(2*pi*j/n));
        let length=0;
        for(let j=0;j<n;j++){
          const u=pts[j],v=pts[(j+1)%n];
          length+=hypot(v[0]-u[0],v[1]-u[1],v[2]-u[2]);
        }
        const err=C-length, closed=2*n*a*sin(pi/n);
        good=good && err>0 && abs(closed-length)<1e-11;
        ratio=previous/err;
        rows.push([n,length,closed,err,previous?ratio:'—']);
        previous=err;
      }
      return {rows,pass:good && ratio>3.99 && ratio<4.01,
        summary:'纬圈周长约 '+show(C,7)+' m。每条弦都比对应的弧短。边数由 48 增至 96，误差缩小约 '+show(ratio,6)+' 倍，符合正弦展开中首个修正项导致的二阶收敛。'};
    }
    case 'E03': {
      const rows = [['步数 N','欧拉末模长²','理论放大因子总积','两者绝对差','欧拉模长漂移','旋转模长漂移']];
      let largest=0, finalDrift=0, rotDrift=0;
      for(const n of [40,80,160]){
        const q=(2*pi/n)*cos(pi/3);
        let a=1,b=0,x=1,y=0;
        for(let i=0;i<n;i++){
          [a,b]=[a+q*b,b-q*a];
          [x,y]=[cos(q)*x+sin(q)*y,-sin(q)*x+cos(q)*y];
        }
        const square=a*a+b*b, predicted=(1+q*q)**n, delta=abs(square-predicted);
        finalDrift=abs(hypot(a,b)-1);
        rotDrift=abs(hypot(x,y)-1);
        largest=max(largest,delta,rotDrift,abs(x+1),abs(y));
        rows.push([n,square,predicted,delta,finalDrift,rotDrift]);
      }
      return {rows,pass:largest<1e-12 && finalDrift>1e-2,
        summary:'在 160 步时，显式欧拉的模长漂移仍为 '+show(finalDrift)+'，逐步旋转法仅为 '+show(rotDrift)+'。欧拉更新将切线小段当成圆弧，每一步都让方向标稍微变长。'};
    }
    case 'E04': {
      const rows = [['球壳数 N','包围质量 · kg','场强 · m/s²','实测相对误差','理论相对误差','上次误差 / 本次误差']];
      const r=6e6, rho=5500, G=6.67430e-11, exact=4*pi*G*rho*r/3;
      let previous=0, good=true;
      for(const n of [10,20,40,80]){
        const h=r/n;
        let mass=0;
        for(let i=0;i<n;i++) mass+=4*pi*rho*((i+.5)*h)**2*h;
        const field=G*mass/r**2, err=abs(field-exact)/exact, expected=1/(4*n*n);
        const ratio=previous/err;
        good=good && abs(err-expected)<1e-12 && (!previous || (ratio>3.99 && ratio<4.01));
        rows.push([n,mass,field,err,expected,previous?ratio:'—']);
        previous=err;
      }
      return {rows,pass:good,
        summary:'解析场强为 '+show(exact,7)+' m/s²。中点法低估球壳质量，80 层时相对误差为 '+show(previous)+'。每次将球壳厚度减半，误差约为上一次的四分之一。'};
    }
    case 'E05': {
      const rows = [['面积半径比 x','无量纲势 w','步长','中心二阶差分','二阶差分绝对误差']];
      const w = x => (1-1/x)/(x*x);
      let peak=0, value=-Infinity;
      for(let i=101;i<=500;i++){
        const x=i/100, v=w(x);
        if(v>value){peak=x;value=v;}
        if([101,125,149,150,151,200,300,500].includes(i)) rows.push([x,v,'—','—','—']);
      }
      const exact=-2/1.5**4;
      let good=abs(peak-1.5)<1e-12 && abs(value-4/27)<1e-10, previous=Infinity;
      for(const h of [.01,.005]){
        const curvature=(w(peak+h)-2*value+w(peak-h))/(h*h);
        const err=abs(curvature-exact);
        good=good && curvature<0 && err<previous;
        rows.push([peak,value,h,curvature,err]);
        previous=err;
      }
      return {rows,pass:good,
        summary:'在 400 个半径中，峰值 '+show(value,7)+' 出现在 x = '+show(peak)+'。表中选列八点。两次二阶差分均为负，并趋近 '+show(exact,7)+'，所以径向扰动下的圆形光轨道不稳定。'};
    }
    case 'E06': {
      const rows = [['初始变化率 · Hz/s','区间数 N','到 80 Hz · s','绝对误差 · s','误差缩小倍数','外推剩余时间 · s']];
      const f=40, F=80, A=20/f**(11/3);
      const exact=3*(f**(-8/3)-F**(-8/3))/(8*A);
      const dt = frequency => 1/(A*frequency**(11/3));
      const remaining = rate => 3*f/(8*rate);
      let previous=0, good=true;
      for(const n of [20,40,80,160]){
        const h=(F-f)/n;
        let sum=(dt(f)+dt(F))/2;
        for(let j=1;j<n;j++) sum+=dt(f+j*h);
        const computed=sum*h, err=abs(computed-exact), ratio=previous/err;
        good=good && computed>exact && (!previous || (ratio>3.95 && ratio<4.05));
        rows.push([20,n,computed,err,previous?ratio:'—',remaining(20)]);
        previous=err;
      }
      for(const rate of [19,21])
        rows.push([rate,'解析',remaining(rate)*(1-(f/F)**(8/3)),'—','—',remaining(rate)]);
      return {rows,pass:good && remaining(19)>.75 && remaining(21)<.75,
        summary:'升到 80 Hz 的解析用时约 '+show(exact,6)+' s，梯形求积误差随加密约缩小四倍。把初始变化率改为 19 或 21 Hz/s，外推剩余时间落在 '+show(remaining(21))+' 至 '+show(remaining(19))+' s 之间。'};
    }
    default: throw new RangeError('仅支持 D01 至 D06、E01 至 E06');
  }
}
if(typeof module!=='undefined') module.exports=checkDE;
