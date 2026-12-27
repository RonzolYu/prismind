// H17　同样的总超限次数，按交易日顺序逐个揭示，观察聚集。
MM.widget("h17-backtest", host => {
  const days = [[10,30,50,70,90],[46,47,48,49,50]];
  host.innerHTML = `<div class="h17-calendar">
    ${days.map((_,j) => `<div>
      <b>记录${j ? "乙" : "甲"}</b>
      <div class="h17-days" aria-hidden="true">${Array.from({length:10},(_,row) =>
        `<span>${row*10+1}</span>${"<i></i>".repeat(10)}`).join("")}</div>
      <div class="h17-count"></div>
    </div>`).join("")}
    </div><div class="h15-note"></div>`;
  const panels = [...host.querySelectorAll(".h17-calendar > div")].map(el=>({
    cells:[...el.querySelectorAll("i")],
    text:el.querySelector(".h17-count")
  }));
  function render(t) {
    panels.forEach(({cells,text},j) => {
      let hits=0, adjacent=0, run=0, longest=0;
      cells.forEach((cell,i)=>{
        const known=i<t, hit=known && days[j].includes(i+1);
        cell.className = hit ? "h17-hit" : known ? "h17-clear" : "";
        cell.textContent=hit?"×":"";
        if(hit) {
          hits++;
          if(run) adjacent++;
          longest=Math.max(longest,++run);
        } else run=0;
      });
      const rate=t ? (100*hits/t).toFixed(1)+"%" : "—";
      text.textContent=`超限 ${hits} 次（${rate}），相邻 ${adjacent} 对，最长连续 ${longest} 日。`;
    });
    host.querySelector(".h15-note").textContent = t===0 ?
      "尚未揭示损失。每行十天，左侧为首日编号。绿色格表示未超限，橙色叉表示超限。" :
      t===100 ? "100 日内两边都超限 5 次。乙有 4 对相邻超限，单看总数无法看出这段聚集。" :
      `第 ${t} 日 · 损失（万元）　甲 ${days[0].includes(t)?14:6}，乙 ${days[1].includes(t)?14:6}。门槛均为 10 万元。`;
  }
  MM.steps(host,{count:101,render,label:"两份超限记录",interval:210});
});
