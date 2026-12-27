(()=>{
const get=id=>document.getElementById(id);
function curve(n){
 let d='';
 for(let i=0;i<=240;i++){
  const x=i*Math.PI/240;
  const y=3*Math.sin(x)-(n>=2?Math.sin(2*x):0)+(n===3?0.5*Math.sin(3*x):0);
  d+=(i?'L':'M')+(20+2*i)+' '+(205-43*y).toFixed(3);
 }
 return d;
}
get('original').setAttribute('d',curve(3));
function update(){
 const n=Number(get('modes').value);
 get('n').textContent=n;
 get('truncated').setAttribute('d',curve(n));
 get('report').textContent='误差平方积分为 '+[0,.625,.125,0][n]+'。';
}
get('modes').oninput=update;update();
})();