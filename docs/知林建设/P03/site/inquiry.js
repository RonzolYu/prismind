/* node inquiry.js G02 或 node inquiry.js。
 * 每个协议使用课文内的固定参数，与页面可调的单次计算互不覆盖。
 */
'use strict';
const Inquiry=(()=>{
  const cli=typeof module!=='undefined' && module.exports;
  const families=cli?[require('./check-ABC.js'),require('./check-DE.js'),require('./check-FGH.js')]:[checkABC,checkDE,checkFGH];
  const ids=[...'ABCDEFGH'].flatMap(k=>Array.from({length:6},(_,i)=>k+'0'+(i+1)));
  const family=id=>'ABC'.includes(id[0])?0:'DE'.includes(id[0])?1:2;
  function run(id){
    if(!ids.includes(id))throw Error('未知课号 '+id);
    const r=families[family(id)](id);
    if(typeof r.pass!=='boolean'||!r.summary||r.rows.length<2||!r.rows.every(row=>row.length===r.rows[0].length&&row.every(x=>Number.isFinite(x)||typeof x==='string')))throw Error('验证表结构异常 '+id);
    return r;
  }
  return {run,ids,source:id=>'check-'+['ABC','DE','FGH'][family(id)]+'.js'};
})();
if(typeof module!=='undefined'&&module.exports){
  module.exports=Inquiry;
  if(require.main===module){
    const ids=process.argv.length>2?process.argv.slice(2):Inquiry.ids;
    const report=Object.fromEntries(ids.map(id=>[id,Inquiry.run(id)]));
    console.log(JSON.stringify(report,null,2));
    if(!Object.values(report).every(r=>r.pass))process.exitCode=1;
  }
}
