// E05　从原始勒让德系数作合同变换，一套计算同时处理三种试探基。
MM.widget("boundary-basis",host=>{
  host.innerHTML=`<div class="presets" role="group" aria-label="试探基">
    <button type="button">原始 P</button><button type="button">零值 Dirichlet</button><button type="button">零导数 Neumann</button></div>
    <div class="e01-range"><label>基函数个数 N<input type="range" min="3" max="9" value="6"><output></output></label>
      <label>区间长 L<input type="range" min="0.5" max="5" step="0.5" value="2"><output></output></label></div>
    <div class="e01-plots e05-panels">${["刚度矩阵 K","质量矩阵 M"].map(name=>`<figure>
      <figcaption>${name}</figcaption><svg viewBox="0 0 278 278" role="img" aria-label="${name}的非零结构，选择格子可查看数值"></svg>
      <div></div></figure>`).join("")}</div>
    <div class="e05-key"><span>正</span><span>负</span><span>零</span></div>
    <small>点任一格，或用下方行列滑块。两图各自按最大绝对值调色，编号从 0 开始。</small>
    <div class="e01-range"><label>行 i<input type="range" min="0" max="5" value="0"><output></output></label>
      <label>列 j<input type="range" min="0" max="5" value="2"><output></output></label></div>
    <dl class="e01-stats"><div><dt>刚度 Kᵢⱼ</dt><dd></dd></div><div><dt>质量 Mᵢⱼ</dt><dd></dd></div></dl>
    <div class="e01-note" role="status"></div>`;
  const buttons=host.querySelectorAll("button"), graphs=host.querySelectorAll("svg"), captions=host.querySelectorAll("figure div");
  const inputs=host.querySelectorAll("input"),outputs=host.querySelectorAll("output"),values=host.querySelectorAll("dd");
  const [size,len,row,col]=inputs;
  let mode=1;
  const rawK=(i,j)=>(i+j)%2?0:Math.min(i,j)*(Math.min(i,j)+1);
  const rawM=(i,j)=>i===j?2/(2*i+1):0;
  const factor=i=>[0,1,i*(i+1)/((i+2)*(i+3))][mode];
  const entry=(raw,i,j)=>{
    const a=factor(i),b=factor(j);
    const x=raw(i,j)-a*raw(i+2,j)-b*raw(i,j+2)+a*b*raw(i+2,j+2);
    return Math.abs(x)<1e-12?0:x;
  };
  const legendre=k=>"P"+[...String(k)].map(t=>"₀₁₂₃₄₅₆₇₈₉"[+t]).join("");
  const symbol=k=>mode===0||!factor(k)?legendre(k):`${legendre(k)} − ${mode===1?"":MM.number(factor(k),5)+" · "}${legendre(k+2)}`;
  function heatmap(svg,matrix,scale,selectedRow,selectedCol){
    svg.replaceChildren();
    const n=matrix.length,step=242/n;
    const text=(x,y,t)=>{MM.svg("text",{x,y,"text-anchor":"middle"},svg).textContent=t;};
    let nonzero=0;
    matrix.forEach((line,i)=>{
      text(27+(i+.5)*step,18,i);
      text(12,32+(i+.5)*step,i);
      line.forEach((v,j)=>{
        if(v!==0)nonzero++;
        const x=27+j*step,y=27+i*step;
        MM.svg("rect",{x:x+1.5,y:y+1.5,width:step-3,height:step-3,rx:3,
          fill:v===0?"var(--grid)":v>0?"var(--c1)":"var(--c2)",
          "fill-opacity":v===0?.42:.42+.58*Math.sqrt(Math.abs(v)/scale)},svg);
        if(v!==0){
          const a=x+step/2,b=y+step/2;
          MM.svg("path",{d:`M${a-4},${b}h8`+(v>0?`M${a},${b-4}v8`:""),stroke:"var(--ink)","stroke-width":1.7,"stroke-linecap":"round"},svg);
        }
        if(i===selectedRow&&j===selectedCol){
          MM.svg("rect",{x:x+1,y:y+1,width:step-2,height:step-2,rx:4,fill:"none",stroke:"var(--ink)","stroke-width":2.7},svg);
        }
      });
    });
    return nonzero;
  }
  function draw(){
    const n=+size.value,L=+len.value;
    for(const control of [row,col]){control.max=n-1;if(+control.value>=n)control.value=n-1;}
    const i=+row.value,j=+col.value;
    inputs.forEach((input,k)=>{outputs[k].textContent=input.value;});
    buttons.forEach((b,k)=>b.setAttribute("aria-pressed",k===mode));
    [rawK,rawM].forEach((raw,k)=>{
      const factorL=k?L/2:2/L;
      const matrix=Array.from({length:n},(_,a)=>Array.from({length:n},(_,b)=>factorL*entry(raw,a,b)));
      const scale=Math.max(...matrix.flat().map(Math.abs));
      const count=heatmap(graphs[k],matrix,scale,i,j);
      values[k].textContent=MM.number(matrix[i][j],7);
      captions[k].textContent=`${count} / ${n*n} 个非零元`;
    });
    const notes=[
      "原始多项式在质量内积下正交，梯度内积会耦合同奇偶的非恒定项。",
      "端点值都为零，刚度对角。质量矩阵在相距 2 的位置可能非零。",
      "端点导数为零，常数基的刚度行、列全为零。质量矩阵仍然正定。"
    ];
    host.querySelector(".e01-note").textContent=`第 ${i} 行用 ${symbol(i)}，第 ${j} 列用 ${symbol(j)}。${notes[mode]}`;
  }
  graphs.forEach(svg=>svg.addEventListener("click",e=>{
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const cell=q=>Math.floor((q-27)*size.value/242),i=cell(p.y),j=cell(p.x);
    if(Math.min(i,j)<0||Math.max(i,j)>=+size.value)return;
    row.value=i;col.value=j;draw();
  }));
  buttons.forEach((b,i)=>b.addEventListener("click",()=>{mode=i;draw();}));
  inputs.forEach(el=>el.addEventListener("input",draw));
  draw();
});
